"use client";
import type * as React from "react";
import { useMemo, useState } from "react";
import { cn } from "../utils/cn";
// =============================================================================
// Types
// =============================================================================
export interface ReactionChipProps {
  /** Callback when an emoji is selected */
  onSelect: (emoji: string) => void;
  /** Available emoji options */
  emojis?: string[];
  /** Currently selected emoji */
  selected?: string | undefined;
  /** Additional CSS classes */
  className?: string;
  /** Accessible name for the reaction picker group. Pass a translated string. */
  addReactionLabel?: string;
}
export interface ReactionBadgeProps {
  /** Emoji to display */
  emoji: string;
  /** Reaction count */
  count: number;
  /** Whether to show bump animation */
  bump?: boolean;
  /** Additional CSS classes */
  className?: string;
}
export interface MessageWithReactionsProps {
  /** Message text content. Ignored when `children` are supplied. */
  text?: string | undefined;
  /** Available emoji options for reactions */
  reactionOptions?: string[];
  /** Additional CSS classes */
  className?: string;
  /** Children to render instead of text */
  children?: React.ReactNode;
}
// =============================================================================
// ReactionChip Component
// =============================================================================
/**
 * ReactionChip - Floating emoji reaction picker
 *
 * A compact chip with emoji buttons for adding reactions.
 * Typically shown on hover over messages.
 *
 * @example Basic usage
 * ```tsx
 * <ReactionChip
 *   onSelect={(emoji) => console.log(emoji)}
 *   selected="👍"
 * />
 * ```
 *
 * @example Custom emojis
 * ```tsx
 * <ReactionChip
 *   emojis={["🔥", "💯", "🙌", "✨"]}
 *   onSelect={handleReaction}
 * />
 * ```
 */
export function ReactionChip({
  onSelect,
  className,
  emojis = ["👍", "❤️", "😂", "🎉"],
  selected,
  addReactionLabel = "Add reaction",
}: ReactionChipProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: ARIA pattern
    <div
      className={cn(
        "pointer-events-auto flex items-center gap-1 rounded-full",
        "bg-card/90 px-2 py-1 shadow-sm ring-1 ring-border backdrop-blur",
        "transition-[box-shadow] duration-micro ease-out motion-reduce:transition-none",
        className,
      )}
      role="group"
      aria-label={addReactionLabel}
    >
      {emojis.map((em) => {
        const isActive = selected === em;
        const btnClassName = cn(
          "rounded-full p-1 text-base leading-none",
          "transition-[background-color,box-shadow,transform,scale] duration-micro ease-out",
          "hover:bg-accent active:scale-95 focus-visible:bg-accent focus-visible:outline-none motion-reduce:active:scale-100 motion-reduce:transition-none",
          isActive && "bg-muted ring-1 ring-border dark:bg-muted/70",
        );
        const handleMouseDown = (evt: React.MouseEvent) => evt.preventDefault();
        const handleBtnClick = (evt: React.MouseEvent<HTMLButtonElement>) => {
          const btn = evt.currentTarget;
          onSelect(em);
          setTimeout(() => btn.blur(), 0);
        };
        const label = `React with ${em}`;
        return isActive ? (
          <button
            key={em}
            type="button"
            onMouseDown={handleMouseDown}
            onClick={handleBtnClick}
            aria-pressed="true"
            className={btnClassName}
            aria-label={label}
            title={label}
          >
            {em}
          </button>
        ) : (
          <button
            key={em}
            type="button"
            onMouseDown={handleMouseDown}
            onClick={handleBtnClick}
            aria-pressed="false"
            className={btnClassName}
            aria-label={label}
            title={label}
          >
            {em}
          </button>
        );
      })}
    </div>
  );
}
// =============================================================================
// ReactionBadge Component
// =============================================================================
/**
 * ReactionBadge - Display a single reaction with count
 *
 * @example
 * ```tsx
 * <ReactionBadge emoji="👍" count={5} />
 * ```
 */
export function ReactionBadge({ emoji, count, bump = false, className }: ReactionBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full",
        "bg-muted px-2 py-0.5 text-xs text-foreground/80 ring-1 ring-border",
        "animate-[fade-in_var(--motion-duration-micro)_var(--motion-ease-out)] transition-[transform,scale] duration-micro ease-out motion-reduce:animate-none motion-reduce:transition-none",
        bump ? "scale-110 motion-reduce:scale-100" : "scale-100",
        className,
      )}
      title={`${emoji} ${count}`}
    >
      <span className="sr-only">
        {emoji} {count}
      </span>
      <span aria-hidden="true">{emoji}</span>
      <span aria-hidden="true" className="tabular-nums">
        {count}
      </span>
    </span>
  );
}
// =============================================================================
// MessageWithReactions Component
// =============================================================================
/**
 * MessageWithReactions - Message card with hover reaction picker
 *
 * A pre-composed message component that shows a reaction chip
 * when hovered, allowing users to react with emojis.
 *
 * @example Basic usage
 * ```tsx
 * <MessageWithReactions text="Great work on this feature!" />
 * ```
 *
 * @example With custom emojis
 * ```tsx
 * <MessageWithReactions
 *   text="Check out this new design"
 *   reactionOptions={["🔥", "💯", "🙌", "✨", "👀"]}
 * />
 * ```
 *
 * @example With children
 * ```tsx
 * <MessageWithReactions reactionOptions={["👍", "❤️"]}>
 *   <p>Custom content here</p>
 *   <img src="/screenshot.png" alt="Screenshot" />
 * </MessageWithReactions>
 * ```
 */
export function MessageWithReactions({
  text,
  reactionOptions = ["👍", "❤️", "😂", "🎉"],
  className,
  children,
}: MessageWithReactionsProps) {
  const [selectedReaction, setSelectedReaction] = useState<string | null>(null);
  const [bump, setBump] = useState(false);
  function handleSelect(emoji: string) {
    setSelectedReaction((prev) => {
      const next = prev === emoji ? null : emoji;
      if (next) {
        setBump(true);
        setTimeout(() => setBump(false), 180);
      }
      return next;
    });
  }
  const activeReactions = useMemo(() => {
    return selectedReaction ? [[selectedReaction, 1] as const] : [];
  }, [selectedReaction]);
  return (
    <div
      className={cn(
        "group relative inline-block max-w-sm",
        "rounded-[var(--radius-lg)] border border-border bg-card px-3 py-2",
        "text-sm text-foreground shadow-sm",
        className,
      )}
    >
      {children ?? (text ? <p className="text-pretty">{text}</p> : null)}
      {/* Reactions row */}
      {activeReactions.length > 0 && (
        <div
          className="mt-2 flex flex-wrap items-center gap-1.5"
          aria-live="polite"
          aria-atomic="false"
        >
          {activeReactions.map(([emoji, count]) => (
            <ReactionBadge key={emoji} emoji={emoji} count={count} bump={bump} />
          ))}
        </div>
      )}
      {/* Hover reaction chip */}
      <div
        className={cn(
          "pointer-events-none absolute -top-3 end-0 z-10",
          "translate-y-1 opacity-0",
          "transition-[background-color,border-color,box-shadow,color,opacity,transform,translate] duration-micro ease-out motion-reduce:transition-none motion-reduce:translate-y-0",
          "group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100",
          "focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100",
        )}
      >
        <ReactionChip
          onSelect={handleSelect}
          emojis={reactionOptions}
          selected={selectedReaction ?? undefined}
        />
      </div>
    </div>
  );
}
