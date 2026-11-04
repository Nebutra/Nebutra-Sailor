---
"@nebutra/ui": patch
---

Reduced motion no longer leaves content displaced. `AnimateIn`,
`NoisePatternCard`, the terminal's `AnimatedSpan` and `Tree` used to pick
different `initial`/`animate` targets when `prefers-reduced-motion` was set.
The server cannot read that preference, so hydration kept the server's
transform and the reduced target never moved it back: on a server-rendered
page, every reveal stayed 5–20px out of place. The targets are now the same
either way and only the transition depends on the preference — travel, scale
and blur jump, opacity alone fades.
