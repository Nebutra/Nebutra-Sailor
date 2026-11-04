import { brand } from "@nebutra/brand/metadata";
import { z } from "zod";
import { SITE_NAME, SITE_ORIGIN } from "@/lib/site";

/**
 * What the /mcp server calls itself and what it offers besides tools, as data.
 *
 * `server.ts` registers from these and /develop/mcp renders them, so the page
 * cannot name a resource or a prompt argument the server does not have. Kept
 * free of the SDK so the page can import it without the server runtime.
 */

export const SERVER_NAME = `${brand.name.toLowerCase()}-design`;
export const MCP_PATH = "/mcp";
export const MCP_URL = `${SITE_ORIGIN}${MCP_PATH}`;

/** A request body over this is answered 413 before it is parsed. The largest legitimate call is a review-usage prompt. */
export const MAX_BODY_BYTES = 64 * 1024;

export interface ResourceInfo {
  name: string;
  /** A URI, or an RFC 6570 template for the per-item resource. */
  uri: string;
  title: string;
  description: string;
  mimeType: string;
}

export const RESOURCES = {
  llms: {
    name: "llms.txt",
    uri: "design://llms.txt",
    title: `${SITE_NAME} llms.txt`,
    description: "The site index for language models, as served at /llms.txt.",
    mimeType: "text/plain",
  },
  component: {
    name: "component",
    uri: "design://components/{slug}",
    title: "Component page",
    description: "A component page as markdown: import, variants, API, examples, guidance.",
    mimeType: "text/markdown",
  },
} as const satisfies Record<string, ResourceInfo>;

export const componentUri = (slug: string) => `design://components/${slug}`;

export const BUILD_PAGE = {
  name: "build-page",
  title: `Build with ${SITE_NAME}`,
  description:
    "Start a page or feature from the component index and the patterns, with the rule to look each component up before using it.",
  args: { goal: z.string().min(1).max(2000).describe("What to build.") },
};

export const REVIEW_USAGE = {
  name: "review-usage",
  title: "Review component usage",
  description:
    "Review code against the do and don't, accessibility and keyboard notes of the components it imports.",
  args: { code: z.string().min(1).max(20_000).describe("The code to review.") },
};

export const PROMPTS = [BUILD_PAGE, REVIEW_USAGE] as const;
