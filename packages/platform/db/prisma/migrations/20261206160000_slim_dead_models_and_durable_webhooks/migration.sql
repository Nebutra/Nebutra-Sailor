-- nebutra:destructive Remove 20 retired/unused vertical tables and enums (Cofounder, Atelier, Automations, Workflows, Rollouts, legacy Orders/Products, Tasks, Skills, Connectors, Redemptions, ContentTranslations/Embeddings, TenantTransferJournals) and add durable outbound webhook tables.

-- DropForeignKey
ALTER TABLE "tenant_transfer_journals" DROP CONSTRAINT "tenant_transfer_journals_from_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "tenant_transfer_journals" DROP CONSTRAINT "tenant_transfer_journals_to_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "content_translations" DROP CONSTRAINT "content_translations_content_id_fkey";

-- DropForeignKey
ALTER TABLE "content_embeddings" DROP CONSTRAINT "content_embeddings_content_id_fkey";

-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_user_id_fkey";

-- DropForeignKey
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_order_id_fkey";

-- DropForeignKey
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_product_id_fkey";

-- DropForeignKey
ALTER TABLE "automations" DROP CONSTRAINT "automations_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "automation_runs" DROP CONSTRAINT "automation_runs_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "automation_runs" DROP CONSTRAINT "automation_runs_automation_id_fkey";

-- DropForeignKey
ALTER TABLE "workflow_definitions" DROP CONSTRAINT "workflow_definitions_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "workflow_runs" DROP CONSTRAINT "workflow_runs_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "workflow_runs" DROP CONSTRAINT "workflow_runs_workflow_id_fkey";

-- DropForeignKey
ALTER TABLE "tasks" DROP CONSTRAINT "tasks_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "user_skills" DROP CONSTRAINT "user_skills_skill_id_fkey";

-- DropForeignKey
ALTER TABLE "user_skills" DROP CONSTRAINT "user_skills_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "connectors" DROP CONSTRAINT "connectors_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "cofounder_profiles" DROP CONSTRAINT "cofounder_profiles_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "cofounder_interests" DROP CONSTRAINT "cofounder_interests_from_profile_id_fkey";

-- DropForeignKey
ALTER TABLE "cofounder_interests" DROP CONSTRAINT "cofounder_interests_to_profile_id_fkey";

-- DropForeignKey
ALTER TABLE "code_redemptions" DROP CONSTRAINT "code_redemptions_code_id_fkey";

-- DropForeignKey
ALTER TABLE "code_redemptions" DROP CONSTRAINT "code_redemptions_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "atelier_canvas" DROP CONSTRAINT "atelier_canvas_tenant_id_fkey";

-- DropTable (children before parents so dependent RLS policies drop cleanly)
DROP TABLE "tenant_transfer_journals";

-- DropTable
DROP TABLE "content_translations";

-- DropTable
DROP TABLE "content_embeddings";

-- DropTable
DROP TABLE "order_items";

-- DropTable
DROP TABLE "orders";

-- DropTable
DROP TABLE "products";

-- DropTable
DROP TABLE "automation_runs";

-- DropTable
DROP TABLE "automations";

-- DropTable
DROP TABLE "workflow_runs";

-- DropTable
DROP TABLE "workflow_definitions";

-- DropTable
DROP TABLE "tasks";

-- DropTable
DROP TABLE "user_skills";

-- DropTable
DROP TABLE "skills";

-- DropTable
DROP TABLE "connectors";

-- DropTable
DROP TABLE "cofounder_interests";

-- DropTable
DROP TABLE "cofounder_profiles";

-- DropTable
DROP TABLE "code_redemptions";

-- DropTable
DROP TABLE "redemption_codes";

-- DropTable
DROP TABLE "atelier_canvas";

-- DropTable
DROP TABLE "agent_rollout_lines";

-- DropEnum
DROP TYPE "OrderStatus";

-- DropEnum
DROP TYPE "TaskStatus";

-- DropEnum
DROP TYPE "TaskPriority";

-- DropEnum
DROP TYPE "TenantTransferKind";

-- DropEnum
DROP TYPE "TenantTransferStatus";

-- DropEnum
DROP TYPE "AutomationStatus";

-- DropEnum
DROP TYPE "AutomationScheduleKind";

-- DropEnum
DROP TYPE "AutomationRunStatus";

-- DropEnum
DROP TYPE "ReasoningEffort";

-- DropEnum
DROP TYPE "WorkflowStatus";

-- DropEnum
DROP TYPE "WorkflowRunStatus";

-- DropEnum
DROP TYPE "CofounderInterestKind";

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

