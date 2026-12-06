import { z } from "zod";
import { getPublicBillingPlans } from "../lib/billing-plans.js";
import { getUsageSnapshot } from "../middlewares/usageMetering.js";
import { protectedProcedure, publicProcedure } from "./init.js";

// ── Health ────────────────────────────────────────────────────────────────────

const healthCheck = publicProcedure.handler(async () => ({
  status: "ok" as const,
  timestamp: new Date().toISOString(),
}));

// ── Billing ───────────────────────────────────────────────────────────────────

const billingGetUsage = protectedProcedure
  .input(z.object({ orgId: z.string().min(1) }))
  .handler(async ({ input }) => getUsageSnapshot(input.orgId));

const billingGetPlans = publicProcedure.handler(async () => getPublicBillingPlans());

// ── Router ────────────────────────────────────────────────────────────────────

export const orpcRouter = {
  health: {
    check: healthCheck,
  },
  billing: {
    getUsage: billingGetUsage,
    getPlans: billingGetPlans,
  },
};

export type OrpcRouter = typeof orpcRouter;
