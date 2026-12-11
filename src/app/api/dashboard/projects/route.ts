import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { getBuilderDashboardData } from "@/lib/inventory/queries";

export async function GET() {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const data = await getBuilderDashboardData();
    return NextResponse.json({ projects: data.projects });
  } catch (error) {
    return handleApiError(error, "Failed to load dashboard projects");
  }
}
