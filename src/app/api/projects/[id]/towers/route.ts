import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { towerCreateSchema } from "@/lib/validations/schemas";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const { id: projectId } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const towers = await prisma.tower.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
      include: {
        units: { select: { status: true } },
      },
    });

    return NextResponse.json({
      towers: towers.map((t) => ({
        id: t.id,
        projectId: t.projectId,
        name: t.name,
        numberOfFloors: t.numberOfFloors,
        unitsPerFloor: t.unitsPerFloor,
        totalUnits: t.units.length,
        availableUnits: t.units.filter((u) => u.status === "AVAILABLE").length,
        onHoldUnits: t.units.filter((u) => u.status === "ON_HOLD").length,
        bookedUnits: t.units.filter((u) => u.status === "BOOKED").length,
      })),
    });
  } catch (error) {
    return handleApiError(error, "Failed to load towers");
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id: projectId } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = towerCreateSchema.parse(body);

    const tower = await prisma.tower.create({
      data: {
        projectId,
        name: parsed.name,
        numberOfFloors: parsed.numberOfFloors,
        unitsPerFloor: parsed.unitsPerFloor,
      },
    });

    return NextResponse.json({ tower }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create tower");
  }
}
