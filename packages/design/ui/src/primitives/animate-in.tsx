"use client";

import { brandSpring, emerge, flow } from "@nebutra/brand";
import type * as React from "react";
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useReducedMotion as useFramerReducedMotion,
} from "../shared/animation/motion";
import {
  motionDurations,
  motionVariants,
  staggerContainers,
  viewportSettings,
} from "../tokens/motion";

// ─────────────────────────────────────────────────────────────
// Fallback variant for `fadeIn` (not present in motionVariants)
// ─────────────────────────────────────────────────────────────

const fadeInVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.3 },
} as const;

// ─────────────────────────────────────────────────────────────
// Variant presets
// ─────────────────────────────────────────────────────────────

const PRESETS = {
  /** 涌现 — materialize from the cloud */
  emerge: {
    initial: emerge.initial,
    animate: emerge.animate,
    exit: emerge.exit,
    transition: emerge.transition,
  },
  /** 流动 — stream horizontally */
  flow: {
    initial: flow.initial,
    animate: flow.animate,
    exit: flow.exit,
    transition: flow.transition,
  },
  /** Simple fade */
  fade: fadeInVariant,
  /** Fade + rise */
  fadeUp: motionVariants.fadeInUp,
  /** Scale in */
  scale: motionVariants.scaleIn,
  /**
   * Keyed content swap — short, symmetric, blur-softened. Rises in, sinks out.
   * Shorter and shallower than `emerge` on purpose: a swap replaces content the
   * reader is already looking at, so it must resolve inside the reveal rail.
   * Pair with `AnimateSwap`.
   */
  swap: {
    initial: { opacity: 0, transform: "translateY(10px)", filter: "blur(4px)" },
    animate: { opacity: 1, transform: "translateY(0px)", filter: "blur(0px)" },
    exit: { opacity: 0, transform: "translateY(-10px)", filter: "blur(4px)" },
    transition: { duration: motionDurations.reveal / 1000 },
  },
  /** Off-canvas panel entering from the right edge (drawer, sheet). */
  slideFromRight: {
    initial: { transform: "translateX(100%)" },
    animate: { transform: "translateX(0%)" },
    exit: { transform: "translateX(100%)" },
    transition: brandSpring.default,
  },
  /** Off-canvas panel entering from the left edge. */
  slideFromLeft: {
    initial: { transform: "translateX(-100%)" },
    animate: { transform: "translateX(0%)" },
    exit: { transform: "translateX(-100%)" },
    transition: brandSpring.default,
  },
  /** Off-canvas panel entering from the top edge (banner, command bar). */
  slideFromTop: {
    initial: { transform: "translateY(-100%)" },
    animate: { transform: "translateY(0%)" },
    exit: { transform: "translateY(-100%)" },
    transition: brandSpring.default,
  },
  /** Off-canvas panel entering from the bottom edge (mobile action sheet). */
  slideFromBottom: {
    initial: { transform: "translateY(100%)" },
    animate: { transform: "translateY(0%)" },
    exit: { transform: "translateY(100%)" },
    transition: brandSpring.default,
  },
} as const;

type Preset = keyof typeof PRESETS;

/**
 * DOM attributes forwarded to the underlying element.
 *
 * Without this, anything needing `role`, `aria-*`, `onClick` or `onKeyDown` —
 * every dialog, drawer and tabpanel — has to drop out of `AnimateIn` and
 * hand-roll its own `m.div`, which is how reduced-motion branching and raw
 * duration numbers keep reappearing at call sites.
 *
 * The four drag/animation handlers are omitted because framer-motion redefines
 * them with incompatible signatures. `style` is omitted because framer's
 * `MotionStyle` rejects `undefined` under `exactOptionalPropertyTypes`, and an
 * animated element's static styling belongs in `className` anyway.
 */
type ForwardedDivProps = Omit<
  React.ComponentPropsWithoutRef<"div">,
  "children" | "className" | "style" | "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
>;

type MotionDivProps = React.ComponentProps<typeof m.div>;
type MotionInitial = NonNullable<MotionDivProps["initial"]>;
type MotionAnimate = NonNullable<MotionDivProps["whileInView"]>;
type MotionExit = NonNullable<MotionDivProps["exit"]>;
type MotionTransition = NonNullable<MotionDivProps["transition"]>;

function MotionDiv(props: MotionDivProps) {
  return (
    <LazyMotion features={domAnimation}>
      <m.div {...props} />
    </LazyMotion>
  );
}

// ─────────────────────────────────────────────────────────────
// AnimateIn
// ─────────────────────────────────────────────────────────────

export interface AnimateInProps extends ForwardedDivProps {
  /** Optional: a purely decorative animated surface (a backdrop) has no content. */
  children?: React.ReactNode;
  /**
   * Entrance treatment; reduced-motion preferences replace travel and blur with opacity.
   * @default "fade"
   */
  preset?: Preset;
  /** Seconds to wait before starting the transition. */
  delay?: number;
  /** Positive duration override in seconds; zero retains the preset's transition duration. */
  duration?: number;
  /** Start once when the element enters the viewport rather than on mount. */
  inView?: boolean;
  /**
   * SSR-safe mode for above-the-fold server-rendered hero/page roots: skips
   * `initial={{ opacity: 0 }}` so initial HTML paints at `opacity: 1` without a
   * pre-hydration blank flash, using a CSS transform-only micro-rise instead.
   */
  ssrSafe?: boolean;
  /** Classes applied to the animated div; use these for static styling. */
  className?: string;
}

