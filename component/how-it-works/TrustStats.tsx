import Image from "next/image";

type TrustStat = {
  value: string;
  label: string;
  icon: string;
};

const trustStats: TrustStat[] = [
  { value: "3", label: "Verification checks per listing", icon: "/ic_outline-gpp-good1.svg" },
  { value: "100%", label: "Listings reviewed before going live", icon: "/tdesign_secured1.svg" },
  { value: "Direct", label: "Chat with landlords", icon: "/bi_people1.svg" },
  { value: "Lagos", label: "Launch city", icon: "/ci_house-02.svg" },
];

export default function TrustStats() {
  return (
    <section className="w-full px-6 py-8">
      <div className="mx-auto flex max-w-335 flex-col items-stretch rounded-lg bg-[#1E5A4F] px-5 py-6 text-white md:flex-row md:items-center md:justify-between md:px-7 md:py-5">

        {/* Trust message */}
        <div className="flex max-w-none items-center gap-4 md:max-w-sm">
          <div className="shrink-0">
            <Image
              src="/ic_outline-gpp-good1.svg"
              alt=""
              width={45}
              height={45}
              className="h-10 w-10 md:h-11 md:w-11"
            />
          </div>
          <div>
            <h2 className="text-base font-bold leading-6">Trust is our foundation</h2>
            <p className="mt-1 text-xs leading-5 text-white/90">
              Every property and landlord on SpatialHunt is reviewed by our team before it goes
              live, so you can rent and list with confidence.
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="my-5 h-px w-full bg-white/30 md:mx-7 md:my-0 md:h-14 md:w-px" />

        {/* Facts */}
        <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4 md:gap-y-0">
          {trustStats.map((stat) => (
            <div key={stat.label} className="flex items-center gap-3">
              <div className="shrink-0">
                <Image
                  src={stat.icon}
                  alt=""
                  width={32}
                  height={32}
                  className="h-8 w-8 object-contain"
                />
              </div>
              <div>
                <p className="text-base font-bold leading-6">{stat.value}</p>
                <p className="text-xs leading-4 text-white/90">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}