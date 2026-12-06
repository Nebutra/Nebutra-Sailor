export interface ToolDebugEntry {
  readonly at: string;
  readonly type: "tool_call" | "connect" | "inspect";
  readonly requestId?: string;
  readonly tenantId?: string;
  readonly serverId?: string;
  readonly toolName?: string;
  readonly ok: boolean;
  readonly durationMs?: number;
  readonly error?: string;
  readonly suggestion?: string;
}

const MAX_DEBUG_ENTRIES = 200;
const debugRingBuffer: ToolDebugEntry[] = [];

export function toolDebugPath(): string {
  return "memory://tool-protocol";
}

export async function appendToolDebug(
  entry: Omit<ToolDebugEntry, "at"> & { at?: string },
): Promise<void> {
  const full: ToolDebugEntry = {
    ...entry,
    at: entry.at ?? new Date().toISOString(),
  };
  debugRingBuffer.push(full);
  if (debugRingBuffer.length > MAX_DEBUG_ENTRIES) {
    debugRingBuffer.splice(0, debugRingBuffer.length - MAX_DEBUG_ENTRIES);
  }
}

export async function readToolDebug(limit = 10): Promise<ToolDebugEntry[]> {
  if (limit <= 0) return [];
  return debugRingBuffer.slice(-limit);
}
