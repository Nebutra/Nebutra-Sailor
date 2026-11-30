/** Connect the chart's document client to an account/workspace-specific SharedWorker. */
import {
  __setAgentTransportFactory,
  connectSharedWorkerTransport,
} from "@363045841yyt/klinechart/agent";
import workerUrl from "./workbench-agent.worker.ts?sharedworker&url";

export function configureWorkbenchAgent(scope: string, workspace: string) {
  __setAgentTransportFactory(
    () =>
      connectSharedWorkerTransport(
        new SharedWorker(workerUrl, { type: "module", name: JSON.stringify([scope, workspace]) }),
      ),
    { retainLegacySettings: true },
  );
}

export function watchManagedBalance(scope: string, onInsufficientBalance: () => void) {
  const channel = new BroadcastChannel(scope);
  channel.onmessage = (event) => {
    if (event.data === "insufficient-balance") onInsufficientBalance();
  };
  return () => channel.close();
}
