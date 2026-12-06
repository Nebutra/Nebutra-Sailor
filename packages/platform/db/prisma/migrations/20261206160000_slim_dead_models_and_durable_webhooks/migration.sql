-- nebutra:destructive Remove 20 retired/unused vertical tables and enums (Cofounder, Atelier, Automations, Workflows, Rollouts, legacy Orders/Products, Tasks, Skills, Connectors, Redemptions, ContentTranslations/Embeddings, TenantTransferJournals) and add durable outbound webhook tables.

-- DropForeignKey
ALTER TABLE IF EXISTS "tenant_transfer_journals" DROP CONSTRAINT IF EXISTS "tenant_transfer_journals_from_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "tenant_transfer_journals" DROP CONSTRAINT IF EXISTS "tenant_transfer_journals_to_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "content_translations" DROP CONSTRAINT IF EXISTS "content_translations_content_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "content_embeddings" DROP CONSTRAINT IF EXISTS "content_embeddings_content_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "products" DROP CONSTRAINT IF EXISTS "products_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "orders" DROP CONSTRAINT IF EXISTS "orders_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "orders" DROP CONSTRAINT IF EXISTS "orders_user_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "order_items" DROP CONSTRAINT IF EXISTS "order_items_order_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "order_items" DROP CONSTRAINT IF EXISTS "order_items_product_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "automations" DROP CONSTRAINT IF EXISTS "automations_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "automation_runs" DROP CONSTRAINT IF EXISTS "automation_runs_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "automation_runs" DROP CONSTRAINT IF EXISTS "automation_runs_automation_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "workflow_definitions" DROP CONSTRAINT IF EXISTS "workflow_definitions_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "workflow_runs" DROP CONSTRAINT IF EXISTS "workflow_runs_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "workflow_runs" DROP CONSTRAINT IF EXISTS "workflow_runs_workflow_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "tasks" DROP CONSTRAINT IF EXISTS "tasks_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "user_skills" DROP CONSTRAINT IF EXISTS "user_skills_skill_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "user_skills" DROP CONSTRAINT IF EXISTS "user_skills_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "connectors" DROP CONSTRAINT IF EXISTS "connectors_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "cofounder_profiles" DROP CONSTRAINT IF EXISTS "cofounder_profiles_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "cofounder_interests" DROP CONSTRAINT IF EXISTS "cofounder_interests_from_profile_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "cofounder_interests" DROP CONSTRAINT IF EXISTS "cofounder_interests_to_profile_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "code_redemptions" DROP CONSTRAINT IF EXISTS "code_redemptions_code_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "code_redemptions" DROP CONSTRAINT IF EXISTS "code_redemptions_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "atelier_canvas" DROP CONSTRAINT IF EXISTS "atelier_canvas_tenant_id_fkey";

-- DropTable (children before parents so dependent RLS policies drop cleanly)
DROP TABLE IF EXISTS "tenant_transfer_journals";

-- DropTable
DROP TABLE IF EXISTS "content_translations";

-- DropTable
DROP TABLE IF EXISTS "content_embeddings";

-- DropTable
DROP TABLE IF EXISTS "order_items";

-- DropTable
DROP TABLE IF EXISTS "orders";

-- DropTable
DROP TABLE IF EXISTS "products";

-- DropTable
DROP TABLE IF EXISTS "automation_runs";

-- DropTable
DROP TABLE IF EXISTS "automations";

-- DropTable
DROP TABLE IF EXISTS "workflow_runs";

-- DropTable
DROP TABLE IF EXISTS "workflow_definitions";

-- DropTable
DROP TABLE IF EXISTS "tasks";

-- DropTable
DROP TABLE IF EXISTS "user_skills";

-- DropTable
DROP TABLE IF EXISTS "skills";

-- DropTable
DROP TABLE IF EXISTS "connectors";

-- DropTable
DROP TABLE IF EXISTS "cofounder_interests";

-- DropTable
DROP TABLE IF EXISTS "cofounder_profiles";

-- DropTable
DROP TABLE IF EXISTS "code_redemptions";

-- DropTable
DROP TABLE IF EXISTS "redemption_codes";

-- DropTable
DROP TABLE IF EXISTS "atelier_canvas";

-- DropTable
DROP TABLE IF EXISTS "agent_rollout_lines";

-- DropEnum
DROP TYPE IF EXISTS "OrderStatus";

-- DropEnum
DROP TYPE IF EXISTS "TaskStatus";

-- DropEnum
DROP TYPE IF EXISTS "TaskPriority";

-- DropEnum
DROP TYPE IF EXISTS "TenantTransferKind";

-- DropEnum
DROP TYPE IF EXISTS "TenantTransferStatus";

-- DropEnum
DROP TYPE IF EXISTS "AutomationStatus";

-- DropEnum
DROP TYPE IF EXISTS "AutomationScheduleKind";

-- DropEnum
DROP TYPE IF EXISTS "AutomationRunStatus";

-- DropEnum
DROP TYPE IF EXISTS "ReasoningEffort";

-- DropEnum
DROP TYPE IF EXISTS "WorkflowStatus";

-- DropEnum
DROP TYPE IF EXISTS "WorkflowRunStatus";

-- DropEnum
DROP TYPE IF EXISTS "CofounderInterestKind";

-- CreateTable
CREATE TABLE "webhook_endpoints" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "event_types" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_endpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_messages" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_delivery_attempts" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "endpoint_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "status_code" INTEGER,
    "response" TEXT,
    "attempt_number" INTEGER NOT NULL,
    "next_retry_at" TIMESTAMP(3),
    "attempted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_delivery_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "webhook_endpoints_tenant_id_idx" ON "webhook_endpoints"("tenant_id");

-- CreateIndex
CREATE INDEX "webhook_endpoints_tenant_id_active_idx" ON "webhook_endpoints"("tenant_id", "active");

-- CreateIndex
CREATE INDEX "webhook_messages_tenant_id_timestamp_idx" ON "webhook_messages"("tenant_id", "timestamp");

-- CreateIndex
CREATE INDEX "webhook_delivery_attempts_tenant_id_message_id_idx" ON "webhook_delivery_attempts"("tenant_id", "message_id");

-- CreateIndex
CREATE INDEX "webhook_delivery_attempts_endpoint_id_attempted_at_idx" ON "webhook_delivery_attempts"("endpoint_id", "attempted_at");

-- AddForeignKey
ALTER TABLE "webhook_endpoints" ADD CONSTRAINT "webhook_endpoints_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_messages" ADD CONSTRAINT "webhook_messages_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_delivery_attempts" ADD CONSTRAINT "webhook_delivery_attempts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_delivery_attempts" ADD CONSTRAINT "webhook_delivery_attempts_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "webhook_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_delivery_attempts" ADD CONSTRAINT "webhook_delivery_attempts_endpoint_id_fkey" FOREIGN KEY ("endpoint_id") REFERENCES "webhook_endpoints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

