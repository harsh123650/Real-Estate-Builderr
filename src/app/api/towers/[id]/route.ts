import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { towerUpdateSchema } from "@/lib/validations/schemas";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = towerUpdateSchema.parse(body);

    const existing = await prisma.tower.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Tower not found" }, { status: 404 });
    }

    const tower = await prisma.tower.update({
      where: { id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.numberOfFloors !== undefined
          ? { numberOfFloors: parsed.numberOfFloors }
          : {}),
        ...(parsed.unitsPerFloor !== undefined
          ? { unitsPerFloor: parsed.unitsPerFloor }
          : {}),
      },
    });

    return NextResponse.json({ tower });
  } catch (error) {
    return handleApiError(error, "Failed to update tower");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    const existing = await prisma.tower.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Tower not found" }, { status: 404 });
    }

    const protectedUnits = await prisma.unit.count({
      where: { towerId: id, status: { in: ["ON_HOLD", "BOOKED"] } },
    });
    if (protectedUnits > 0) {
      return NextResponse.json(
        { error: "Cannot delete tower with On Hold or Booked units." },
        { status: 409 }
      );
    }

    await prisma.tower.delete({ where: { id } });
    return NextResponse.json({ message: "Tower deleted successfully" });
  } catch (error) {
    return handleApiError(error, "Failed to delete tower");
  }
}
