import fs from "node:fs";
import path from "node:path";

/**
 * Next-steps cheat sheet for create-sailor.
 *
 * The in-app welcome page ships with the template itself
 * (`apps/web/src/app/welcome/page.tsx`, the page a fresh project's `/`
 * opens on): it reads the brand name and the capability readiness `pnpm dev`
 * hands it, so there is nothing to generate there. This writes the same
 * guidance as `.sailor/next-steps.md` for terminals, CI logs and editors.
 */

interface WelcomeOptions {
  projectName: string;
}

function renderWhatYouCanDoNext(): string {
  return `
## What you can do next

- See which capabilities are live and which keys they need: \`pnpm nebutra status\`
  (\`--json\` for agents; the first run builds the CLI once)
- Write your marketing site's words in \`apps/landing/messages/en.json\` -> \`site\`
  (plus \`zh-Hans.json\` / \`zh-Hant.json\` for Chinese); its structure and config
  — plan ids, prices, links — stay in \`apps/landing/src/content/site.ts\`
- Your account, workspace and sessions: \`/settings\` in the product app
- For China deployments, set \`NEBUTRA_LOCALE=cn\` and see \`packages/ops/china-compliance/README.md\`
`;
}

function renderNextStepsMd(projectName: string): string {
  return `# Next steps — ${projectName}

Your AI-native SaaS scaffold is ready, and it runs without any keys, Docker or
database setup:

\`\`\`bash
pnpm dev
\`\`\`

That builds what the apps need, starts the product app (http://localhost:3001,
with the API at /api) and the site (http://localhost:3000), and prints which
capabilities are live and which still run a local fallback.
Open http://localhost:3001/welcome — sign up there, or sign in with the demo
account the local database seeds: admin@example.com / preview-demo.

Then:

1. **Make it yours** — \`brand.config.ts\` already carries the project's name
   (the logo is a text wordmark until you add files under
   \`brand.config/assets/logo/\`). Edit the name, colours or links, then apply
   it everywhere:
   \`\`\`bash
   pnpm brand:apply
   \`\`\`

2. **Take a capability live** — copy its key from \`.env.example\` into
   \`.env.local\` (random secrets are already generated there) and restart \`pnpm dev\`.

3. **Use your own Postgres (optional)** — the preview keeps its data in a local PGlite
   database (\`DATABASE_URL="pglite:"\`, data under \`.nebutra/pglite/\`). Point
   \`DATABASE_URL\` in \`.env.local\` at your Postgres, then apply the schema:
   \`\`\`bash
   pnpm db:migrate
   pnpm db:seed
   \`\`\`

The welcome page lives at \`apps/web/src/app/welcome/page.tsx\`; once you have
your own home page, delete it, drop "Get started" from
\`apps/web/src/app/providers/nav-items.ts\` and point
\`apps/web/src/lib/authenticated-home-path.ts\` at your home.
${renderWhatYouCanDoNext()}

## Resources

- [Documentation](/docs)
- [GitHub](https://github.com/nebutra/nebutra-sailor)
- [Licensing](https://nebutra.com/licensing)
`;
}

export async function generateWelcomePage(targetDir: string, opts: WelcomeOptions): Promise<void> {
  try {
    const sailorDir = path.join(targetDir, ".sailor");
    fs.mkdirSync(sailorDir, { recursive: true });
    fs.writeFileSync(path.join(sailorDir, "next-steps.md"), renderNextStepsMd(opts.projectName));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[create-sailor] Failed to write .sailor/next-steps.md: ${message}`);
  }
}
