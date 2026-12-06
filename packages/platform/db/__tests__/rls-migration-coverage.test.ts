/**
 * P1.4 — parametrised cross-tenant matrix, run against the policies that
 * actually ship: prisma/generated/rls.sql, which the rls generator writes from
 * schema.prisma on every `prisma generate` (ADR 2026-09-25 database
 * convergence).
 *
 * This test does not retype policy SQL: it reads the generated file off disk
 * and extracts each table's `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` +
 * `CREATE POLICY` statements verbatim (see extractTablePolicySql below), then
 * applies those statements (mapped only to the throwaway schema) to a table of the same name carrying
 * only the columns the policy predicate touches. A wrong `/// @rls` directive,
 * or a generator that drops a WITH CHECK, breaks this test; a hand-retyped copy
 * of the policy text would not.
 *
 * Same dual-backend contract as rls-dual-tenant-attack.test.ts: PGlite always
 * runs in CI; RLS_ATTACK_DATABASE_URL (or a localhost DATABASE_URL) replays
 * the identical assertions against real PostgreSQL — see the `postgres`
 * service on the `test` job in .github/workflows/ci.yml.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  availableBackends,
  becomeTenant,
  createPgliteClient,
  randomRoleName,
  type SqlClient,
} from "./support/rls-sql-client";

const here = dirname(fileURLToPath(import.meta.url));
const rlsSql = readFileSync(join(here, "..", "prisma", "generated", "rls.sql"), "utf8");

/** The `CREATE OR REPLACE FUNCTION public.current_tenant_id() ... $$;` block, verbatim. */
function extractTenantFunction(sql: string): string {
  const match = sql.match(/CREATE OR REPLACE FUNCTION public\.current_tenant_id\(\)[\s\S]*?\$\$;/);
  if (!match) {
    throw new Error("current_tenant_id() definition not found in prisma/generated/rls.sql");
  }
  return match[0];
}

const currentTenantFunctionSql = extractTenantFunction(rlsSql);

/**
 * `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` plus every `CREATE POLICY ...`
 * statement for that table, verbatim from the generated file, in source order.
 */
function extractTablePolicySql(table: string): string {
  const target = `"public"."${table}"`;
  const alter = `ALTER TABLE ${target} ENABLE ROW LEVEL SECURITY;`;
  if (!rlsSql.includes(alter)) {
    throw new Error(`ENABLE ROW LEVEL SECURITY not generated for "${table}"`);
  }
  const policies = [
    ...rlsSql.matchAll(new RegExp(`CREATE POLICY "[^"]+" ON "public"\\."${table}"[^;]*;`, "g")),
  ];
  if (policies.length === 0) {
    throw new Error(`No CREATE POLICY generated for "${table}"`);
  }
  return [alter, ...policies.map((m) => m[0])].join("\n");
}

type Shape = "standard" | "standardNullableTenant" | "id" | "org" | "allowAll";

interface TableCase {
  table: string;
  shape: Shape;
}

// These tables have a nullable tenant_id in schema.prisma (system/personal rows
// without a tenant are a real case) — throwawayTableDdl gives them a nullable
// column instead of the NOT NULL every other standard table gets, and the
// dedicated "NULL tenant_id" describe block below exercises that exact case:
// RLS predicates compare with `=`, so NULL never matches current_tenant_id()
// for ANY caller, including one presenting what would otherwise be that row's
// own tenant — a NULL-tenant row is bypass-only once RLS is enforced.
const NULLABLE_TENANT_TABLES = new Set([
  "access_invite_codes",
  "access_invite_redemptions",
  "audit_logs",
  "feedback_reports",
  "oauth_clients",
  "user_consents",
]);

