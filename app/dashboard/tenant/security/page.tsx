"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { Button, Input, PageHeader, Surface } from "@/component/ui/Primitives";
import { clearSession } from "@/lib/auth-client";
import { describeApiError } from "@/lib/form-helpers";
import { CONTACT_EMAIL } from "@/lib/site-config";
import { apiFetch } from "@/lib/services/http";

function passwordProblem(next: string): string | null {
  if (next.length < 8) return "Use at least 8 characters.";
  if (!/[A-Z]/.test(next)) return "Include at least one uppercase letter.";
  if (!/[0-9]/.test(next)) return "Include at least one number.";
  return null;
}

export default function SecurityPage() {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);

    if (!current) return setError("Enter your current password.");
    const problem = passwordProblem(next);
    if (problem) return setError(problem);
    if (next !== confirm) return setError("The new passwords don't match.");

    setSaving(true);
    try {
      await apiFetch(
        "/api/auth/change-password",
        { method: "POST", body: JSON.stringify({ currentPassword: current, newPassword: next }) },
        true,
      );
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
    } catch (err) {
      const d = describeApiError(err);
      setError(d.network ? "Could not reach the server. Your password was not changed." : d.message);
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    clearSession();
    router.push("/");
  }

  const deletionLink = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Account deletion request")}&body=${encodeURIComponent(
    "Please delete my SpatialHunt account. I'm writing from the email address registered on the account.",
  )}`;

  return (
    <TenantDashboardLayout>
      <PageHeader title="Security" description="Your password and account access." />

      <Surface className="max-w-xl !bg-white">
        <h2 className="text-base font-bold text-[#2E2E2E]">Change password</h2>
        <form onSubmit={changePassword} className="mt-4 space-y-4" noValidate>
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e: { target: { value: string } }) => setCurrent(e.target.value)}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e: { target: { value: string } }) => setNext(e.target.value)}
          />
          <p className="-mt-2 text-xs text-[#777777]">
            At least 8 characters, with an uppercase letter and a number.
          </p>
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e: { target: { value: string } }) => setConfirm(e.target.value)}
          />

          {error && (
            <p role="alert" className="rounded-md bg-[#FBEAE9] px-3 py-2 text-sm text-[#B42318]">
              {error}
            </p>
          )}
          {done && (
            <p role="status" className="rounded-md bg-[#DDF2E4] px-3 py-2 text-sm font-semibold text-[#117E25]">
              Password updated. Use it the next time you log in.
            </p>
          )}

          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving…" : "Update password"}
          </Button>
          <p className="text-xs text-[#777777]">
            Other devices where you&apos;re signed in stay signed in until their session ends (up to 7
            days). If you think someone else has access, change your password and contact us.
          </p>
        </form>
      </Surface>

      <Surface className="mt-5 max-w-xl !bg-white">
        <h2 className="text-base font-bold text-[#2E2E2E]">This device</h2>
        <p className="mt-1 text-sm text-[#777777]">Sign out of SpatialHunt on this browser.</p>
        <Button variant="secondary" className="mt-3" onClick={logout}>
          Log out
        </Button>
      </Surface>

      <Surface className="mt-5 max-w-xl !bg-white">
        <h2 className="text-base font-bold text-[#2E2E2E]">Delete your account</h2>
        <p className="mt-1 text-sm leading-6 text-[#777777]">
          To have your account and personal data deleted, email us from the address registered on your
          account and we&apos;ll take it from there.
        </p>
        <a
          href={deletionLink}
          className="mt-3 inline-block text-sm font-semibold text-[#B42318] underline"
        >
          Email {CONTACT_EMAIL} to request deletion
        </a>
      </Surface>
    </TenantDashboardLayout>
  );
}