---
"@nebutra/design-tokens": patch
"@nebutra/tokens": patch
"@nebutra/theme": patch
"@nebutra/brand": patch
"@nebutra/ui": patch
---

The Chinese fallback tail of `--font-sans` and `--font-cn` now names one system
face per desktop OS: PingFang SC (macOS), Hiragino Sans GB (older macOS),
Microsoft YaHei (Windows) and Noto Sans CJK SC (Linux), after the self-hosted
MiSans. Brand Packages append the same tail, and the skins and scoped skins are
regenerated from it. `--font-cjk` in `@nebutra/ui`'s typography sheet now reads
`var(--font-cn)` instead of restating the stack.
