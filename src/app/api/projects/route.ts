import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { listProjectsWithStats } from "@/lib/inventory/queries";
import { projectCreateSchema } from "@/lib/validations/schemas";

export async function GET(request: Request) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const city = searchParams.get("city") ?? undefined;
    const sortParam = searchParams.get("sort");
    const sort =
      sortParam === "price_asc" || sortParam === "price_desc" || sortParam === "newest"
        ? sortParam
        : "newest";

    const projects = await listProjectsWithStats({ search, city, sort });
    return NextResponse.json({ projects });
  } catch (error) {
    return handleApiError(error, "Failed to load projects");
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = projectCreateSchema.parse(body);

    const project = await prisma.project.create({
      data: {
        name: parsed.name,
        city: parsed.city,
        area: parsed.area,
        description: parsed.description,
        possessionDate: new Date(parsed.possessionDate),
        coverImage: parsed.coverImage || null,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create project");
  }
}
