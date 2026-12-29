/** Keep shared and dedicated workers isolated by account and workspace. */
import {
  __setAgentTransportFactory,
  connectAgentWorkerTransport,
} from "@363045841yyt/klinechart/agent";
import workerUrl from "./workbench-agent.worker.ts?sharedworker&url";

export function configureWorkbenchAgent(scope: string, workspace: string) {
  const name = JSON.stringify([scope, workspace]);
  __setAgentTransportFactory(() =>
    connectAgentWorkerTransport(
      typeof SharedWorker === "function"
        ? new SharedWorker(workerUrl, { type: "module", name })
        : new Worker(workerUrl, { type: "module", name }),
    ),
  );
}
