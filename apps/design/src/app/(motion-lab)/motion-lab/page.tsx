import { ButtonLink } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import { MotionLabWorkbench } from "@/components/motion-lab-workbench";
import { distanceSteps, motionRoles, springPresets, staggerSteps } from "@/lib/motion/roles";

export const metadata: Metadata = {
  title: "Motion Lab",
  description:
    "Interactive motion workbench: tune physical springs and copy Token/CSS/JS output, scrub stagger timelines, test mid-flight interruptions, audit reduced-motion policies, and inspect live component surfaces.",
};

export default function MotionLabPage() {
  const presets = springPresets();
  const staggers = staggerSteps();
  const distance = distanceSteps().find((step) => step.name === "lg");
  const press = motionRoles().find((role) => role.id === "press");
  if (!distance || !press) {
    throw new Error("[apps/design] motion distance.lg or motion.press is missing from the tokens");
  }

  return (
    <div className="flex flex-col gap-6 pt-8 pb-16">
      <header
        className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4"
        data-eyebrow="motion lab"
      >
        <div className="flex max-w-3xl flex-col gap-2.5">
          <h1 className="m-0 text-4xl text-foreground leading-heading tracking-display">
            <LocaleText en="Motion Lab" zh="动效实验室" />
          </h1>
          <p className="m-0 text-base text-neutral-11 leading-relaxed sm:text-lg">
            <LocaleText
              en="Tune physical springs into CSS linear() and JS parameters, scrub stagger timelines, test mid-flight velocity preservation, and verify reduced-motion fallbacks."
              zh="实时调校弹簧物理参数并导出 CSS linear() 与 JS 代码，推演错峰时间轴、测试中途打断动量继承，并验证无障碍减弱动态降级策略。"
            />
          </p>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <ButtonLink href="/tokens/motion" size="sm" variant="outline">
            <LocaleText en="Motion Tokens" zh="微动效令牌" />
          </ButtonLink>
        </div>
      </header>

      <MotionLabWorkbench
        distance={distance}
        presets={presets}
        pressDuration={press.duration.value}
        staggers={staggers}
      />
    </div>
  );
}
