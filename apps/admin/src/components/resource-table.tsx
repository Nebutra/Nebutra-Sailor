import type { AdminManifest, AdminResource, ResourceList } from "@nebutra/contracts/admin";
import { type ContractCaller, ContractError, listResource } from "@/lib/contract-client";
import { ResourceTableClient, ResourceTableSkeleton } from "./resource-table-client";

export { ResourceTableSkeleton };

/**
 * Generic renderer for one manifest resource. Columns come from the
 * manifest; server fetches the contract list and delegates interactive
 * filtering, sticky headers, tooltips, and 5-state rendering to the client view.
 */
type Row = Record<string, unknown>;

export async function ResourceTable({
  manifest,
  resource,
  caller,
  prefetched,
}: {
  manifest: AdminManifest;
  resource: AdminResource;
  caller: ContractCaller;
  /** A list the page already fetched (to decide whether to render at all). */
  prefetched?: ResourceList | undefined;
}) {
  const now = Date.now();
  let items: Row[] = [];
  let probedAt: string | undefined;
  let total = 0;
  let error: { code: string; message: string } | null = null;
  try {
    const list = prefetched ?? (await listResource(manifest, resource.list, caller));
    items = list.items;
    total = list.total;
    probedAt = list.probedAt;
  } catch (e) {
    error =
      e instanceof ContractError
        ? { code: e.code, message: e.message }
        : { code: "internal", message: e instanceof Error ? e.message : "failed" };
  }

  return (
    <ResourceTableClient
      resourceId={resource.id}
      resourceLabel={resource.label}
      resourceKey={resource.key}
      columns={resource.columns}
      items={items}
      total={total}
      probedAt={probedAt}
      error={error}
      now={now}
    />
  );
}