// The uniform tenant-scoped tables in prisma/generated/rls.sql (tenant_id +
// tenants [id] + organization_invitations [organization_id]), plus
// auth_sessions (RLS enabled, allow-all — see its own describe block).
const STANDARD_TABLES = [
  "access_invite_codes",
  "access_invite_redemptions",
  "ai_request_logs",
  "audit_logs",
  "chat_sessions",
  "credit_balances",
  "customer_feature_overrides",
  "customer_plan_versions",
  "customer_usage_limits",
  "feedback_reports",
  "invoices",
  "notification_preferences",
  "notifications",
  "oauth_clients",
  "payment_methods",
  "payments",
  "stripe_customers",
  "subscriptions",
  "tenant_provider_keys",
  "threads",
  "uploads",
  "usage_ledger_entries",
  "user_consents",
  "webhook_delivery_attempts",
  "webhook_endpoints",
  "webhook_messages",
];

const TABLE_CASES: TableCase[] = [
  ...STANDARD_TABLES.map(
    (table): TableCase => ({
      table,
      shape: NULLABLE_TENANT_TABLES.has(table) ? "standardNullableTenant" : "standard",
    }),
  ),
  { table: "tenants", shape: "id" },
  { table: "organization_invitations", shape: "org" },
  { table: "auth_sessions", shape: "allowAll" },
];

function throwawayTableDdl(t: TableCase): string {
  switch (t.shape) {
    case "standard":
      return `CREATE TABLE "${t.table}" (id text PRIMARY KEY, tenant_id text NOT NULL, body text NOT NULL);`;
    case "standardNullableTenant":
      return `CREATE TABLE "${t.table}" (id text PRIMARY KEY, tenant_id text, body text NOT NULL);`;
    case "id":
      return `CREATE TABLE "${t.table}" (id text PRIMARY KEY, body text NOT NULL);`;
    case "org":
      return `CREATE TABLE "${t.table}" (id text PRIMARY KEY, organization_id text NOT NULL, body text NOT NULL);`;
    case "allowAll":
      return `CREATE TABLE "${t.table}" (id text PRIMARY KEY, active_organization_id text, body text NOT NULL);`;
  }
}

// Exercise the PostgreSQL harness's non-public search_path even without a
// local server. This catches generated SQL accidentally targeting public.
const coverageBackends = [
  ...availableBackends("rls_coverage"),
  {
    name: "pglite isolated schema",
    async open() {
      const db = await createPgliteClient();
      await db.exec(
        "CREATE SCHEMA coverage_isolated; GRANT USAGE ON SCHEMA coverage_isolated TO PUBLIC; SET search_path TO coverage_isolated, public;",
      );
      return db;
    },
  },
];

