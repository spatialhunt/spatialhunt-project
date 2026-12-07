import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

// ─── Lazy singleton ──────────────────────────────────────────────────────────
// Pool and PrismaClient are created on first access, NOT at module import time.
// This prevents pg from attempting a TCP connection during the build step.

const globalForPrisma = global as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: pg.Pool | undefined;
};

// Hosted poolers (Supabase) and some networks drop idle connections without telling us.
// A short idle timeout discards a connection before it can go stale, and keep-alive
// helps notice a dead one. No `min`: nothing is held open between requests.
const POOL_TUNING = {
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 15_000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
};

function getPool(): pg.Pool {
  if (globalForPrisma.pgPool) return globalForPrisma.pgPool;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local before making database calls.",
    );
  }

  let pool: pg.Pool;

  // Supabase connection pooler (pooler.supabase.com) uses PgBouncer on port 6543.
  // The username in the pooler URL is "postgres.PROJECT_REF" — pg's URL parser
  // can misread the dot as a hostname separator, so we parse params explicitly.
  // PgBouncer in transaction mode doesn't support prepared statements.
  if (url.includes("pooler.supabase.com")) {
    const parsed = new URL(url);
    pool = new pg.Pool({
      user:     decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      host:     parsed.hostname,
      port:     parsed.port ? parseInt(parsed.port, 10) : 6543,
      database: parsed.pathname.replace(/^\//, "") || "postgres",
      ssl:      { rejectUnauthorized: false },
      ...POOL_TUNING,
    });
  } else {
    // Direct connection (local dev or non-Supabase)
    pool = new pg.Pool({
      connectionString: url,
      ssl:
        process.env.NODE_ENV === "production"
          ? { rejectUnauthorized: false }
          : false,
      ...POOL_TUNING,
    });
  }

  // A dying idle connection must not crash the server; pg drops it from the pool.
  pool.on("error", (err) => {
    console.error("[pg pool] idle connection error:", err.message);
  });

  globalForPrisma.pgPool = pool;
  return pool;
}

// ─── One retry for reads that hit a dropped connection ───────────────────────
const READ_OPERATIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

function isDroppedConnection(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  const text = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return (
    code === "P1017" ||
    /Connection terminated|ECONNRESET|EPIPE|Connection ended|terminating connection/i.test(text)
  );
}

function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;

  const adapter = new PrismaPg(getPool());
  const base = new PrismaClient({ adapter });

  const client = base.$extends({
    query: {
      async $allOperations({ operation, args, query }) {
        try {
          return await query(args);
        } catch (err) {
          if (READ_OPERATIONS.has(operation) && isDroppedConnection(err)) {
            await new Promise((resolve) => setTimeout(resolve, 250));
            return query(args);
          }
          throw err;
        }
      },
    },
  }) as unknown as PrismaClient;

  globalForPrisma.prisma = client;
  return client;
}

// ─── Exported accessor ───────────────────────────────────────────────────────
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma() as unknown as Record<string | symbol, unknown>;
    const value = client[prop];
    // Bind methods ($transaction, $connect, ...) to the real client, not the proxy.
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(client)
      : value;
  },
});