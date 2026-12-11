import { prisma } from "@/lib/prisma";
import { releaseExpiredHolds } from "@/lib/inventory/holds";
import { calculatePricePerSqFt } from "@/lib/utils/format";
import type { SessionPayload } from "@/lib/auth/session";
import type {
  MyHoldItem,
  ProjectSummary,
  TowerSummary,
  UnitItem,
} from "@/types";

export interface ProjectFilterOptions {
  search?: string;
  city?: string;
  sort?: "price_asc" | "price_desc" | "newest";
}

export async function listProjectsWithStats(
  filters: ProjectFilterOptions = {}
): Promise<ProjectSummary[]> {
  await releaseExpiredHolds();

  const where: {
    name?: { contains: string; mode: "insensitive" };
    city?: { equals: string; mode: "insensitive" };
  } = {};

  if (filters.search?.trim()) {
    where.name = { contains: filters.search.trim(), mode: "insensitive" };
  }
  if (filters.city?.trim() && filters.city !== "ALL") {
    where.city = { equals: filters.city.trim(), mode: "insensitive" };
  }

  const projects = await prisma.project.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      towers: {
        include: {
          units: {
            select: {
              status: true,
              price: true,
            },
          },
        },
      },
    },
  });

  const summaries: ProjectSummary[] = projects.map((project) => {
    let totalUnits = 0;
    let availableUnits = 0;
    let onHoldUnits = 0;
    let bookedUnits = 0;
    let minAvailablePrice: number | null = null;

    for (const tower of project.towers) {
      for (const unit of tower.units) {
        totalUnits += 1;
        if (unit.status === "AVAILABLE") {
          availableUnits += 1;
          if (minAvailablePrice === null || unit.price < minAvailablePrice) {
            minAvailablePrice = unit.price;
          }
        } else if (unit.status === "ON_HOLD") {
          onHoldUnits += 1;
        } else if (unit.status === "BOOKED") {
          bookedUnits += 1;
        }
      }
    }

    return {
      id: project.id,
      name: project.name,
      city: project.city,
      area: project.area,
      description: project.description,
      possessionDate: project.possessionDate.toISOString(),
      coverImage: project.coverImage,
      towerCount: project.towers.length,
      totalUnits,
      availableUnits,
      onHoldUnits,
      bookedUnits,
      startingPrice: minAvailablePrice,
    };
  });

  if (filters.sort === "price_asc") {
    summaries.sort((a, b) => {
      if (a.startingPrice === null && b.startingPrice === null) return 0;
      if (a.startingPrice === null) return 1;
      if (b.startingPrice === null) return -1;
      return a.startingPrice - b.startingPrice;
    });
  } else if (filters.sort === "price_desc") {
    summaries.sort((a, b) => {
      if (a.startingPrice === null && b.startingPrice === null) return 0;
      if (a.startingPrice === null) return 1;
      if (b.startingPrice === null) return -1;
      return b.startingPrice - a.startingPrice;
    });
  }

  return summaries;
}

export async function listDistinctCities(): Promise<string[]> {
  const rows = await prisma.project.findMany({
    distinct: ["city"],
    select: { city: true },
    orderBy: { city: "asc" },
  });
  return rows.map((r) => r.city);
}

export async function getProjectDetailWithTowers(projectId: string) {
  await releaseExpiredHolds();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      towers: {
        orderBy: { name: "asc" },
        include: {
          units: {
            select: {
              status: true,
              price: true,
            },
          },
        },
      },
    },
  });

  if (!project) return null;

  let totalUnits = 0;
  let availableUnits = 0;
  let onHoldUnits = 0;
  let bookedUnits = 0;
  let startingPrice: number | null = null;

  const towers: TowerSummary[] = project.towers.map((tower) => {
    let tAvail = 0;
    let tHold = 0;
    let tBooked = 0;

    for (const unit of tower.units) {
      totalUnits += 1;
      if (unit.status === "AVAILABLE") {
        tAvail += 1;
        availableUnits += 1;
        if (startingPrice === null || unit.price < startingPrice) {
          startingPrice = unit.price;
        }
      } else if (unit.status === "ON_HOLD") {
        tHold += 1;
        onHoldUnits += 1;
      } else if (unit.status === "BOOKED") {
        tBooked += 1;
        bookedUnits += 1;
      }
    }

    return {
      id: tower.id,
      projectId: tower.projectId,
      name: tower.name,
      numberOfFloors: tower.numberOfFloors,
      unitsPerFloor: tower.unitsPerFloor,
      totalUnits: tower.units.length,
      availableUnits: tAvail,
      onHoldUnits: tHold,
      bookedUnits: tBooked,
    };
  });

  return {
    id: project.id,
    name: project.name,
    city: project.city,
    area: project.area,
    description: project.description,
    possessionDate: project.possessionDate.toISOString(),
    coverImage: project.coverImage,
    towerCount: towers.length,
    totalUnits,
    availableUnits,
    onHoldUnits,
    bookedUnits,
    startingPrice,
    towers,
  };
}

