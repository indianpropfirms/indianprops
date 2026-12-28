import {
  Building2,
  Flag,
  MessageSquareText,
  Scale,
  Ticket,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SectionHeading } from "@/components/section-heading";
import { features } from "@/lib/content";

const icons: Record<string, LucideIcon> = {
  Building2,
  Scale,
  Ticket,
  MessageSquareText,
  Flag,
  Wallet,
};

export function Features() {
  return (
    <section id="features" className="bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="What you can do"
          title="Everything You Need to Research Trading Firms"
          description="A single, organised place to explore providers, understand programme terms and learn from trader experiences."
          align="center"
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = icons[feature.icon];
            return (
              <Card
                key={feature.title}
                className="border border-border/70 bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-green/35 hover:shadow-md"
              >
                <CardContent className="space-y-4 p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-green-soft text-brand-green">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight text-navy">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
