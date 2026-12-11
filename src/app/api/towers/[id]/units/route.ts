import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { getTowerWithUnits } from "@/lib/inventory/queries";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth();
    if ("error" in auth) return auth.error;

    const { id: towerId } = await context.params;
    const data = await getTowerWithUnits(towerId, auth.user);
    if (!data) {
      return NextResponse.json({ error: "Tower not found" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error, "Failed to load tower units");
  }
}
