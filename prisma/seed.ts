import { PrismaClient, UnitStatus, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function extractTowerPrefix(towerName: string): string {
  const cleaned = towerName.trim();
  const match = cleaned.match(/^tower\s+([a-z0-9]+)$/i);
  if (match) return match[1].toUpperCase();
  return cleaned.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6) || "T";
}

function formatUnitNumber(towerName: string, floor: number, seq: number): string {
  return `${extractTowerPrefix(towerName)}-${floor}${String(seq).padStart(2, "0")}`;
}

async function main() {
  const onlyIfEmpty =
    process.argv.includes("--if-empty") || process.env.SEED_IF_EMPTY === "true";

  if (onlyIfEmpty) {
    const existingUsers = await prisma.user.count();
    if (existingUsers > 0) {
      console.log("Database already contains users; skipping --if-empty seed.");
      return;
    }
  }

  console.log("Seeding Real Estate Builder & Inventory database...");

  // Clean existing records in dependency order for idempotent seeding
  await prisma.unitHold.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.tower.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const builderHash = await bcrypt.hash("Builder@123", 10);
  const buyerHash = await bcrypt.hash("Buyer@123", 10);

  await prisma.user.create({
    data: {
      name: "Vikram Deshmukh (Builder Admin)",
      email: "builder@greenvalley.in",
      passwordHash: builderHash,
      role: UserRole.BUILDER,
    },
  });

  const buyer1 = await prisma.user.create({
    data: {
      name: "Aarav Kulkarni",
      email: "aarav.buyer@example.com",
      passwordHash: buyerHash,
      role: UserRole.BUYER,
    },
  });

  const buyer2 = await prisma.user.create({
    data: {
      name: "Priya Sharma",
      email: "priya.buyer@example.com",
      passwordHash: buyerHash,
      role: UserRole.BUYER,
    },
  });

  // Primary Showcase Project: Green Valley Residency
  const greenValley = await prisma.project.create({
    data: {
      name: "Green Valley Residency",
      city: "Pune",
      area: "Baner, Maharashtra",
      description:
        "Modern residential apartments featuring sunlit balconies, landscaped podium gardens, clubhouse amenities, EV charging bays, and 24/7 smart security.",
      possessionDate: new Date("2027-12-31T00:00:00.000Z"),
      coverImage:
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80",
    },
  });

  const towerA = await prisma.tower.create({
    data: {
      projectId: greenValley.id,
      name: "Tower A",
      numberOfFloors: 12,
      unitsPerFloor: 4,
    },
  });

  const towerB = await prisma.tower.create({
    data: {
      projectId: greenValley.id,
      name: "Tower B",
      numberOfFloors: 10,
      unitsPerFloor: 4,
    },
  });

  const facings = ["East", "North-East", "West", "North"];
  const configs = ["2 BHK", "2 BHK", "3 BHK", "1 BHK"];
  const areas = [850, 910, 1180, 620];
  const basePrices = [7500000, 8100000, 11200000, 5400000];

  const towerAUnitsData: Array<{
    towerId: string;
    unitNumber: string;
    floorNumber: number;
    unitSequence: number;
    configuration: string;
    carpetArea: number;
    price: number;
    facing: string;
    status: UnitStatus;
  }> = [];

  for (let floor = 1; floor <= 12; floor++) {
    for (let seq = 1; seq <= 4; seq++) {
      const idx = seq - 1;
      const floorPremium = (floor - 1) * 75000;
      const unitNumber = formatUnitNumber("Tower A", floor, seq);

      let status: UnitStatus = UnitStatus.AVAILABLE;
      if (
        (floor === 1 && seq === 3) ||
        (floor === 2 && seq === 1) ||
        (floor === 3 && seq === 4) ||
        (floor === 5 && seq === 2) ||
        (floor === 7 && seq === 3) ||
        (floor === 9 && seq === 1) ||
        (floor === 11 && seq === 4)
      ) {
        status = UnitStatus.BOOKED;
      } else if (
        (floor === 1 && seq === 2) || // Held by buyer1
        (floor === 4 && seq === 3) // Held by buyer2
      ) {
        status = UnitStatus.ON_HOLD;
      }

      towerAUnitsData.push({
        towerId: towerA.id,
        unitNumber,
        floorNumber: floor,
        unitSequence: seq,
        configuration: configs[idx],
        carpetArea: areas[idx],
        price: basePrices[idx] + floorPremium,
        facing: facings[idx],
        status,
      });
    }
  }

  await prisma.unit.createMany({ data: towerAUnitsData });

  const towerBUnitsData: Array<{
    towerId: string;
    unitNumber: string;
    floorNumber: number;
    unitSequence: number;
    configuration: string;
    carpetArea: number;
    price: number;
    facing: string;
    status: UnitStatus;
  }> = [];

  for (let floor = 1; floor <= 10; floor++) {
    for (let seq = 1; seq <= 4; seq++) {
      const idx = (seq + 1) % 4;
      const floorPremium = (floor - 1) * 65000;
      const unitNumber = formatUnitNumber("Tower B", floor, seq);

      let status: UnitStatus = UnitStatus.AVAILABLE;
      if (
        (floor === 1 && seq === 1) ||
        (floor === 2 && seq === 4) ||
        (floor === 4 && seq === 2) ||
        (floor === 6 && seq === 3) ||
        (floor === 8 && seq === 1)
      ) {
        status = UnitStatus.BOOKED;
      } else if (floor === 3 && seq === 2) {
        // Held by buyer2
        status = UnitStatus.ON_HOLD;
      }

      towerBUnitsData.push({
        towerId: towerB.id,
        unitNumber,
        floorNumber: floor,
        unitSequence: seq,
        configuration: configs[idx],
        carpetArea: areas[idx],
        price: basePrices[idx] + floorPremium,
        facing: facings[idx],
        status,
      });
    }
  }

  await prisma.unit.createMany({ data: towerBUnitsData });

  // Second Project for city filtering & price sorting
  const skylineCrest = await prisma.project.create({
    data: {
      name: "Skyline Crest Residences",
      city: "Mumbai",
      area: "Powai, Maharashtra",
      description:
        "Lake-facing luxury high-rise apartments with infinity deck, co-working lounge, and direct access to business districts.",
      possessionDate: new Date("2028-06-30T00:00:00.000Z"),
      coverImage:
        "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
    },
  });

  const towerC = await prisma.tower.create({
    data: {
      projectId: skylineCrest.id,
      name: "Tower C",
      numberOfFloors: 6,
      unitsPerFloor: 4,
    },
  });

  const towerCUnitsData = [];
  for (let floor = 1; floor <= 6; floor++) {
    for (let seq = 1; seq <= 4; seq++) {
      const config = seq <= 2 ? "2 BHK" : "3 BHK";
      const area = seq <= 2 ? 960 : 1340;
      const price = (seq <= 2 ? 14500000 : 21000000) + (floor - 1) * 150000;
      const status =
        floor === 1 && seq === 1
          ? UnitStatus.BOOKED
          : floor === 2 && seq === 3
            ? UnitStatus.BOOKED
            : UnitStatus.AVAILABLE;

      towerCUnitsData.push({
        towerId: towerC.id,
        unitNumber: formatUnitNumber("Tower C", floor, seq),
        floorNumber: floor,
        unitSequence: seq,
        configuration: config,
        carpetArea: area,
        price,
        facing: facings[(seq + floor) % 4],
        status,
      });
    }
  }
  await prisma.unit.createMany({ data: towerCUnitsData });

  // Create active UnitHold records matching the ON_HOLD units
  const unitA102 = await prisma.unit.findUniqueOrThrow({
    where: { towerId_unitNumber: { towerId: towerA.id, unitNumber: "A-102" } },
  });
  const unitA403 = await prisma.unit.findUniqueOrThrow({
    where: { towerId_unitNumber: { towerId: towerA.id, unitNumber: "A-403" } },
  });
  const unitB302 = await prisma.unit.findUniqueOrThrow({
    where: { towerId_unitNumber: { towerId: towerB.id, unitNumber: "B-302" } },
  });

  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

  await prisma.unitHold.createMany({
    data: [
      {
        unitId: unitA102.id,
        buyerId: buyer1.id,
        status: "ACTIVE",
        expiresAt,
      },
      {
        unitId: unitA403.id,
        buyerId: buyer2.id,
        status: "ACTIVE",
        expiresAt,
      },
      {
        unitId: unitB302.id,
        buyerId: buyer2.id,
        status: "ACTIVE",
        expiresAt,
      },
    ],
  });

  console.log("Seed completed successfully:");
  console.log("- Green Valley Residency: 88 units (Tower A: 48, Tower B: 40)");
  console.log("- Skyline Crest Residences: 24 units (Tower C: 24)");
  console.log("- Active holds: 1 for Aarav (A-102), 2 for Priya (A-403, B-302)");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
