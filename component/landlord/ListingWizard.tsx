"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Select, Textarea } from "@/component/ui/Primitives";
import { Surface } from "@/component/ui/Primitives";
import { propertyService } from "@/lib/services/property.service";
import { describeApiError, isHttpUrl } from "@/lib/form-helpers";
import { formatNaira } from "@/lib/property-display";
import type { Property, PropertyType, PricePeriod } from "@/lib/types";

// "Swimming Pool" and "Air Conditioning" must match the spelling the search filters use
const AMENITIES = [
  "Water",
  "Electricity",
  "Power backup",
  "Security",
  "Road access",
  "Parking",
  "Kitchen",
  "Balcony",
  "Swimming Pool",
  "Air Conditioning",
] as const;

const STEPS = ["Basics", "Location", "Pricing", "Amenities", "Photos", "Walkthrough", "Review"] as const;

export type ListingDraft = {
  title: string;
  description: string;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  address: string;
  city: string;
  state: string;
  price: string;
  pricePeriod: PricePeriod;
  amenities: string[];
  photoUrls: string;
  walkthroughUrl: string;
};

const emptyDraft: ListingDraft = {
  title: "",
  description: "",
  type: "APARTMENT",
  bedrooms: 1,
  bathrooms: 1,
  address: "",
  city: "Lagos",
  state: "Lagos",
  price: "",
  pricePeriod: "YEARLY",
  amenities: [],
  photoUrls: "",
  walkthroughUrl: "",
};

function draftFromProperty(p: Property): ListingDraft {
  return {
    title: p.title,
    description: p.description,
    type: p.type,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    address: p.address,
    city: p.city,
    state: p.state,
    price: String(p.price),
    pricePeriod: p.pricePeriod ?? "YEARLY",
    amenities: p.amenities ?? [],
    photoUrls: (p.photos ?? []).filter((ph) => !ph.isWalkthroughVideo).map((ph) => ph.url).join("\n"),
    walkthroughUrl: (p.photos ?? []).find((ph) => ph.isWalkthroughVideo)?.url ?? "",
  };
}

function parseLinks(text: string): string[] {
  const links = text.split("\n").map((u) => u.trim()).filter(Boolean);
  return [...new Set(links)];
}

function findProblems(d: ListingDraft): string[] {
  const problems: string[] = [];
  if (d.title.trim().length < 5) problems.push("Title must be at least 5 characters.");
  if (d.description.trim().length < 20) problems.push("Description must be at least 20 characters.");
  if (d.address.trim().length < 3) problems.push("Enter the street address.");
  if (d.city.trim().length < 2) problems.push("Enter the city.");
  if (d.state.trim().length < 2) problems.push("Enter the state.");
  if (!(Number(d.price) > 0)) problems.push("Enter a price above ₦0.");

  const links = parseLinks(d.photoUrls);
  if (links.length === 0) problems.push("Add at least one photo link.");
  const badLinks = links.filter((u) => !isHttpUrl(u));
  if (badLinks.length > 0) problems.push(`Not valid web links (must start with https://): ${badLinks.join(", ")}`);
  if (d.walkthroughUrl.trim() && !isHttpUrl(d.walkthroughUrl)) {
    problems.push("The walkthrough video link isn't a valid web link.");
  }
  return problems;
}

