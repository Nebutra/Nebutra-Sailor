/**
 * @nebutra/consumer-ui — consumer-grade interaction kit (motion language,
 * physics bubble picker, collectible foil card, headless share actions).
 * Product-agnostic: products bring their own content, art and copy.
 * Styles: import "@nebutra/consumer-ui/styles.css".
 */
export { type BubbleItem, BubblePicker, type BubblePickerProps } from "./bubble-picker";
export { FoilCard } from "./foil-card";
export { duration, prefersReducedMotion, spring } from "./motion";
export { type ShareOutcome, saveNodeAsPng, shareLink, useShareCard } from "./share";
