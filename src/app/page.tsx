import { Suspense } from "react";
import { connection } from "next/server";
import { Hero } from "@/components/sections/hero";
import { FeaturedFirms } from "@/components/sections/featured-firms";
import { Features } from "@/components/sections/features";
import { WhyIndianProps } from "@/components/sections/why-indianprops";
import { HowItWorks } from "@/components/sections/how-it-works";
import { CouponsPreview } from "@/components/sections/coupons-preview";
import { ReviewsPreview } from "@/components/sections/reviews-preview";
import { About } from "@/components/sections/about";
import { CallToAction } from "@/components/sections/cta";
import { getLandingData } from "@/lib/landing-queries";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="bg-navy py-24 text-center text-sm text-slate-400">
          Loading IndianProps…
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}

async function LandingContent() {
  await connection();
  const landing = await getLandingData();
  return (
    <>
      <Hero landing={landing} />
      <FeaturedFirms firms={landing.firms} />
      <Features />
      <WhyIndianProps />
      <HowItWorks />
      <CouponsPreview coupons={landing.coupons} />
      <ReviewsPreview />
      <About />
      <CallToAction />
    </>
  );
}
