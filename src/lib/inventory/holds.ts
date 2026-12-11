import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class DomainError extends Error {
  statusCode: number;
  code?: string;

  constructor(message: string, statusCode = 400, code?: string) {
    super(message);
    this.name = "DomainError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getHoldExpiryDate(): Date | null {
  const raw = process.env.HOLD_EXPIRY_HOURS;
  if (!raw) return null;
  const hours = Number(raw);
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

/**
 * Releases any expired ACTIVE holds inside the provided transaction or standalone transaction.
 * Keeps Unit.status and UnitHold.status consistent in PostgreSQL.
 */
export async function releaseExpiredHolds(
  txOrClient: Prisma.TransactionClient | PrismaClient = prisma
): Promise<number> {
  const now = new Date();
  const expiredHolds = await txOrClient.unitHold.findMany({
    where: {
      status: "ACTIVE",
      expiresAt: { lte: now },
    },
    select: { id: true, unitId: true },
  });

  if (expiredHolds.length === 0) return 0;

  const holdIds = expiredHolds.map((h) => h.id);
  const unitIds = expiredHolds.map((h) => h.unitId);

  await txOrClient.unitHold.updateMany({
    where: { id: { in: holdIds }, status: "ACTIVE" },
    data: { status: "RELEASED", releasedAt: now },
  });

  await txOrClient.unit.updateMany({
    where: { id: { in: unitIds }, status: "ON_HOLD" },
    data: { status: "AVAILABLE" },
  });

  return expiredHolds.length;
}

/**
 * Atomically places a unit on hold for an authenticated buyer.
 * Uses PostgreSQL row-level locking (FOR UPDATE) on User and Unit rows
 * to prevent concurrent double-holds and enforce the max-2-active-holds rule.
 */
export async function holdUnitForBuyer(unitId: string, buyerId: string) {
  return prisma.$transaction(
    async (tx) => {
      await releaseExpiredHolds(tx);

      // Lock buyer row first to serialize concurrent hold attempts by the same buyer
      const lockedUsers = await tx.$queryRaw<Array<{ id: string; role: string }>>`
        SELECT id, role::text AS role FROM "User" WHERE id = ${buyerId} FOR UPDATE
      `;
      const buyer = lockedUsers[0];
      if (!buyer) {
        throw new DomainError("Buyer account not found.", 404);
      }
      if (buyer.role !== "BUYER") {
        throw new DomainError("Only buyers can place holds on units.", 403);
      }

      // Lock target unit row to serialize concurrent hold attempts by different buyers
      const lockedUnits = await tx.$queryRaw<
        Array<{ id: string; unitNumber: string; status: string }>
      >`
        SELECT id, "unitNumber", status::text AS status
        FROM "Unit"
        WHERE id = ${unitId}
        FOR UPDATE
      `;
      const unit = lockedUnits[0];
      if (!unit) {
        throw new DomainError("Unit not found.", 404);
      }

      // Check existing active hold on this unit
      const existingUnitHold = await tx.unitHold.findFirst({
        where: { unitId, status: "ACTIVE" },
        select: { id: true, buyerId: true },
      });

      if (existingUnitHold?.buyerId === buyerId) {
        throw new DomainError("You already have an active hold on this unit.", 409);
      }

      if (unit.status !== "AVAILABLE" || existingUnitHold) {
        throw new DomainError("This unit is no longer available.", 409);
      }

      // Enforce maximum 2 active holds per buyer
      const activeHoldsCount = await tx.unitHold.count({
        where: { buyerId, status: "ACTIVE" },
      });

      if (activeHoldsCount >= 2) {
        throw new DomainError("You can hold a maximum of 2 units at a time.", 409);
      }

      const expiresAt = getHoldExpiryDate();

      const updatedUnit = await tx.unit.update({
        where: { id: unitId },
        data: { status: "ON_HOLD" },
      });

      const hold = await tx.unitHold.create({
        data: {
          unitId,
          buyerId,
          status: "ACTIVE",
          expiresAt,
        },
      });

      return { unit: updatedUnit, hold };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 5000,
      timeout: 10000,
    }
  );
}

/**
 * Atomically releases a buyer's own active hold on a unit.
 */
export async function releaseHoldForBuyer(unitId: string, buyerId: string) {
  return prisma.$transaction(
    async (tx) => {
      await releaseExpiredHolds(tx);

      const lockedUnits = await tx.$queryRaw<
        Array<{ id: string; unitNumber: string; status: string }>
      >`
        SELECT id, "unitNumber", status::text AS status
        FROM "Unit"
        WHERE id = ${unitId}
        FOR UPDATE
      `;
      const unit = lockedUnits[0];
      if (!unit) {
        throw new DomainError("Unit not found.", 404);
      }

      const activeHold = await tx.unitHold.findFirst({
        where: { unitId, status: "ACTIVE" },
      });

      if (!activeHold) {
        throw new DomainError("No active hold found on this unit.", 404);
      }

      if (activeHold.buyerId !== buyerId) {
        throw new DomainError(
          "Forbidden: you cannot release another buyer's hold.",
          403
        );
      }

      const releasedHold = await tx.unitHold.update({
        where: { id: activeHold.id },
        data: {
          status: "RELEASED",
          releasedAt: new Date(),
        },
      });

      const updatedUnit = await tx.unit.update({
        where: { id: unitId },
        data: { status: "AVAILABLE" },
      });

      return { unit: updatedUnit, hold: releasedHold };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 5000,
      timeout: 10000,
    }
  );
}
