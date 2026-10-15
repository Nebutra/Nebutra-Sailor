# Oddkin 奇偶 — `oddkin.nebutra.com`

一个人是奇，两个人是偶。Pair self-exploration on the Nebutra stack: answer alone,
get your 偶朵 card, invite TA, get a pair card.

PRD: `~/workspace/work/nebutra-explore-product-2026/个人探索平台_PRD.md` (§03, §13–§16).

## Milestone 0 (this app today)

Flow: `/` pick a relationship scene → `/test` 12 questions over the eight PRD §13
dimensions → `/me` personal card + invite → `/pair` TA's landing → `/report` pair report
(合拍 / 错频 with both people's answers as evidence, three talk prompts, one task,
limits). No sign-up, no server: answers ride in the link as one digit per question,
so the invite works across devices without storage.

## Wheels

`@nebutra/ui` primitives, `@nebutra/tokens` preset, `@nebutra/fonts` CJK. App-scoped
brand roles live in `src/styles/oddkin.css`.

## Next milestones

1. Gateway routes under `/api/v1/oddkin` + Prisma models: answers stored server-side,
   the link carries an opaque id instead of answers; consent to reveal, withdraw.
2. Auth center (auth.nebutra.com) for keeping a collection; first visit stays anonymous.
3. Fly app `nebutra-oddkin`, DNS `oddkin.nebutra.com`.

Character art: `public/oddo/` — the approved 偶朵 masters (cloud, butter).