export function ListingWizard({
  propertyId,
  initialProperty,
}: {
  propertyId?: string;
  initialProperty?: Property;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ListingDraft>(
    initialProperty ? draftFromProperty(initialProperty) : emptyDraft,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If the listing was created but a later step failed, a retry updates it instead of creating a duplicate.
  const [createdId, setCreatedId] = useState<string | null>(null);
  // Links already saved on the server, so the same photo is never added twice.
  const savedLinks = useRef<Set<string>>(new Set((initialProperty?.photos ?? []).map((p) => p.url)));

  const targetId = propertyId ?? createdId;
  const startingStatus = initialProperty?.status;
  // New listings, drafts and rejected listings go to review; other statuses just save the edits.
  const needsReview = !propertyId || startingStatus === "DRAFT" || startingStatus === "REJECTED";
  const problems = findProblems(draft);

  function update<K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function toggleAmenity(name: string) {
    setDraft((d) => ({
      ...d,
      amenities: d.amenities.includes(name)
        ? d.amenities.filter((a) => a !== name)
        : [...d.amenities, name],
    }));
  }

  async function submit() {
    if (problems.length > 0) {
      setError(problems[0]);
      setStep(STEPS.length - 1);
      return;
    }

    setSubmitting(true);
    setError(null);

    const payload: Partial<Property> = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      type: draft.type,
      bedrooms: draft.bedrooms,
      bathrooms: draft.bathrooms,
      address: draft.address.trim(),
      city: draft.city.trim(),
      state: draft.state.trim(),
      price: Number(draft.price),
      pricePeriod: draft.pricePeriod,
      amenities: draft.amenities,
    };

    try {
      let id = targetId;
      if (id) {
        await propertyService.update(id, payload);
      } else {
        const created = await propertyService.create(payload);
        id = created.id;
        setCreatedId(id);
      }

      const links = parseLinks(draft.photoUrls);
      for (let i = 0; i < links.length; i++) {
        if (savedLinks.current.has(links[i])) continue;
        await propertyService.addPhoto(id, { url: links[i], order: i });
        savedLinks.current.add(links[i]);
      }

      const video = draft.walkthroughUrl.trim();
      if (video && !savedLinks.current.has(video)) {
        await propertyService.addPhoto(id, {
          url: video,
          isWalkthroughVideo: true,
          order: links.length,
        });
        savedLinks.current.add(video);
      }

      if (needsReview) {
        await propertyService.submit(id);
      }

      router.push("/landlord/listings");
    } catch (err) {
      const d = describeApiError(err);
      setError(
        d.network
          ? "Could not reach the server. Your details are still here, so try again."
          : d.message,
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(i)}
            className={`rounded-[5px] px-3 py-1.5 text-xs font-semibold ${
              i === step ? "bg-[#1E5A4F] text-white" : "bg-[#EEEEEE] text-[#555555]"
            }`}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>

      <Surface>
        {step === 0 && (
          <div className="space-y-4">
            <Input label="Title" value={draft.title} onChange={(e) => update("title", e.target.value)} />
            <Textarea
              label="Description"
              rows={4}
              value={draft.description}
              onChange={(e) => update("description", e.target.value)}
            />
            <Select
              label="Property type"
              value={draft.type}
              onChange={(e) => update("type", e.target.value as PropertyType)}
            >
              <option value="SINGLE_ROOM">Single room</option>
              <option value="APARTMENT">Apartment</option>
              <option value="HOUSE">House</option>
            </Select>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Bedrooms"
                type="number"
                min={0}
                value={draft.bedrooms}
                onChange={(e) => update("bedrooms", Number(e.target.value))}
              />
              <Input
                label="Bathrooms"
                type="number"
                min={0}
                value={draft.bathrooms}
                onChange={(e) => update("bathrooms", Number(e.target.value))}
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <Input label="Address" value={draft.address} onChange={(e) => update("address", e.target.value)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="City" value={draft.city} onChange={(e) => update("city", e.target.value)} />
              <Input label="State" value={draft.state} onChange={(e) => update("state", e.target.value)} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <Input
              label="Price (₦)"
              type="number"
              min={0}
              value={draft.price}
              onChange={(e) => update("price", e.target.value)}
            />
            <Select
              label="Price period"
              value={draft.pricePeriod}
              onChange={(e) => update("pricePeriod", e.target.value as PricePeriod)}
            >
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </Select>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {AMENITIES.map((a) => (
              <label key={a} className="flex items-center gap-2 text-sm text-[#2E2E2E]">
                <input
                  type="checkbox"
                  checked={draft.amenities.includes(a)}
                  onChange={() => toggleAmenity(a)}
                  className="accent-[#1E5A4F]"
                />
                {a}
              </label>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-2">
            <Textarea
              label="Photo links (one per line, at least one)"
              rows={6}
              placeholder="https://example.com/photo1.jpg"
              value={draft.photoUrls}
              onChange={(e) => update("photoUrls", e.target.value)}
            />
            {propertyId && (
              <p className="text-xs text-[#777777]">
                New links are added to your listing. Removing a link here does not delete a photo
                that is already saved.
              </p>
            )}
          </div>
        )}

        {step === 5 && (
          <Input
            label="Walkthrough video link (optional)"
            placeholder="https://example.com/walkthrough.mp4"
            value={draft.walkthroughUrl}
            onChange={(e) => update("walkthroughUrl", e.target.value)}
          />
        )}

        {step === 6 && (
          <div className="space-y-3 text-sm text-[#2E2E2E]">
            <p><strong>Title:</strong> {draft.title || "—"}</p>
            <p><strong>Location:</strong> {draft.address || "—"}, {draft.city}, {draft.state}</p>
            <p>
              <strong>Price:</strong>{" "}
              {Number(draft.price) > 0 ? formatNaira(draft.price) : "—"}{" "}
              {draft.pricePeriod === "YEARLY" ? "per year" : "per month"}
            </p>
            <p><strong>Amenities:</strong> {draft.amenities.join(", ") || "None"}</p>
            <p><strong>Photos:</strong> {parseLinks(draft.photoUrls).length} link(s)</p>

            {problems.length > 0 && (
              <div className="rounded-[7px] bg-[#FFF6D9] p-3">
                <p className="font-semibold text-[#C58D16]">Fix these before submitting:</p>
                <ul className="mt-1 list-disc pl-5 text-[#555555]">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            {error && <p className="text-[#B42318]">{error}</p>}
          </div>
        )}

        <div className="mt-6 flex justify-between gap-3">
          <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button variant="primary" onClick={() => setStep((s) => s + 1)}>
              Continue
            </Button>
          ) : (
            <Button
              variant="primary"
              disabled={submitting || problems.length > 0}
              onClick={() => void submit()}
            >
              {submitting ? "Submitting…" : needsReview ? "Submit listing" : "Save changes"}
            </Button>
          )}
        </div>
      </Surface>
    </div>
  );
}