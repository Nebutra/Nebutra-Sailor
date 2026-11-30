/** Vue workbench story for the product chrome, separate from library demos. */

import { createAuthCenterBrowserClient } from "@nebutra/auth/browser";
import { createMarketConnections } from "./market-connections";
import { createWorkbenchMarketHost } from "./market-connectors";
import Workbench from "./workbench.vue";
export default { title: "Products/KCQ/Workbench", component: Workbench };
const marketHost = createWorkbenchMarketHost("https://kcq.nebutra.com");
export const Visitor = {
  args: {
    context: null,
    auth: createAuthCenterBrowserClient("https://auth.nebutra.com"),
    scope: "story/visitor",
    marketHost,
    marketConnections: createMarketConnections(
      null,
      "https://kcq.nebutra.com",
      marketHost.context.registry,
    ),
  },
};
