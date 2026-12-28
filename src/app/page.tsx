import { Hero } from "@/components/sections/hero";
import { Features } from "@/components/sections/features";
import { WhyIndianProps } from "@/components/sections/why-indianprops";
import { HowItWorks } from "@/components/sections/how-it-works";
import { CouponsPreview } from "@/components/sections/coupons-preview";
import { ReviewsPreview } from "@/components/sections/reviews-preview";
import { About } from "@/components/sections/about";
import { CallToAction } from "@/components/sections/cta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Features />
      <WhyIndianProps />
      <HowItWorks />
      <CouponsPreview />
      <ReviewsPreview />
      <About />
      <CallToAction />
    </>
  );
}
