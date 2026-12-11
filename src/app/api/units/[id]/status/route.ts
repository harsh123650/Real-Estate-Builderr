import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { DomainError, releaseExpiredHolds } from "@/lib/inventory/holds";
import { unitStatusSchema } from "@/lib/validations/schemas";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id: unitId } = await context.params;
    const body = await request.json();
    const parsed = unitStatusSchema.parse(body);

    const updatedUnit = await prisma.$transaction(async (tx) => {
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
        include: {
          buyer: { select: { name: true, email: true } },
        },
      });

      if (activeHold && parsed.status === "BOOKED" && !parsed.resolveActiveHold) {
        throw new DomainError(
          `Unit ${unit.unitNumber} has an active buyer hold (${activeHold.buyer.name}). Resolve the active hold before marking it as booked.`,
          409,
          "ACTIVE_HOLD_EXISTS"
        );
      }

      if (activeHold && parsed.status === "AVAILABLE" && !parsed.resolveActiveHold) {
        throw new DomainError(
          `Unit ${unit.unitNumber} has an active buyer hold (${activeHold.buyer.name}). Confirm hold release to make it available.`,
          409,
          "ACTIVE_HOLD_EXISTS"
        );
      }

      if (activeHold && parsed.resolveActiveHold && parsed.status !== "ON_HOLD") {
        await tx.unitHold.update({
          where: { id: activeHold.id },
          data: {
            status: "RELEASED",
            releasedAt: new Date(),
          },
        });
      }

      return tx.unit.update({
        where: { id: unitId },
        data: { status: parsed.status },
      });
    });

    return NextResponse.json({
      message: `Unit ${updatedUnit.unitNumber} status updated to ${updatedUnit.status}.`,
      unit: updatedUnit,
    });
  } catch (error) {
    return handleApiError(error, "Failed to update unit status");
  }
}
