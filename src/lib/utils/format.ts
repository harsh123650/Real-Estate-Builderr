/**
 * Formats a numeric INR amount using Indian numbering (lakhs/crores commas).
 */
export function formatINR(amount: number, decimals = 0): string {
  if (!Number.isFinite(amount)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/**
 * Computes price per square foot safely.
 */
export function calculatePricePerSqFt(price: number, carpetArea: number): number {
  if (!Number.isFinite(price) || !Number.isFinite(carpetArea) || carpetArea <= 0) {
    return 0;
  }
  return Math.round((price / carpetArea) * 100) / 100;
}

/**
 * Extracts a short uppercase prefix from a tower name.
 * Examples: "Tower A" -> "A", "A" -> "A", "Tower B1" -> "B1", "North Wing" -> "NORTH".
 */
export function extractTowerPrefix(towerName: string): string {
  const cleaned = towerName.trim();
  const towerMatch = cleaned.match(/^tower\s+([a-z0-9]+)$/i);
  if (towerMatch) {
    return towerMatch[1].toUpperCase();
  }
  const wingMatch = cleaned.match(/^([a-z0-9]+)\s+(?:tower|wing|block)$/i);
  if (wingMatch) {
    return wingMatch[1].toUpperCase();
  }
  const alphanumeric = cleaned.replace(/[^a-z0-9]/gi, "").toUpperCase();
  return alphanumeric.slice(0, 6) || "T";
}

/**
 * Formats deterministic unit number: <TowerPrefix>-<FloorNumber><2-digit Sequence>
 * Example: Tower A, Floor 1, Sequence 1 -> A-101; Floor 15, Sequence 4 -> A-1504.
 */
export function formatUnitNumber(
  towerName: string,
  floorNumber: number,
  unitSequence: number
): string {
  const prefix = extractTowerPrefix(towerName);
  const seqStr = String(unitSequence).padStart(2, "0");
  return `${prefix}-${floorNumber}${seqStr}`;
}

/**
 * Formats a date string or Date object cleanly for UI display.
 */
export function formatDate(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "TBD";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Formats a date for HTML <input type="date">.
 */
export function toDateInputValue(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}
