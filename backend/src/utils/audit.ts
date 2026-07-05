import { prisma } from "../config/prisma";

export async function recordAudit(params: {
  actorId?: string | null;
  transferId?: string | null;
  action: string;
  details?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId || null,
      transferId: params.transferId || null,
      action: params.action,
      details: params.details ? JSON.stringify(params.details) : null,
    },
  });
}
