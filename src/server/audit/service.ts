import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { devStore } from "@/server/dev-store";

type AuditInput = {
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  requestId?: string;
  diff?: unknown;
};

export async function recordAuditLog(input: AuditInput) {
  if (!isDatabaseConfigured) {
    devStore.auditLogs.unshift({
      id: randomUUID(),
      actorId: input.actorId,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      createdAt: new Date().toISOString(),
    });

    return;
  }

  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      requestId: input.requestId,
      diff: input.diff as never,
    },
  });
}
