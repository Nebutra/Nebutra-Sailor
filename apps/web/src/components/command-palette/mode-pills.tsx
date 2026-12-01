"use client";

import { LayoutGroup, MotionConfig, motion } from "@nebutra/ui/shared/animation/motion";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import {
  ACCENT_ACTIVE_CLASSES,
  type CommandMode,
  MODES,
  useCommandMode,
} from "./command-mode-context";

/**
 * Mode pills — WAI-ARIA radiogroup with full keyboard support.
 *
 * Keyboard model (matches WAI-ARIA radio pattern):
 * ←/↑ move to previous mode (wraps)
 * →/↓ move to next mode (wraps)
 * Home first mode
 * End last mode
 * Space activate current focused mode (Enter also fires onClick natively)
 *
 * The `tabIndex={isActive ? 0 : -1}` roving tab-index focuses only the
 * currently-selected pill — Tab into the group lands on the active one.
 */
export function ModePills() {
  const tc = useTranslations("copy.commandPaletteModePills");
  const { mode, setMode } = useCommandMode();
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);

  const focusByIndex = (index: number) => {
    const wrapped = ((index % MODES.length) + MODES.length) % MODES.length;
    const next = MODES[wrapped];
    setMode(next.id);
    // Schedule focus after state commit so the now-tabIndex=0 button gets it.
    queueMicrotask(() => {
      buttonsRef.current[wrapped]?.focus();
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        focusByIndex(currentIndex + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        focusByIndex(currentIndex - 1);
        break;
      case "Home":
        event.preventDefault();
        focusByIndex(0);
        break;
      case "End":
        event.preventDefault();
        focusByIndex(MODES.length - 1);
        break;
      case " ":
        event.preventDefault();
        setMode(MODES[currentIndex].id as CommandMode);
        break;
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={tc("commandMode")}
      data-tour-id="mode-pills"
      className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <MotionConfig reducedMotion="user">
        <LayoutGroup id="web-command-mode-pills">
          <div className="flex w-max items-center gap-2 sm:w-full sm:flex-wrap sm:justify-center">
            {MODES.map((meta, index) => {
              const Icon = meta.icon;
              const isActive = mode === meta.id;
              return (
                // biome-ignore lint/a11y/useSemanticElements: visual pill group — input[type=radio] cannot host icon+label children and styled focus ring
                <button
                  key={meta.id}
                  ref={(el) => {
                    buttonsRef.current[index] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  tabIndex={isActive ? 0 : -1}
                  title={meta.description}
                  onClick={() => setMode(meta.id)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-[background-color,border-color,box-shadow,color,transform,scale] duration-150 active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100 ${
                    isActive
                      ? "border-transparent text-foreground"
                      : "border-neutral-6 bg-neutral-1 text-neutral-11 hover:bg-neutral-2 hover:text-neutral-12"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="web-command-mode-active"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className={`pointer-events-none absolute inset-0 rounded-full border ${ACCENT_ACTIVE_CLASSES[meta.accent]}`}
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon className="h-3 w-3" />
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </MotionConfig>
    </div>
  );
}
