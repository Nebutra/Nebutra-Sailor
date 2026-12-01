import { type BillingTenantDb, type InputJsonValue, requireTenantDb } from "../db";
import { dollarsToCents } from "../money";
import type { CreditTransactionType, Plan } from "../types";
import { BillingError } from "../types";

// ============================================
// Types
// ============================================

/**
 * Which product a balance belongs to, e.g. "router", "kuanlan", "para".
 * Balances never cross products (ADR 2026-09-27 product wallets), so every
 * read and write names one.
 */
export type WalletProduct = string;

const PRODUCT_ID = /^[a-z][a-z0-9-]{1,31}$/;

export function assertWalletProduct(product: string): WalletProduct {
  if (!PRODUCT_ID.test(product)) {
    throw new BillingError(`Invalid wallet product: ${product}`, "INVALID_WALLET_PRODUCT", 400);
  }
  return product;
}

export interface CreditBalance {
  organizationId: string;
  product: WalletProduct;
  balance: number;
  currency: string;
}

export interface CreditTransaction {
  id: string;
  organizationId: string;
  product: WalletProduct;
  type: CreditTransactionType;
  amount: number;
  balanceAfter: number;
  description?: string;
  expiresAt?: Date;
  relatedId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface CreditAllowance {
  plan: Plan;
  includedMonthly: number;
  dailyRefresh: number;
  refreshTime: string;
}

/**
 * Where a grant came from, which decides when it expires (ADR 2026-09-27):
 * a membership's periodic credits die at the period's end, a purchased pack
 * lasts two years, a promotion whatever it was granted with.
 */
export type CreditLotSource = "SUBSCRIPTION" | "PURCHASE" | "PROMO";

export interface CreditLotInput {
  source: CreditLotSource;
  expiresAt: Date;
}

export interface AddCreditsInput {
  organizationId: string;
  product: WalletProduct;
  /**
   * An expiring grant. Omit for credits that never expire (a money balance,
   * a legacy grant): whatever the lots do not cover is spent last.
   */
  lot?: CreditLotInput;
  amount: number;
  type: CreditTransactionType;
  description?: string;
  expiresAt?: Date;
  relatedId?: string;
  metadata?: Record<string, unknown>;
}

export interface DeductCreditsInput {
  organizationId: string;
  product: WalletProduct;
  amount: number;
  description?: string;
  relatedId?: string;
  metadata?: Record<string, unknown>;
}

// Host-injected transaction client (same structural surface as BillingTenantDb).
type CreditLedgerClient = BillingTenantDb;

// ============================================
// Database & Cache Layer
// ============================================

const CACHE_TTL_MS = 60 * 1000;
interface CacheEntry {
  data: CreditBalance;
  expiresAt: number;
}
const balanceCache = new Map<string, CacheEntry>();

const DEFAULT_CREDIT_ALLOWANCES: Record<Plan, Omit<CreditAllowance, "plan">> = {
  FREE: {
    includedMonthly: 1500,
    dailyRefresh: 300,
    refreshTime: "08:00 UTC",
  },
  PRO: {
    includedMonthly: 10_000,
    dailyRefresh: 1000,
    refreshTime: "08:00 UTC",
  },
  ENTERPRISE: {
    includedMonthly: -1,
    dailyRefresh: -1,
    refreshTime: "08:00 UTC",
  },
};

const cacheKey = (organizationId: string, product: WalletProduct) => `${organizationId}:${product}`;

export function invalidateCreditCache(organizationId: string, product: WalletProduct) {
  balanceCache.delete(cacheKey(organizationId, product));
}

const balanceKey = (organizationId: string, product: WalletProduct) => ({
  tenantId_product: { tenantId: organizationId, product: assertWalletProduct(product) },
});

function toJsonInput(metadata: Record<string, unknown> | undefined): InputJsonValue {
  return (metadata ?? {}) as InputJsonValue;
}

/**
 * Get credit balance for an organization.
 *
 * Reads through a 60s per-process cache. **Never use this on an admit/guard
 * path.** `balanceCache` is a module-level Map, so a second instance can serve
 * a stale positive balance while the first has already spent it — that is an
 * overdraw. Guards must call {@link getCreditBalanceFresh}.
 */
export async function getCreditBalance(
  organizationId: string,
  product: WalletProduct,
): Promise<CreditBalance> {
  const now = Date.now();
  const key = cacheKey(organizationId, product);
  const cached = balanceCache.get(key);

  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const db = requireTenantDb(organizationId);
  let dbBalance = await db.creditBalance.findUnique({
    where: balanceKey(organizationId, product),
  });

  if (!dbBalance) {
    try {
      dbBalance = await db.creditBalance.create({
        data: {
          tenantId: organizationId,
          product,
          balance: 0,
          currency: "USD",
        },
      });
    } catch (error) {
      // Two first reads at once (the sidebar meter and the usage page on a
      // fresh workspace) both create the row; the loser reads the winner's.
      if ((error as { code?: string } | null)?.code !== "P2002") throw error;
      dbBalance = await db.creditBalance.findUnique({
        where: balanceKey(organizationId, product),
      });
      if (!dbBalance) throw error;
    }
  }

  const mapped: CreditBalance = {
    organizationId: dbBalance.tenantId,
    product,
    balance: Number(dbBalance.balance),
    currency: dbBalance.currency,
  };

  balanceCache.set(key, {
    data: mapped,
    expiresAt: now + CACHE_TTL_MS,
  });

  return mapped;
}

/**
 * Get credit balance straight from the database, bypassing `balanceCache`.
 *
 * This is the read a spend guard must use. It drops the cache entry first so a
 * concurrent reader on this instance cannot keep serving the stale value, then
 * repopulates it from the row it just read.
 */
export async function getCreditBalanceFresh(
  organizationId: string,
  product: WalletProduct,
): Promise<CreditBalance> {
  invalidateCreditCache(organizationId, product);
  return getCreditBalance(organizationId, product);
}

/**
 * Check a balance against the database, not the cache. Use this, not
 * {@link hasEnoughCredits}, before admitting a request that will spend money.
 */
export async function hasEnoughCreditsFresh(
  organizationId: string,
  product: WalletProduct,
  amount: number,
): Promise<boolean> {
  const balance = await getCreditBalanceFresh(organizationId, product);
  return balance.balance >= amount;
}

/**
 * Add credits to an organization's balance
 */
export async function addCredits(input: AddCreditsInput): Promise<CreditTransaction> {
  if (input.amount <= 0) {
    throw new BillingError("Credit amount must be positive", "INVALID_CREDIT_AMOUNT", 400);
  }

  const db = requireTenantDb(input.organizationId);
  const transactionData = await db.$transaction((tx: CreditLedgerClient) => grantInTx(tx, input));

  invalidateCreditCache(input.organizationId, input.product);

  return {
    id: transactionData.id,
    organizationId: input.organizationId,
    product: input.product,
    type: transactionData.type as CreditTransactionType,
    amount: Number(transactionData.amount),
    balanceAfter: Number(transactionData.balanceAfter),
    description: transactionData.description || undefined,
    expiresAt: transactionData.expiresAt || undefined,
    relatedId: transactionData.relatedId || undefined,
    metadata: (transactionData.metadata as Record<string, unknown>) || undefined,
    createdAt: transactionData.createdAt,
  };
}

/**
 * The body of {@link addCredits}, for a caller that must grant inside its own
 * transaction (a membership extends its period and grants its credits as one
 * change). Idempotent on `(type, relatedId)`. Does not touch the cache — the
 * caller invalidates after commit.
 */
export async function grantInTx(tx: CreditLedgerClient, input: AddCreditsInput) {
  if (input.amount <= 0) {
    throw new BillingError("Credit amount must be positive", "INVALID_CREDIT_AMOUNT", 400);
  }
  const balance = await tx.creditBalance.upsert({
    where: balanceKey(input.organizationId, input.product),
    create: {
      tenantId: input.organizationId,
      product: input.product,
      balance: 0,
      currency: "USD",
    },
    update: {},
  });

  if (input.relatedId) {
    const existing = await tx.creditTransaction.findFirst({
      where: {
        creditBalanceId: balance.id,
        relatedId: input.relatedId,
        type: input.type,
      },
    });

    if (existing) {
      return existing;
    }
  }

  const updatedBalance = await tx.creditBalance.update({
    where: balanceKey(input.organizationId, input.product),
    data: { balance: { increment: input.amount } },
  });

  if (input.lot) {
    await tx.creditLot.create({
      data: {
        creditBalanceId: updatedBalance.id,
        source: input.lot.source,
        amount: input.amount,
        remaining: input.amount,
        expiresAt: input.lot.expiresAt,
        relatedId: input.relatedId,
      },
    });
  }

  return tx.creditTransaction.create({
    data: {
      creditBalanceId: updatedBalance.id,
      type: input.type,
      amount: input.amount,
      balanceAfter: updatedBalance.balance,
      description: input.description,
      expiresAt: input.lot?.expiresAt ?? input.expiresAt,
      relatedId: input.relatedId,
      metadata: toJsonInput(input.metadata),
    },
  });
}

/**
 * Take a spend out of the expiring lots, soonest expiry first — the rule at
 * 剪映 and CapCut. Runs after the balance row was decremented in the same
 * transaction, so that row's lock serializes concurrent spends and two of
 * them cannot draw on one lot's remainder. Whatever the lots do not cover
 * comes from the part of the balance that never expires.
 */
async function consumeLots(tx: CreditLedgerClient, creditBalanceId: string, amount: number) {
  let left = amount;
  const lots = await tx.creditLot.findMany({
    where: { creditBalanceId, remaining: { gt: 0 }, expiresAt: { gt: new Date() } },
    orderBy: [{ expiresAt: "asc" }, { createdAt: "asc" }],
  });
  for (const lot of lots) {
    if (left <= 0) break;
    const take = Math.min(Number(lot.remaining), left);
    await tx.creditLot.update({
      where: { id: lot.id },
      data: { remaining: { decrement: take } },
    });
    left -= take;
  }
}

/**
 * Deduct credits from an organization's balance
 */
export async function deductCredits(input: DeductCreditsInput): Promise<CreditTransaction> {
  if (input.amount <= 0) {
    throw new BillingError("Credit amount must be positive", "INVALID_CREDIT_AMOUNT", 400);
  }

  const db = requireTenantDb(input.organizationId);
  const transactionData = await db.$transaction(async (tx: CreditLedgerClient) => {
    const balance = await tx.creditBalance.findUnique({
      where: balanceKey(input.organizationId, input.product),
    });

    if (!balance) {
      throw new BillingError("Insufficient credits", "INSUFFICIENT_CREDITS", 402);
    }

    if (input.relatedId) {
      const existing = await tx.creditTransaction.findFirst({
        where: {
          creditBalanceId: balance.id,
          relatedId: input.relatedId,
          type: "USAGE",
        },
      });

      if (existing) {
        return existing;
      }
    }

    const updateResult = await tx.creditBalance.updateMany({
      where: {
        tenantId: input.organizationId,
        product: input.product,
        balance: { gte: input.amount },
      },
      data: { balance: { decrement: input.amount } },
    });

    if (updateResult.count === 0) {
      throw new BillingError("Insufficient credits", "INSUFFICIENT_CREDITS", 402);
    }

    const freshBalance = await tx.creditBalance.findUnique({
      where: balanceKey(input.organizationId, input.product),
    });

    if (!freshBalance) {
      throw new BillingError("Credit balance not found", "CREDIT_BALANCE_NOT_FOUND", 404);
    }

    await consumeLots(tx, freshBalance.id, input.amount);

    return tx.creditTransaction.create({
      data: {
        creditBalanceId: freshBalance.id,
        type: "USAGE",
        amount: -input.amount,
        balanceAfter: freshBalance.balance,
        description: input.description,
        relatedId: input.relatedId,
        metadata: toJsonInput(input.metadata),
      },
    });
  });

  invalidateCreditCache(input.organizationId, input.product);

  return {
    id: transactionData.id,
    organizationId: input.organizationId,
    product: input.product,
    type: transactionData.type as CreditTransactionType,
    amount: Number(transactionData.amount),
    balanceAfter: Number(transactionData.balanceAfter),
    description: transactionData.description || undefined,
    relatedId: transactionData.relatedId || undefined,
    metadata: (transactionData.metadata as Record<string, unknown>) || undefined,
    createdAt: transactionData.createdAt,
  };
}

/**
 * Check if organization has enough credits
 */
export async function hasEnoughCredits(
  organizationId: string,
  product: WalletProduct,
  amount: number,
): Promise<boolean> {
  const balance = await getCreditBalance(organizationId, product);
  return balance.balance >= amount;
}

/**
 * Get credit transaction history
 */
export async function getCreditTransactions(
  organizationId: string,
  product: WalletProduct,
  options?: {
    limit?: number;
    offset?: number;
    type?: CreditTransactionType;
  },
): Promise<CreditTransaction[]> {
  const db = requireTenantDb(organizationId);
  const balance = await db.creditBalance.findUnique({
    where: balanceKey(organizationId, product),
    select: { id: true },
  });

  if (!balance) return [];

  const raw = await db.creditTransaction.findMany({
    where: {
      creditBalanceId: balance.id,
      ...(options?.type ? { type: options.type } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: options?.limit || 50,
    skip: options?.offset || 0,
  });

  return (raw as Array<Record<string, unknown>>).map((tx) => ({
    id: String(tx.id),
    organizationId,
    product,
    type: tx.type as CreditTransactionType,
    amount: Number(tx.amount),
    balanceAfter: Number(tx.balanceAfter),
    description: (tx.description as string | null | undefined) || undefined,
    expiresAt: (tx.expiresAt as Date | null | undefined) || undefined,
    relatedId: (tx.relatedId as string | null | undefined) || undefined,
    metadata: (tx.metadata as Record<string, unknown>) || undefined,
    createdAt: tx.createdAt as Date,
  }));
}

/**
 * Convert dollar amount to credits
 * 1 credit = $0.01 (100 credits = $1)
 */
export function dollarsToCredits(dollars: number): number {
  return dollarsToCents(dollars);
}

/**
 * Convert credits to dollars
 */
export function creditsToDollars(credits: number): number {
  return credits / 100;
}

/**
 * Return plan-scoped included credits for app display and allowance policies.
 *
 * `-1` means unlimited. These defaults are deliberately centralized in the
 * billing package so dashboard UI, API routes, and future scheduled refresh
 * jobs do not drift.
 */
export function getCreditAllowanceForPlan(plan: Plan | string | null | undefined): CreditAllowance {
  const normalized = plan === "PRO" || plan === "ENTERPRISE" ? plan : "FREE";
  return {
    plan: normalized,
    ...DEFAULT_CREDIT_ALLOWANCES[normalized],
  };
}

/**
 * Format credits for display as a localized currency string.
 *
 * Credits are converted to major units (1 credit = $0.01), then formatted via
 * Intl.NumberFormat. For USD amounts under 1000 the output matches the previous
 * `$X.XX` form exactly; amounts >= 1000 gain a locale thousands separator
 * (e.g. "$1,000.00"). Non-USD currencies render with the correct symbol/format.
 *
 * @param credits Integer credit balance (1 credit = $0.01)
 * @param currency ISO 4217 currency code (default "USD")
 * @param locale BCP 47 locale tag (default "en-US")
 */
export function formatCredits(credits: number, currency = "USD", locale = "en-US"): string {
  const amount = creditsToDollars(credits);
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}

/**
 * Refund credits to an organization
 */
export async function refundCredits(input: {
  organizationId: string;
  product: WalletProduct;
  amount: number;
  reason?: string;
  relatedId?: string;
}): Promise<CreditTransaction> {
  return await addCredits({
    organizationId: input.organizationId,
    product: input.product,
    amount: input.amount,
    type: "REFUND",
    description: input.reason || "Refund",
    relatedId: input.relatedId,
  });
}

/**
 * Add bonus credits
 */
export async function addBonusCredits(input: {
  organizationId: string;
  product: WalletProduct;
  amount: number;
  reason?: string;
  expiresAt?: Date;
}): Promise<CreditTransaction> {
  return await addCredits({
    organizationId: input.organizationId,
    product: input.product,
    amount: input.amount,
    type: "BONUS",
    description: input.reason || "Bonus credits",
    expiresAt: input.expiresAt,
  });
}
