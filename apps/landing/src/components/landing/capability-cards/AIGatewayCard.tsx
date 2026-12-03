"use client";

import { Anthropic, DeepSeek, Gemini, OpenAI, Sparkles } from "@nebutra/ui/icons";
import { AnimatedBeam } from "@nebutra/ui/primitives";
import { useTranslations } from "next-intl";
import type { ComponentType } from "react";
import { useRef } from "react";
import { createPublicDocsUrl } from "@/lib/docs-links";
import { CapabilityCard } from "./CapabilityCard";

type ProviderIcon = ComponentType<{ size?: number; className?: string }>;

const CURVATURES = [-30, -10, 10, 30];
const BEAM_DELAYS = [0, 0.6, 1.2, 1.8];
const getProviderIcon = (icon: ProviderIcon) => icon;
const OpenAIIcon = getProviderIcon(OpenAI as ProviderIcon);
const AnthropicIcon = getProviderIcon(Anthropic as ProviderIcon);
const GeminiIcon = getProviderIcon(Gemini as ProviderIcon);
const DeepSeekIcon = getProviderIcon(DeepSeek as ProviderIcon);

export function AIGatewayCard() {
  const t = useTranslations("microLanding.capability");

  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const openaiRef = useRef<HTMLDivElement>(null);
  const anthropicRef = useRef<HTMLDivElement>(null);
  const geminiRef = useRef<HTMLDivElement>(null);
  const deepseekRef = useRef<HTMLDivElement>(null);

  return (
    <CapabilityCard
      title={t("aiGateway.title")}
      description={t("aiGateway.desc")}
      ctaText={t("aiGateway.cta")}
      ctaHref={createPublicDocsUrl("ai/overview")}
      icon={<Sparkles />}
    >
      <div
        ref={containerRef}
        className="relative mt-auto flex w-full max-w-[380px] flex-col items-center justify-center gap-8 py-6"
      >
        {/* Real @nebutra/agents + @nebutra/ai-providers snippet */}
        <div
          style={{ boxShadow: "var(--ring-hairline)" }}
          className="z-20 w-full max-w-[356px] overflow-hidden rounded-[var(--radius-card)] border border-border bg-card"
        >
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-4 py-2.5">
            <div className="flex gap-1.5">
              <div className="size-2.5 rounded-full bg-border" />
              <div className="size-2.5 rounded-full bg-border" />
              <div className="size-2.5 rounded-full bg-border" />
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">routes/ai/chat.ts</span>
          </div>
          <div className="overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-foreground">
            <div>
              <span className="text-primary">import</span> {"{ runWithFallback, streamText }"}{" "}
              <span className="text-primary">from</span>{" "}
              <span className="text-success-strong">'@nebutra/agents';</span>
            </div>
            <div>
              <span className="text-primary">import</span> {"{ resolveFrontierModel }"}{" "}
              <span className="text-primary">from</span>{" "}
              <span className="text-success-strong">'@nebutra/ai-providers';</span>
            </div>
            <div className="mt-2.5 text-muted-foreground">
              {"// Provider fallback + per-tenant metering"}
            </div>
            <div>
              <span className="text-primary">const</span> model ={" "}
              <span className="text-primary">await</span> resolveFrontierModel(
              <span className="text-success-strong">'flagship'</span>);
            </div>
            <div>
              <span className="text-primary">export const</span> reply = runWithFallback(
              {"({ provider }) =>"}
            </div>
            <div className="pl-3">{"streamText(messages, { model, provider })"}</div>
            <div>);</div>
          </div>
        </div>

        <div className="z-10 mt-1 flex w-full items-center justify-between px-4">
          {/* Source Node */}
          <div
            ref={appRef}
            className="z-10 flex size-16 shrink-0 flex-col items-center justify-center rounded-[var(--radius-card)] border border-border bg-card"
            style={{ boxShadow: "var(--ring-hairline)" }}
          >
            <span
              className="text-center text-[11px] font-semibold leading-tight text-foreground"
              style={{ letterSpacing: "var(--tracking-tight)" }}
            >
              Hono
              <br />
              Gateway
            </span>
          </div>

          {/* Connected Providers */}
          <div className="z-10 flex flex-col gap-2.5">
            <div
              ref={openaiRef}
              className="flex items-center gap-2.5 rounded-full border border-border/70 bg-card px-3.5 py-1.5 shadow-xs"
            >
              <OpenAIIcon size={14} className="size-3.5 shrink-0" />
              <span className="text-xs font-medium text-foreground">OpenAI</span>
            </div>
            <div
              ref={anthropicRef}
              className="flex items-center gap-2.5 rounded-full border border-border/70 bg-card px-3.5 py-1.5 shadow-xs"
            >
              <AnthropicIcon size={14} className="size-3.5 shrink-0" />
              <span className="text-xs font-medium text-foreground">Anthropic</span>
            </div>
            <div
              ref={geminiRef}
              className="flex items-center gap-2.5 rounded-full border border-border/70 bg-card px-3.5 py-1.5 shadow-xs"
            >
              <GeminiIcon size={14} className="size-3.5 shrink-0" />
              <span className="text-xs font-medium text-foreground">Gemini</span>
            </div>
            <div
              ref={deepseekRef}
              className="flex items-center gap-2.5 rounded-full border border-border/70 bg-card px-3.5 py-1.5 shadow-xs"
            >
              <DeepSeekIcon size={14} className="size-3.5 shrink-0" />
              <span className="text-xs font-medium text-foreground">DeepSeek</span>
            </div>
          </div>
        </div>

        {/* Connection beams */}
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={appRef}
          toRef={openaiRef}
          curvature={CURVATURES[0]}
          delay={BEAM_DELAYS[0]}
          duration={4.5}
          pathColor="currentColor"
          className="text-border"
          pathWidth={1}
          pathOpacity={0.8}
          gradientStartColor="hsl(var(--primary))"
          gradientStopColor="var(--brand-accent)"
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={appRef}
          toRef={anthropicRef}
          curvature={CURVATURES[1]}
          delay={BEAM_DELAYS[1]}
          duration={4.5}
          pathColor="currentColor"
          className="text-border"
          pathWidth={1}
          pathOpacity={0.8}
          gradientStartColor="hsl(var(--primary))"
          gradientStopColor="var(--brand-accent)"
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={appRef}
          toRef={geminiRef}
          curvature={CURVATURES[2]}
          delay={BEAM_DELAYS[2]}
          duration={4.5}
          pathColor="currentColor"
          className="text-border"
          pathWidth={1}
          pathOpacity={0.8}
          gradientStartColor="hsl(var(--primary))"
          gradientStopColor="var(--brand-accent)"
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={appRef}
          toRef={deepseekRef}
          curvature={CURVATURES[3]}
          delay={BEAM_DELAYS[3]}
          duration={4.5}
          pathColor="currentColor"
          className="text-border"
          pathWidth={1}
          pathOpacity={0.8}
          gradientStartColor="hsl(var(--primary))"
          gradientStopColor="var(--brand-accent)"
        />
      </div>
    </CapabilityCard>
  );
}
