import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { getProjectDetailWithTowers } from "@/lib/inventory/queries";
import { projectUpdateSchema } from "@/lib/validations/schemas";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    const project = await getProjectDetailWithTowers(id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch (error) {
    return handleApiError(error, "Failed to fetch project");
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = projectUpdateSchema.parse(body);

    const existing = await prisma.project.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.city !== undefined ? { city: parsed.city } : {}),
        ...(parsed.area !== undefined ? { area: parsed.area } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.possessionDate !== undefined
          ? { possessionDate: new Date(parsed.possessionDate) }
          : {}),
        ...(parsed.coverImage !== undefined ? { coverImage: parsed.coverImage || null } : {}),
      },
    });

    return NextResponse.json({ project: updated });
  } catch (error) {
    return handleApiError(error, "Failed to update project");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;

    const existing = await prisma.project.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Safe delete guard: prevent deleting projects with active holds or booked units
    const protectedUnitsCount = await prisma.unit.count({
      where: {
        tower: { projectId: id },
        status: { in: ["ON_HOLD", "BOOKED"] },
      },
    });

    if (protectedUnitsCount > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete project because it has units that are currently On Hold or Booked. Resolve holds/bookings first.",
        },
        { status: 409 }
      );
    }

    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ message: "Project deleted successfully" });
  } catch (error) {
    return handleApiError(error, "Failed to delete project");
  }
}
