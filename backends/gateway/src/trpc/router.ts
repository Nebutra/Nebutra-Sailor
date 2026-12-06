import { z } from "zod";
import { getPublicBillingPlans } from "../lib/billing-plans.js";
import { getUsageSnapshot } from "../middlewares/usageMetering.js";
import { protectedProcedure, publicProcedure, router } from "./init.js";

const healthRouter = router({
  check: publicProcedure.query(() => ({
    status: "ok" as const,
    timestamp: new Date().toISOString(),
  })),
});

const billingRouter = router({
  getUsage: protectedProcedure
    .input(z.object({ orgId: z.string().min(1) }))
    .query(({ input }) => getUsageSnapshot(input.orgId)),

  getPlans: publicProcedure.query(() => getPublicBillingPlans()),
});

export const trpcRouter = router({
  health: healthRouter,
  billing: billingRouter,
});

export type TrpcRouter = typeof trpcRouter;
