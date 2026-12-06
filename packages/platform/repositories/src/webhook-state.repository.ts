import {
  type OutboundWebhookAttempt,
  type OutboundWebhookEndpoint,
  type OutboundWebhookMessage,
  Prisma,
  type PrismaClient,
} from "@nebutra/db";

/**
 * Structural shapes matching `@nebutra/webhooks` `WebhookStateStore` without
 * introducing a cross-layer package dependency from `@nebutra/repositories` to
 * `@nebutra/webhooks`.
 */
export type WebhookDeliveryStatusRecord = "success" | "failed" | "pending" | "timeout";

export interface WebhookEndpointRecord {
  id: string;
  url: string;
  tenantId: string;
  secret: string;
  eventTypes: string[];
  active: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface WebhookMessageRecord {
  id: string;
  eventType: string;
  payload: Record<string, unknown>;
  timestamp: string;
  tenantId: string;
}

export interface WebhookDeliveryAttemptRecord {
  id: string;
  messageId: string;
  endpointId: string;
  status: WebhookDeliveryStatusRecord;
  statusCode: number | null;
  response: string | null;
  attemptNumber: number;
  nextRetryAt: string | null;
  attemptedAt: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
}

function normalizeStatus(status: string): WebhookDeliveryStatusRecord {
  if (status === "success" || status === "failed" || status === "pending" || status === "timeout") {
    return status;
  }
  return "failed";
}

function toEndpointRecord(row: OutboundWebhookEndpoint): WebhookEndpointRecord {
  const metadata = asRecord(row.metadata);
  return {
    id: row.id,
    url: row.url,
    tenantId: row.tenantId,
    secret: row.secret,
    eventTypes: [...row.eventTypes],
    active: row.active,
    createdAt: row.createdAt.toISOString(),
    ...(metadata !== undefined ? { metadata } : {}),
  };
}

function toMessageRecord(row: OutboundWebhookMessage): WebhookMessageRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    eventType: row.eventType,
    payload: asRecord(row.payload) ?? {},
    timestamp: row.timestamp.toISOString(),
  };
}

function toAttemptRecord(row: OutboundWebhookAttempt): WebhookDeliveryAttemptRecord {
  return {
    id: row.id,
    messageId: row.messageId,
    endpointId: row.endpointId,
    status: normalizeStatus(row.status),
    statusCode: row.statusCode,
    response: row.response,
    attemptNumber: row.attemptNumber,
    nextRetryAt: row.nextRetryAt ? row.nextRetryAt.toISOString() : null,
    attemptedAt: row.attemptedAt.toISOString(),
  };
}

/**
 * PostgreSQL-backed durable state store for outbound webhook endpoints,
 * messages, and delivery attempts. Structurally implements `WebhookStateStore`
 * from `@nebutra/webhooks`.
 */
export class PrismaWebhookStateStore {
  constructor(private readonly prisma: PrismaClient) {}

  async saveEndpoint(endpoint: WebhookEndpointRecord): Promise<void> {
    const metadata =
      endpoint.metadata !== undefined
        ? (endpoint.metadata as Prisma.InputJsonValue)
        : Prisma.DbNull;

    await this.prisma.outboundWebhookEndpoint.upsert({
      where: { id: endpoint.id },
      create: {
        id: endpoint.id,
        tenantId: endpoint.tenantId,
        url: endpoint.url,
        secret: endpoint.secret,
        eventTypes: [...endpoint.eventTypes],
        active: endpoint.active,
        metadata,
        createdAt: new Date(endpoint.createdAt),
      },
      update: {
        url: endpoint.url,
        secret: endpoint.secret,
        eventTypes: [...endpoint.eventTypes],
        active: endpoint.active,
        metadata,
      },
    });
  }

  async getEndpoint(endpointId: string): Promise<WebhookEndpointRecord | null> {
    const row = await this.prisma.outboundWebhookEndpoint.findUnique({
      where: { id: endpointId },
    });
    return row ? toEndpointRecord(row) : null;
  }

  async deleteEndpoint(endpointId: string): Promise<void> {
    await this.prisma.outboundWebhookEndpoint.deleteMany({
      where: { id: endpointId },
    });
  }

  async listEndpoints(tenantId: string): Promise<WebhookEndpointRecord[]> {
    const rows = await this.prisma.outboundWebhookEndpoint.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toEndpointRecord);
  }

  async saveMessage(message: WebhookMessageRecord): Promise<void> {
    await this.prisma.outboundWebhookMessage.upsert({
      where: { id: message.id },
      create: {
        id: message.id,
        tenantId: message.tenantId,
        eventType: message.eventType,
        payload: message.payload as Prisma.InputJsonValue,
        timestamp: new Date(message.timestamp),
      },
      update: {
        eventType: message.eventType,
        payload: message.payload as Prisma.InputJsonValue,
      },
    });
  }

  async getMessage(messageId: string): Promise<WebhookMessageRecord | null> {
    const row = await this.prisma.outboundWebhookMessage.findUnique({
      where: { id: messageId },
    });
    return row ? toMessageRecord(row) : null;
  }

  async recordAttempt(attempt: WebhookDeliveryAttemptRecord): Promise<void> {
    const message = await this.prisma.outboundWebhookMessage.findUnique({
      where: { id: attempt.messageId },
      select: { tenantId: true },
    });
    const endpoint = message
      ? null
      : await this.prisma.outboundWebhookEndpoint.findUnique({
          where: { id: attempt.endpointId },
          select: { tenantId: true },
        });
    const tenantId = message?.tenantId ?? endpoint?.tenantId;
    if (!tenantId) {
      throw new Error(
        `Cannot record webhook delivery attempt "${attempt.id}": message "${attempt.messageId}" and endpoint "${attempt.endpointId}" do not exist.`,
      );
    }

    await this.prisma.outboundWebhookAttempt.upsert({
      where: { id: attempt.id },
      create: {
        id: attempt.id,
        tenantId,
        messageId: attempt.messageId,
        endpointId: attempt.endpointId,
        status: attempt.status,
        statusCode: attempt.statusCode,
        response: attempt.response,
        attemptNumber: attempt.attemptNumber,
        nextRetryAt: attempt.nextRetryAt ? new Date(attempt.nextRetryAt) : null,
        attemptedAt: new Date(attempt.attemptedAt),
      },
      update: {
        status: attempt.status,
        statusCode: attempt.statusCode,
        response: attempt.response,
        attemptNumber: attempt.attemptNumber,
        nextRetryAt: attempt.nextRetryAt ? new Date(attempt.nextRetryAt) : null,
      },
    });
  }

  async listAttempts(messageId: string): Promise<WebhookDeliveryAttemptRecord[]> {
    const rows = await this.prisma.outboundWebhookAttempt.findMany({
      where: { messageId },
      orderBy: { attemptedAt: "asc" },
    });
    return rows.map(toAttemptRecord);
  }
}
