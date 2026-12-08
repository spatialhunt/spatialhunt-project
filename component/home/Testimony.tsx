"use client";


const results = [
  { value: "24/25", label: "would recommend SpatialHunt to others" },
  { value: "23/25", label: "found the platform easy to navigate" },
  { value: "22/25", label: "rate landlord and property verification as very important" },
];

export default function Testimony() {
  return (
    <section className="w-full bg-[#F5F5F5]">
      <div className="mx-auto w-full max-w-350 px-5 py-14 md:px-10 md:py-16 lg:px-16 lg:py-20 xl:px-20">
        <div className="mb-10 text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-[#F4B940]">
            EARLY TESTER FEEDBACK
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#2E2E2E] md:text-3xl">
            What our first testers told us
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {results.map((r) => (
            <div
              key={r.value}
              className="rounded-2xl border border-[#E8E8E8] bg-white p-6 text-center shadow-sm"
            >
              <p className="text-4xl font-extrabold text-[#1E5A4F]">{r.value}</p>
              <p className="mt-2 text-sm leading-6 text-[#555]">{r.label}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-[#777]">
          Phase 1 beta test, 7–11 November 2026, 25 testers.
        </p>
      </div>
    </section>
  );
}