export async function getTowerWithUnits(towerId: string, viewer: SessionPayload) {
  await releaseExpiredHolds();

  const tower = await prisma.tower.findUnique({
    where: { id: towerId },
    include: {
      project: {
        select: { id: true, name: true, city: true, area: true },
      },
      units: {
        orderBy: [{ floorNumber: "desc" }, { unitSequence: "asc" }],
        include: {
          holds: {
            where: { status: "ACTIVE" },
            take: 1,
            include: {
              buyer: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      },
    },
  });

  if (!tower) return null;

  const units: UnitItem[] = tower.units.map((unit) => {
    const active = unit.holds[0] ?? null;
    return {
      id: unit.id,
      towerId: unit.towerId,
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
            isHeldByMe: active.buyerId === viewer.userId,
            ...(viewer.role === "BUILDER"
              ? {
                  buyerName: active.buyer.name,
                  buyerEmail: active.buyer.email,
                }
              : {}),
          }
        : null,
    };
  });

  return {
    tower: {
      id: tower.id,
      projectId: tower.projectId,
      name: tower.name,
      numberOfFloors: tower.numberOfFloors,
      unitsPerFloor: tower.unitsPerFloor,
      project: tower.project,
    },
    units,
  };
}

export async function getBuyerHolds(buyerId: string): Promise<MyHoldItem[]> {
  await releaseExpiredHolds();

  const holds = await prisma.unitHold.findMany({
    where: { buyerId },
    orderBy: [{ status: "asc" }, { heldAt: "desc" }],
    include: {
      unit: {
        include: {
          tower: {
            include: {
              project: {
                select: { id: true, name: true, city: true, area: true },
              },
            },
          },
        },
      },
    },
  });

  return holds.map((hold) => ({
    id: hold.id,
    unitId: hold.unit.id,
    unitNumber: hold.unit.unitNumber,
    floorNumber: hold.unit.floorNumber,
    configuration: hold.unit.configuration,
    carpetArea: hold.unit.carpetArea,
    price: hold.unit.price,
    pricePerSqFt: calculatePricePerSqFt(hold.unit.price, hold.unit.carpetArea),
    facing: hold.unit.facing,
    unitStatus: hold.unit.status,
    holdStatus: hold.status,
    heldAt: hold.heldAt.toISOString(),
    releasedAt: hold.releasedAt ? hold.releasedAt.toISOString() : null,
    expiresAt: hold.expiresAt ? hold.expiresAt.toISOString() : null,
    towerId: hold.unit.tower.id,
    towerName: hold.unit.tower.name,
    projectId: hold.unit.tower.project.id,
    projectName: hold.unit.tower.project.name,
    projectCity: hold.unit.tower.project.city,
    projectArea: hold.unit.tower.project.area,
  }));
}

export async function getBuilderDashboardData() {
  await releaseExpiredHolds();

  const [projects, activeHolds] = await Promise.all([
    prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        towers: {
          orderBy: { name: "asc" },
          include: {
            units: {
              select: { status: true, price: true },
            },
          },
        },
      },
    }),
    prisma.unitHold.findMany({
      where: { status: "ACTIVE" },
      orderBy: { heldAt: "desc" },
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        unit: {
          include: {
            tower: {
              include: {
                project: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  let totalTowers = 0;
  let totalUnits = 0;
  let availableUnits = 0;
  let onHoldUnits = 0;
  let bookedUnits = 0;
  let availableValue = 0;
  let bookedValue = 0;

  const projectBreakdown = projects.map((project) => {
    let pTotal = 0;
    let pAvailable = 0;
    let pOnHold = 0;
    let pBooked = 0;

    const towers = project.towers.map((tower) => {
      totalTowers += 1;
      let tAvailable = 0;
      let tOnHold = 0;
      let tBooked = 0;

      for (const unit of tower.units) {
        totalUnits += 1;
        pTotal += 1;
        if (unit.status === "AVAILABLE") {
          availableUnits += 1;
          pAvailable += 1;
          tAvailable += 1;
          availableValue += unit.price;
        } else if (unit.status === "ON_HOLD") {
          onHoldUnits += 1;
          pOnHold += 1;
          tOnHold += 1;
        } else {
          bookedUnits += 1;
          pBooked += 1;
          tBooked += 1;
          bookedValue += unit.price;
        }
      }

      return {
        id: tower.id,
        name: tower.name,
        numberOfFloors: tower.numberOfFloors,
        unitsPerFloor: tower.unitsPerFloor,
        totalUnits: tower.units.length,
        availableUnits: tAvailable,
        onHoldUnits: tOnHold,
        bookedUnits: tBooked,
      };
    });

    return {
      id: project.id,
      name: project.name,
      city: project.city,
      area: project.area,
      possessionDate: project.possessionDate.toISOString(),
      towerCount: towers.length,
      totalUnits: pTotal,
      availableUnits: pAvailable,
      onHoldUnits: pOnHold,
      bookedUnits: pBooked,
      towers,
    };
  });

  return {
    summary: {
      totalProjects: projects.length,
      totalTowers,
      totalUnits,
      availableUnits,
      onHoldUnits,
      bookedUnits,
      availableValue,
      bookedValue,
    },
    projects: projectBreakdown,
    activeHolds: activeHolds.map((hold) => ({
      id: hold.id,
      heldAt: hold.heldAt.toISOString(),
      expiresAt: hold.expiresAt ? hold.expiresAt.toISOString() : null,
      buyerName: hold.buyer.name,
      buyerEmail: hold.buyer.email,
      unitId: hold.unit.id,
      unitNumber: hold.unit.unitNumber,
      configuration: hold.unit.configuration,
      price: hold.unit.price,
      towerName: hold.unit.tower.name,
      projectId: hold.unit.tower.project.id,
      projectName: hold.unit.tower.project.name,
    })),
  };
}
