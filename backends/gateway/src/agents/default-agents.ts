/**
 * Default agent configuration shipped with every tenant.
 *
 * Applications extend or replace this list with their own domain agents
 * and tools at runtime without baking vertical personas into the base gateway.
 */

import type { MemoryConfig } from "@nebutra/agents";

/**
 * Declarative agent configuration used by the API layer.
 */
export interface DefaultAgentConfig {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly model: string;
  readonly instructions: string;
  readonly tools?: readonly string[];
  readonly maxSteps: number;
  readonly memory: MemoryConfig;
}

export const DEFAULT_AGENTS: readonly DefaultAgentConfig[] = [
  {
    id: "assistant",
    name: "Assistant",
    description: "General-purpose AI assistant configured per workspace",
    model: "openai-flagship",
    instructions:
      "You are a helpful, concise AI assistant. Answer clearly, stay grounded in the provided context, and state explicitly when information is missing.",
    maxSteps: 10,
    memory: { shortTerm: { maxMessages: 50 }, longTerm: { enabled: true } },
  },
];