/**
 * AnimateIn — wraps any content in a branded entrance animation.
 *
 * Respects `prefers-reduced-motion` by fading only (no translate/blur).
 *
 * @example
 * <AnimateIn preset="emerge" delay={0.1}>
 *   <Card>...</Card>
 * </AnimateIn>
 */
// NOTE: parameter-level destructuring loses optionality during dist .js emit —
// Next.js build then mis-infers optional props as required `any`. Use the
// `props: AnimateInProps` form and destructure inside.
export function AnimateIn(props: AnimateInProps) {
  const {
    children,
    preset = "fade",
    delay = 0,
    duration,
    inView = false,
    ssrSafe = false,
    className,
    ...rest
  } = props;
  const shouldReduce = useFramerReducedMotion();
  const base = PRESETS[preset] || PRESETS.fade;

  if (ssrSafe && !inView) {
    const ssrClassName = [
      "motion-safe:animate-[ssr-rise_180ms_var(--motion-ease-out,cubic-bezier(0.16,1,0.3,1))_both]",
      className,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <MotionDiv {...rest} className={ssrClassName} initial={false}>
        {children}
      </MotionDiv>
    );
  }

  // Accessibility: honour prefers-reduced-motion
  const initial = (shouldReduce ? { opacity: 0 } : base.initial) as MotionInitial;
  const animate = (shouldReduce ? { opacity: 1 } : base.animate) as MotionAnimate;
  const exit = (shouldReduce ? { opacity: 0 } : "exit" in base ? base.exit : undefined) as
    | MotionExit
    | undefined;
  const transition = {
    ...(shouldReduce ? { duration: 0.15 } : base.transition),
    delay,
    ...(duration ? { duration } : {}),
  } as MotionTransition;

  if (inView) {
    return (
      <MotionDiv
        {...rest}
        className={className}
        initial={initial}
        whileInView={animate}
        {...(exit && { exit })}
        transition={transition}
        viewport={viewportSettings.once}
      >
        {children}
      </MotionDiv>
    );
  }

  return (
    <MotionDiv
      {...rest}
      className={className}
      initial={initial}
      animate={animate}
      {...(exit && { exit })}
      transition={transition}
    >
      {children}
    </MotionDiv>
  );
}

// ─────────────────────────────────────────────────────────────
// AnimateSwap — keyed content exchange
// ─────────────────────────────────────────────────────────────

export interface AnimateSwapProps extends AnimateInProps {
  /**
   * Identity of the content currently rendered. When it changes, the outgoing
   * content plays its exit and is fully unmounted before the incoming content
   * enters (`AnimatePresence mode="wait"`).
   */
  swapKey: React.Key;
}

/**
 * AnimateSwap — swap one piece of content for another, one at a time.
 *
 * `AnimateIn` can only animate an entrance: it has no `AnimatePresence`, so its
 * `exit` never plays and a keyed replacement cross-fades on top of itself. Any
 * tab panel, step body or filtered result set therefore had to hand-roll
 * `AnimatePresence mode="wait"` plus a raw `m.div`. This is that pattern, once.
 *
 * Reduced motion is inherited from `AnimateIn`: opacity only, no travel, no blur.
 *
 * @example
 * <AnimateSwap swapKey={activeTab} preset="swap" role="tabpanel">
 *   {panelFor(activeTab)}
 * </AnimateSwap>
 */
export function AnimateSwap(props: AnimateSwapProps) {
  const { swapKey, ...animateInProps } = props;

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence mode="wait">
        <AnimateIn key={swapKey} {...animateInProps} />
      </AnimatePresence>
    </LazyMotion>
  );
}

// ─────────────────────────────────────────────────────────────
// AnimateInGroup — staggered list of children
// ─────────────────────────────────────────────────────────────

export interface AnimateInGroupProps {
  /** Content inside the container; child motion variants must respond to its animation labels. */
  children: React.ReactNode;
  /**
   * Chooses the delay between participating child animations.
   * @default "normal"
   */
  stagger?: "fast" | "normal" | "slow";
  /** Accepted for compatibility but currently unused; choose entrance treatments on the children. */
  preset?: Preset;
  /** Start the container's sequence once on viewport entry; ignored when motion is reduced. */
  inView?: boolean;
  /** Classes applied to the container div, including in the reduced-motion fallback. */
  className?: string;
}

/**
 * Container that broadcasts animation labels and stagger timing to participating motion children.
 * Reduced motion renders a plain div. Children with their own animation targets run independently.
 *
 * @example
 * <AnimateInGroup stagger="normal" inView>
 *   {items.map(item => <AnimateIn key={item.id} preset="fadeUp">{item}</AnimateIn>)}
 * </AnimateInGroup>
 */
export function AnimateInGroup(props: AnimateInGroupProps) {
  const { children, stagger = "normal", inView = false, className } = props;
  const shouldReduce = useFramerReducedMotion();
  const container = staggerContainers[stagger];

  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }

  if (inView) {
    return (
      <MotionDiv
        className={className}
        initial="initial"
        whileInView="animate"
        viewport={viewportSettings.once}
        variants={container}
      >
        {children}
      </MotionDiv>
    );
  }

  return (
    <MotionDiv className={className} initial="initial" animate="animate" variants={container}>
      {children}
    </MotionDiv>
  );
}

// Re-export brandSpring for consumers who need it alongside AnimateIn
export { brandSpring };
