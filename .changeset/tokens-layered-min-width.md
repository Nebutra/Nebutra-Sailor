---
"@nebutra/design-tokens": patch
"@nebutra/tokens": patch
---

The mobile rule that lets flex and grid children shrink below their content
(`.grid > *, .flex > * { min-width: 0 }` under 768px) now sits in
`@layer base`. Unlayered, it beat every `min-w-*` utility on those children,
so a control that asked for a minimum width was squeezed anyway on phones.
