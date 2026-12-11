import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { holdUnitForBuyer, releaseHoldForBuyer } from "@/lib/inventory/holds";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUYER"]);
    if ("error" in auth) return auth.error;

    const { id: unitId } = await context.params;
    const result = await holdUnitForBuyer(unitId, auth.user.userId);

    return NextResponse.json(
      {
        message: `Unit ${result.unit.unitNumber} has been successfully placed on hold.`,
        unit: result.unit,
        hold: result.hold,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to place hold on unit");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUYER"]);
    if ("error" in auth) return auth.error;

    const { id: unitId } = await context.params;
    const result = await releaseHoldForBuyer(unitId, auth.user.userId);

    return NextResponse.json({
      message: `Hold on unit ${result.unit.unitNumber} has been released.`,
      unit: result.unit,
      hold: result.hold,
    });
  } catch (error) {
    return handleApiError(error, "Failed to release hold");
  }
}