describe.each(coverageBackends)("RLS migration coverage ($name)", ({ open }) => {
  let db: SqlClient;
  let role: string;

  beforeAll(async () => {
    role = randomRoleName("app_coverage");
    db = await open();
    const [{ schema }] = await db.query<{ schema: string }>("SELECT current_schema() AS schema");
    const namespace = `"${schema.replaceAll('"', '""')}".`;
    // PostgreSQL opens in an isolated schema. Preserve every generated policy
    // predicate while moving tables AND the tenant function into that schema;
    // otherwise policies target public and functions leak across test suites.
    const inTestSchema = (sql: string) =>
      sql
        .replaceAll('"public".', namespace)
        .replaceAll("public.current_tenant_id", `${namespace}current_tenant_id`);
    await db.exec(`CREATE ROLE ${role} NOSUPERUSER NOBYPASSRLS LOGIN;`);
    await db.exec(inTestSchema(currentTenantFunctionSql));
    for (const t of TABLE_CASES) {
      await db.exec(throwawayTableDdl(t));
      await db.exec(inTestSchema(extractTablePolicySql(t.table)));
      await db.exec(`GRANT ALL ON TABLE "${t.table}" TO ${role};`);
    }
  });

  afterAll(async () => {
    if (db) db.role = role;
    await db?.close();
  });

  describe.each(
    TABLE_CASES.filter(
      (t) =>
        t.shape === "standard" ||
        t.shape === "standardNullableTenant" ||
        t.shape === "id" ||
        t.shape === "org",
    ),
  )("$table", ({ table, shape }) => {
    const tenantCol = shape === "id" ? "id" : shape === "org" ? "organization_id" : "tenant_id";
    const tenantA = `tenant_a_${table}`;
    const tenantB = `tenant_b_${table}`;
    // For shape "id" the row's own primary key IS the tenant value, so the
    // two ids must equal the two tenant values; every other shape gets
    // independent surrogate row ids.
    const idA = shape === "id" ? tenantA : `${table}_row_a`;
    const idB = shape === "id" ? tenantB : `${table}_row_b`;

    beforeAll(async () => {
      await db.exec("RESET ROLE");
      const cols = shape === "id" ? "id, body" : `id, ${tenantCol}, body`;
      const valsA = shape === "id" ? `'${idA}', 'secret-a'` : `'${idA}', '${tenantA}', 'secret-a'`;
      const valsB = shape === "id" ? `'${idB}', 'secret-b'` : `'${idB}', '${tenantB}', 'secret-b'`;
      await db.exec(`INSERT INTO "${table}" (${cols}) VALUES (${valsA}), (${valsB})`);
    });

    it("owner/superuser bypass sees every row", async () => {
      await db.exec("RESET ROLE");
      const rows = await db.query<{ count: string | number }>(
        `SELECT count(*)::int AS count FROM "${table}" WHERE id IN ('${idA}', '${idB}')`,
      );
      expect(Number(rows[0]?.count)).toBe(2);
    });

    it("read: tenant A sees only its own row", async () => {
      await becomeTenant(db, role, tenantA);
      const visible = await db.query<{ id: string }>(
        `SELECT id FROM "${table}" WHERE id IN ('${idA}', '${idB}') ORDER BY id`,
      );
      expect(visible).toEqual([{ id: idA }]);
    });

    it("insert: tenant A cannot write a row into tenant B", async () => {
      await becomeTenant(db, role, tenantA);
      const cols = shape === "id" ? "id, body" : `id, ${tenantCol}, body`;
      const stolenId = `${table}_stolen`;
      const vals =
        shape === "id" ? `'${stolenId}', 'stolen'` : `'${stolenId}', '${tenantB}', 'stolen'`;
      await expect(db.exec(`INSERT INTO "${table}" (${cols}) VALUES (${vals})`)).rejects.toThrow(
        /row-level security/i,
      );
    });

    it("update: tenant A cannot mutate tenant B's row", async () => {
      await becomeTenant(db, role, tenantA);
      await db.exec(`UPDATE "${table}" SET body = 'mutated' WHERE id = '${idB}'`);
      await db.exec("RESET ROLE");
      const row = await db.query<{ body: string }>(
        `SELECT body FROM "${table}" WHERE id = '${idB}'`,
      );
      expect(row[0]?.body).toBe("secret-b");
    });

    it("delete: tenant A cannot remove tenant B's row", async () => {
      await becomeTenant(db, role, tenantA);
      await db.exec(`DELETE FROM "${table}" WHERE id = '${idB}'`);
      await db.exec("RESET ROLE");
      const row = await db.query<{ id: string }>(`SELECT id FROM "${table}" WHERE id = '${idB}'`);
      expect(row).toHaveLength(1);
    });

    it("update: tenant A can mutate its own row, and a rollback discards it", async () => {
      await becomeTenant(db, role, tenantA);
      await db.exec("BEGIN");
      await db.exec(`UPDATE "${table}" SET body = 'in-flight' WHERE id = '${idA}'`);
      const midTransaction = await db.query<{ body: string }>(
        `SELECT body FROM "${table}" WHERE id = '${idA}'`,
      );
      expect(midTransaction[0]?.body).toBe("in-flight");
      await db.exec("ROLLBACK");

      const afterRollback = await db.query<{ body: string }>(
        `SELECT body FROM "${table}" WHERE id = '${idA}'`,
      );
      expect(afterRollback[0]?.body).toBe("secret-a");
    });

    it("empty tenant context sees nothing, not everything", async () => {
      await becomeTenant(db, role, "");
      const rows = await db.query<{ id: string }>(
        `SELECT id FROM "${table}" WHERE id IN ('${idA}', '${idB}')`,
      );
      expect(rows).toEqual([]);
    });
  });

  describe("auth_sessions (RLS enabled, allow-all — not tenant-filtered)", () => {
    const table = "auth_sessions";
    const rowA = "auth_sessions_row_a";
    const rowB = "auth_sessions_row_b";

    beforeAll(async () => {
      await db.exec("RESET ROLE");
      await db.exec(`
        INSERT INTO "${table}" (id, active_organization_id, body) VALUES
          ('${rowA}', 'org_a', 'session-a'),
          ('${rowB}', NULL, 'session-b')
      `);
    });

    it("any tenant context sees every session row, not just rows for its own org", async () => {
      await becomeTenant(db, role, "org_unrelated");
      const visible = await db.query<{ id: string }>(
        `SELECT id FROM "${table}" WHERE id IN ('${rowA}', '${rowB}') ORDER BY id`,
      );
      expect(visible).toEqual([{ id: rowA }, { id: rowB }]);
    });

    it("empty tenant context also sees every row — RLS is on, but nothing here narrows by tenant", async () => {
      await becomeTenant(db, role, "");
      const visible = await db.query<{ id: string }>(
        `SELECT id FROM "${table}" WHERE id IN ('${rowA}', '${rowB}') ORDER BY id`,
      );
      expect(visible).toEqual([{ id: rowA }, { id: rowB }]);
    });

    it("a non-owner tenant context can still update a session row — allow-all extends to writes by design", async () => {
      await becomeTenant(db, role, "org_unrelated");
      await db.exec(`UPDATE "${table}" SET body = 'switched-active-org' WHERE id = '${rowA}'`);
      await db.exec("RESET ROLE");
      const row = await db.query<{ body: string }>(
        `SELECT body FROM "${table}" WHERE id = '${rowA}'`,
      );
      expect(row[0]?.body).toBe("switched-active-org");
    });

    it("can insert a session row from any tenant context, including none", async () => {
      await becomeTenant(db, role, "");
      await db.exec(
        `INSERT INTO "${table}" (id, active_organization_id, body) VALUES ('auth_sessions_row_c', 'org_c', 'session-c')`,
      );
      await db.exec("RESET ROLE");
      const row = await db.query<{ id: string }>(
        `SELECT id FROM "${table}" WHERE id = 'auth_sessions_row_c'`,
      );
      expect(row).toHaveLength(1);
    });
  });

  describe.each([...NULLABLE_TENANT_TABLES])("%s: NULL tenant_id row", (table) => {
    const rowId = `${table}_null_tenant_row`;

    beforeAll(async () => {
      await db.exec("RESET ROLE");
      await db.exec(
        `INSERT INTO "${table}" (id, tenant_id, body) VALUES ('${rowId}', NULL, 'personal-row')`,
      );
    });

    it("owner/superuser bypass still sees it", async () => {
      await db.exec("RESET ROLE");
      const rows = await db.query<{ id: string }>(
        `SELECT id FROM "${table}" WHERE id = '${rowId}'`,
      );
      expect(rows).toHaveLength(1);
    });

    it("is invisible to every non-bypass caller regardless of tenant context — NULL never equals current_tenant_id()", async () => {
      await becomeTenant(db, role, `some_unrelated_tenant_${table}`);
      const visible = await db.query<{ id: string }>(
        `SELECT id FROM "${table}" WHERE id = '${rowId}'`,
      );
      expect(visible).toEqual([]);
    });

    it("is not writable by any non-bypass caller either", async () => {
      await becomeTenant(db, role, `some_unrelated_tenant_${table}`);
      await db.exec(`UPDATE "${table}" SET body = 'mutated' WHERE id = '${rowId}'`);
      await db.exec("RESET ROLE");
      const row = await db.query<{ body: string }>(
        `SELECT body FROM "${table}" WHERE id = '${rowId}'`,
      );
      expect(row[0]?.body).toBe("personal-row");
    });
  });
});
