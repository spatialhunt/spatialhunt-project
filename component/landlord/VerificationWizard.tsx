"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Input, Surface } from "@/component/ui/Primitives";
import { SuccessState, LoadingState } from "@/component/shared/AppStates";
import { apiFetch, ApiError } from "@/lib/services/http";
import { describeApiError, isHttpUrl, type DescribedError } from "@/lib/form-helpers";
import type { Verification } from "@/lib/types";

const STEPS = ["Your ID", "Review", "Result"] as const;

type Existing = "loading" | "none" | "pending" | "approved";

export function VerificationWizard({ rejected }: { rejected?: boolean }) {
  const [existing, setExisting] = useState<Existing>("loading");
  const [step, setStep] = useState(0);
  const [docUrl, setDocUrl] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<"success" | "error" | null>(null);
  const [errorInfo, setErrorInfo] = useState<DescribedError | null>(null);

  // Don't show the form to someone who is already verified or already waiting for review.
  useEffect(() => {
    let cancelled = false;
    apiFetch<Verification[]>("/api/verifications/mine", {}, true)
      .then((list) => {
        if (cancelled) return;
        const ids = (Array.isArray(list) ? list : []).filter((v) => v.type === "LANDLORD_ID");
        setExisting(
          ids.some((v) => v.status === "APPROVED")
            ? "approved"
            : ids.some((v) => v.status === "PENDING")
              ? "pending"
              : "none",
        );
      })
      .catch(() => {
        if (!cancelled) setExisting("none"); // the server still blocks duplicates
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit() {
    setSubmitting(true);
    setErrorInfo(null);
    try {
      await apiFetch<Verification>(
        "/api/verifications",
        {
          method: "POST",
          body: JSON.stringify({ type: "LANDLORD_ID", documentUrl: docUrl.trim() }),
        },
        true,
      );
      setResult("success");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setResult("success"); // already on file, nothing more to do
      } else {
        setErrorInfo(describeApiError(err));
        setResult("error");
      }
    } finally {
      setSubmitting(false);
      setStep(2);
    }
  }

  if (existing === "loading") return <LoadingState title="Loading" />;

  if (existing === "approved") {
    return (
      <Surface className="max-w-xl">
        <p className="font-semibold text-[#117E25]">Your identity is verified</p>
        <p className="mt-1 text-sm text-[#777777]">
          You can now add listings. Each listing is reviewed by our team before tenants see it.
        </p>
        <Link href="/landlord/listings/new">
          <Button variant="primary" className="mt-4">Add a listing</Button>
        </Link>
      </Surface>
    );
  }

  if (existing === "pending") {
    return (
      <Surface className="max-w-xl">
        <p className="font-semibold text-[#C99A20]">Your identity check is under review</p>
        <p className="mt-1 text-sm text-[#777777]">
          You&apos;ll get a notification as soon as there is an update. There&apos;s nothing more to
          submit for now.
        </p>
        <Link href="/landlord/verification/status">
          <Button variant="primary" className="mt-4">View status</Button>
        </Link>
      </Surface>
    );
  }

  const idOk = isHttpUrl(docUrl);

  return (
    <div>
      {rejected && (
        <Surface className="mb-5 border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">Previous submission needs changes</p>
          <p className="mt-1 text-sm text-[#777777]">
            Check the notes on your status page, then submit a clearer ID below.
          </p>
        </Surface>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <span
            key={label}
            className={`rounded-[5px] px-3 py-1.5 text-xs font-semibold ${
              i === step ? "bg-[#1E5A4F] text-white" : "bg-[#EEEEEE] text-[#555555]"
            }`}
          >
            {i + 1}. {label}
          </span>
        ))}
      </div>

      <Surface>
        {step === 0 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Input
                label="Government ID (link)"
                placeholder="https://example.com/my-id.jpg"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
              />
              {docUrl.trim() !== "" && !idOk && (
                <p className="text-xs text-[#B42318]">Enter a full link, starting with https://</p>
              )}
              <p className="text-xs text-[#777777]">
                A clear photo or scan of a valid government ID, such as your National ID (NIN) slip,
                driver&apos;s licence, international passport or voter&apos;s card. The name on it must
                match your account.
              </p>
            </div>

            <label className="flex items-start gap-2 text-sm text-[#2E2E2E]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 accent-[#1E5A4F]"
              />
              I confirm this is my own ID and I agree to SpatialHunt&apos;s team reviewing it for trust
              and safety.
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3 text-sm text-[#2E2E2E]">
            <p className="break-all">
              <strong>ID document:</strong> {docUrl}
            </p>
            <p className="text-[#777777]">
              Our team will review it and notify you. Listings are submitted separately from My
              Listings, where you add photos and a walkthrough video.
            </p>
          </div>
        )}

        {step === 2 &&
          (result === "error" ? (
            <div className="space-y-3">
              <p className="font-semibold text-[#C58D16]">
                {errorInfo?.network ? "Could not reach verification API" : "Submission failed"}
              </p>
              <p className="text-sm text-[#777777]">
                {errorInfo?.network
                  ? "Your details were not sent. Check your connection and try again."
                  : errorInfo?.message || "Something went wrong. Please try again."}
              </p>
              <Button
                variant="primary"
                onClick={() => {
                  setResult(null);
                  setErrorInfo(null);
                  setStep(1);
                }}
              >
                Try again
              </Button>
            </div>
          ) : (
            <SuccessState
              title="Verification submitted"
              description="Our team will review your ID. Track progress on the status page."
              action={
                <Link href="/landlord/verification/status">
                  <Button variant="primary">View status</Button>
                </Link>
              }
            />
          ))}

        {step < 2 && (
          <div className="mt-6 flex justify-between gap-3">
            <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
            {step === 0 ? (
              <Button variant="primary" disabled={!idOk || !consent} onClick={() => setStep(1)}>
                Continue
              </Button>
            ) : (
              <Button variant="primary" disabled={submitting} onClick={() => void submit()}>
                {submitting ? "Submitting…" : "Submit verification"}
              </Button>
            )}
          </div>
        )}
      </Surface>
    </div>
  );
}