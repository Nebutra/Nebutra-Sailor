/** Per-scope Agent host. The gateway validates cookies and workspace membership. */
/// <reference lib="webworker" />
import { startBrowserAgentHost } from "@363045841yyt/klinechart-agent-runtime/browser-host";
import {
  configureBrowserPersistenceScope,
  scopedPersistenceName,
} from "@363045841yyt/klinechart-core/persistence-scope";
import {
  MANAGED_AI_BASE_PATH,
  MANAGED_AI_CREDENTIAL,
  MANAGED_AI_MODEL,
  MANAGED_AI_NAME,
  MANAGED_AI_OUTPUT_TOKENS,
  managedAiFetch,
} from "./managed-ai";

declare const self: SharedWorkerGlobalScope;
const identity: unknown = JSON.parse(self.name);
if (
  !Array.isArray(identity) ||
  identity.length !== 2 ||
  typeof identity[0] !== "string" ||
  typeof identity[1] !== "string"
) {
  throw new Error("Invalid Agent host scope.");
}
const [scope, workspace]: [string, string] = [identity[0], identity[1]];
configureBrowserPersistenceScope(scope);
const channel = new BroadcastChannel(scope);
const send = globalThis.fetch.bind(globalThis);
const managed = managedAiFetch(send, workspace, {
  onInsufficientBalance: () => channel.postMessage("insufficient-balance"),
});
const baseUrl = self.location.origin + MANAGED_AI_BASE_PATH;

startBrowserAgentHost({
  settingsDatabaseName: scopedPersistenceName("agent-settings-v3"),
  sessionDatabaseName: scopedPersistenceName("agent-sessions-v3"),
  legacySessionDatabaseName: scopedPersistenceName("agent-sessions"),
  managedProvider: {
    id: "nebutra-managed",
    name: MANAGED_AI_NAME,
    apiKey: MANAGED_AI_CREDENTIAL,
    connection: { protocol: "openai-completions", baseUrl, headers: {} },
    model: {
      id: MANAGED_AI_MODEL,
      name: MANAGED_AI_NAME,
      maxOutputTokens: MANAGED_AI_OUTPUT_TOKENS,
      reasoningEfforts: [],
    },
  },
  fetch(input, init) {
    const url = new URL(input instanceof Request ? input.url : input, self.location.href);
    if (
      url.origin === self.location.origin &&
      (url.pathname === MANAGED_AI_BASE_PATH || url.pathname.startsWith(MANAGED_AI_BASE_PATH + "/"))
    ) {
      return managed(input, init);
    }
    return send(input, init);
  },
});
