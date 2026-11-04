---
"@nebutra/design-sync": minor
---

Add `@nebutra/design-sync/serialize/formats`: one token model read from a
design language's resolved CSS variables, written out as W3C DTCG JSON, Figma
Variables JSON (light and dark as modes, with scopes and code syntax), a
Tailwind v4 `@theme` block, or plain CSS custom properties. `serializeTokens`
picks the writer by format id, and `exportFileName` / `parseExportFileName`
name the files one way for every consumer. The design site builds its
`/tokens/export` files and the Studio export panel from this module.
