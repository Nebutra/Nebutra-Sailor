/**
 * Native command-exec tool that delegates to {@link ExternalSandbox}.
 */

import { z } from "zod";

import { type CapabilityPolicy, DEFAULT_CAPABILITY_POLICY } from "./policy";
import type { ExternalSandbox, SandboxExecResult } from "./sandbox";
import { RuntimeToolRegistry } from "./tools";

export const COMMAND_EXEC_TOOL_NAME = "command_exec" as const;

const commandExecInputSchema = z.object({
  command: z.string().min(1),
});

export type CommandExecToolInput = z.infer<typeof commandExecInputSchema>;

export type CommandExecToolOutput = {
  readonly exitCode: number;
  readonly aggregatedOutput: string;
  readonly executedOn: string;
  readonly decisionId?: string;
};

export type RegisterCommandExecToolOptions = {
  readonly sandbox: ExternalSandbox;
  readonly capabilityPolicy?: CapabilityPolicy;
};

/**
 * Register `command_exec` on a tool registry, delegating execution to {@link ExternalSandbox}.
 */
export function registerCommandExecTool(
  registry: RuntimeToolRegistry,
  options: RegisterCommandExecToolOptions,
): void {
  const { sandbox, capabilityPolicy = DEFAULT_CAPABILITY_POLICY } = options;

  registry.register(
    {
      name: COMMAND_EXEC_TOOL_NAME,
      description:
        "Run a shell command in the external sandbox. Never executes in the Sailor web process.",
      inputSchema: commandExecInputSchema,
    },
    async (input, ctx): Promise<CommandExecToolOutput> => {
      const result: SandboxExecResult = await sandbox.exec({
        tenantId: ctx.tenantId,
        threadId: ctx.threadId,
        command: input.command,
        capabilityPolicy,
      });

      return {
        exitCode: result.exitCode,
        aggregatedOutput: result.aggregatedOutput,
        executedOn: result.executedOn,
        ...(result.decisionId !== undefined ? { decisionId: result.decisionId } : {}),
      };
    },
  );
}

/**
 * Build a registry that includes `command_exec` delegated to the given sandbox.
 * Prefer this only when a real isolator is configured; with
 * {@link REFUSING_SANDBOX} the tool will throw NoExecutorConfiguredError on use.
 */
export function buildSandboxToolRegistry(
  sandbox: ExternalSandbox,
  options: Omit<RegisterCommandExecToolOptions, "sandbox"> = {},
): RuntimeToolRegistry {
  const registry = new RuntimeToolRegistry();
  registerCommandExecTool(registry, { sandbox, ...options });
  return registry;
}
