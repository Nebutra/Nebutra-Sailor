"use client";

import { Heading } from "@nebutra/ui/primitives";
import { useTranslations } from "next-intl";
import { RevealGroup } from "@/shared/animation/reveal-group";
import { AIGatewayCard, BillingCard, MultiTenantCard, RBACCard } from "./capability-cards";

export function CapabilityMatrixSection() {
  const t = useTranslations("microLanding.capability");

  return (
    <section
      id="capabilities"
      className="relative w-full scroll-mt-24 overflow-hidden bg-background py-24"
    >
      <div className="relative z-10 px-8 xl:px-16">
        {/* Section header, as the site's Intro sets one: left on the page grid, the label in
            sentence case above it, no badge pill. */}
        <div className="mb-16 md:mb-20">
          <p className="mb-4 text-sm text-muted-foreground">{t("badge")}</p>
          <Heading level={2} display className="max-w-3xl">
            {t("title")}
          </Heading>
        </div>

        {/* 2x2 Capability Bento — CSS/IntersectionObserver RevealGroup (zero GSAP, respects reduced motion) */}
        <RevealGroup className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="h-full">
            <MultiTenantCard />
          </div>
          <div className="h-full">
            <AIGatewayCard />
          </div>
          <div className="h-full">
            <RBACCard />
          </div>
          <div className="h-full">
            <BillingCard />
          </div>
        </RevealGroup>
      </div>
    </section>
  );
}

CapabilityMatrixSection.displayName = "CapabilityMatrixSection";
