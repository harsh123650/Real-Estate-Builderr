export type UserRole = "BUILDER" | "BUYER";
export type UnitStatus = "AVAILABLE" | "ON_HOLD" | "BOOKED";
export type HoldStatus = "ACTIVE" | "RELEASED";

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface ProjectSummary {
  id: string;
  name: string;
  city: string;
  area: string;
  description: string;
  possessionDate: string;
  coverImage: string | null;
  towerCount: number;
  totalUnits: number;
  availableUnits: number;
  onHoldUnits: number;
  bookedUnits: number;
  startingPrice: number | null;
}

export interface TowerSummary {
  id: string;
  projectId: string;
  name: string;
  numberOfFloors: number;
  unitsPerFloor: number;
  totalUnits: number;
  availableUnits: number;
  onHoldUnits: number;
  bookedUnits: number;
}

export interface UnitActiveHoldInfo {
  id: string;
  heldAt: string;
  expiresAt: string | null;
  isHeldByMe: boolean;
  buyerName?: string;
  buyerEmail?: string;
}

export interface UnitItem {
  id: string;
  towerId: string;
  unitNumber: string;
  floorNumber: number;
  unitSequence: number;
  configuration: string;
  carpetArea: number;
  price: number;
  pricePerSqFt: number;
  facing: string | null;
  status: UnitStatus;
  activeHold: UnitActiveHoldInfo | null;
}

export interface MyHoldItem {
  id: string;
  unitId: string;
  unitNumber: string;
  floorNumber: number;
  configuration: string;
  carpetArea: number;
  price: number;
  pricePerSqFt: number;
  facing: string | null;
  unitStatus: UnitStatus;
  holdStatus: HoldStatus;
  heldAt: string;
  releasedAt: string | null;
  expiresAt: string | null;
  towerId: string;
  towerName: string;
  projectId: string;
  projectName: string;
  projectCity: string;
  projectArea: string;
}
