"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button, Surface } from "@/component/ui/Primitives";
import { ROLE_HOME } from "@/lib/role-routes";
import { useAuthSession } from "@/lib/use-auth-session";
import type { Role } from "@/lib/types";

/** Shows its children only to signed-in people with one of the allowed roles. */
export function RoleGuard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const session = useAuthSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!session) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [session, pathname, router]);

  if (!session) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-[#777777]">
        Checking access…
      </div>
    );
  }

  if (!roles.includes(session.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Surface>
          <p className="font-semibold text-[#2E2E2E]">This area is for {roles.join(" or ").toLowerCase()} accounts</p>
          <p className="mt-1 text-sm text-[#777777]">
            You&apos;re signed in as {session.email} ({session.role.toLowerCase()}).
          </p>
          <Link href={ROLE_HOME[session.role]}>
            <Button variant="primary" className="mt-4">Go to my dashboard</Button>
          </Link>
        </Surface>
      </div>
    );
  }

  return <>{children}</>;
}