import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { releaseExpiredHolds } from "@/lib/inventory/holds";
import { calculatePricePerSqFt } from "@/lib/utils/format";
import { unitUpdateSchema } from "@/lib/validations/schemas";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    await releaseExpiredHolds();

    const { id } = await context.params;
    const unit = await prisma.unit.findUnique({
      where: { id },
      include: {
        tower: {
          include: {
            project: { select: { id: true, name: true, city: true, area: true } },
          },
        },
        holds: {
          where: { status: "ACTIVE" },
          take: 1,
          include: {
            buyer: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!unit) {
      return NextResponse.json({ error: "Unit not found" }, { status: 404 });
    }

    const active = unit.holds[0] ?? null;

    return NextResponse.json({
      unit: {
        id: unit.id,
        towerId: unit.towerId,
        towerName: unit.tower.name,
        project: unit.tower.project,
        unitNumber: unit.unitNumber,
        floorNumber: unit.floorNumber,
        unitSequence: unit.unitSequence,
        configuration: unit.configuration,
        carpetArea: unit.carpetArea,
        price: unit.price,
        pricePerSqFt: calculatePricePerSqFt(unit.price, unit.carpetArea),
        facing: unit.facing,
        status: unit.status,
        activeHold: active
          ? {
              id: active.id,
              heldAt: active.heldAt.toISOString(),
              expiresAt: active.expiresAt ? active.expiresAt.toISOString() : null,
              isHeldByMe: active.buyerId === auth.user.userId,
              ...(auth.user.role === "BUILDER"
                ? {
                    buyerName: active.buyer.name,
                    buyerEmail: active.buyer.email,
                  }
                : {}),
            }
          : null,
      },
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch unit details");
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = unitUpdateSchema.parse(body);

    const existing = await prisma.unit.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Unit not found" }, { status: 404 });
    }

    const updated = await prisma.unit.update({
      where: { id },
      data: {
        configuration: parsed.configuration,
        carpetArea: parsed.carpetArea,
        price: parsed.price,
        facing: parsed.facing || null,
      },
    });

    return NextResponse.json({
      unit: {
        ...updated,
        pricePerSqFt: calculatePricePerSqFt(updated.price, updated.carpetArea),
      },
    });
  } catch (error) {
    return handleApiError(error, "Failed to update unit");
  }
}
