import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { generateUnitsSchema } from "@/lib/validations/schemas";
import { formatUnitNumber } from "@/lib/utils/format";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const auth = await requireApiAuth(["BUILDER"]);
    if ("error" in auth) return auth.error;

    const { id: towerId } = await context.params;
    const body = await request.json();
    const parsed = generateUnitsSchema.parse(body);

    const summary = await prisma.$transaction(async (tx) => {
      const tower = await tx.tower.findUnique({
        where: { id: towerId },
        include: {
          units: {
            select: { unitNumber: true },
          },
        },
      });

      if (!tower) {
        return null;
      }

      const existingNumbers = new Set(tower.units.map((u) => u.unitNumber));
      const newUnits: Array<{
        towerId: string;
        unitNumber: string;
        floorNumber: number;
        unitSequence: number;
        configuration: string;
        carpetArea: number;
        price: number;
        facing: string | null;
        status: "AVAILABLE";
      }> = [];

      let skippedCount = 0;

      for (let floor = 1; floor <= parsed.numberOfFloors; floor++) {
        for (let seq = 1; seq <= parsed.unitsPerFloor; seq++) {
          const unitNumber = formatUnitNumber(tower.name, floor, seq);
          if (existingNumbers.has(unitNumber)) {
            skippedCount += 1;
            continue;
          }
          existingNumbers.add(unitNumber);
          newUnits.push({
            towerId: tower.id,
            unitNumber,
            floorNumber: floor,
            unitSequence: seq,
            configuration: parsed.defaultConfiguration,
            carpetArea: parsed.defaultCarpetArea,
            price: parsed.defaultPrice,
            facing: parsed.defaultFacing || "East",
            status: "AVAILABLE",
          });
        }
      }

      if (newUnits.length > 0) {
        await tx.unit.createMany({
          data: newUnits,
          skipDuplicates: true,
        });
      }

      await tx.tower.update({
        where: { id: tower.id },
        data: {
          numberOfFloors: Math.max(tower.numberOfFloors, parsed.numberOfFloors),
          unitsPerFloor: Math.max(tower.unitsPerFloor, parsed.unitsPerFloor),
        },
      });

      const totalUnits = await tx.unit.count({ where: { towerId: tower.id } });

      return {
        towerId: tower.id,
        towerName: tower.name,
        totalFloors: parsed.numberOfFloors,
        unitsPerFloor: parsed.unitsPerFloor,
        createdCount: newUnits.length,
        skippedCount,
        totalUnits,
      };
    });

    if (!summary) {
      return NextResponse.json({ error: "Tower not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: `Generated ${summary.createdCount} unit(s) for ${summary.towerName}.`,
        summary,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to generate units");
  }
}
