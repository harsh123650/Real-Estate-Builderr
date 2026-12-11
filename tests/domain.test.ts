import test from "node:test";
import assert from "node:assert/strict";
import {
  calculatePricePerSqFt,
  extractTowerPrefix,
  formatINR,
  formatUnitNumber,
} from "../src/lib/utils/format";
import {
  generateUnitsSchema,
  projectCreateSchema,
  registerSchema,
  unitStatusSchema,
  unitUpdateSchema,
} from "../src/lib/validations/schemas";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "../src/lib/auth/session";

test("calculatePricePerSqFt computes exact rounded INR per sq ft", () => {
  assert.equal(calculatePricePerSqFt(7500000, 850), 8823.53);
  assert.equal(calculatePricePerSqFt(5000000, 0), 0);
  assert.equal(calculatePricePerSqFt(10000000, 1000), 10000);
});

test("formatINR formats Indian numbering cleanly", () => {
  assert.equal(formatINR(7500000), "₹75,00,000");
  assert.equal(formatINR(8823.53, 2), "₹8,823.53");
});

test("extractTowerPrefix and formatUnitNumber follow A-101 to A-1504 convention", () => {
  assert.equal(extractTowerPrefix("Tower A"), "A");
  assert.equal(extractTowerPrefix("A"), "A");
  assert.equal(extractTowerPrefix("Tower B"), "B");
  assert.equal(formatUnitNumber("Tower A", 1, 1), "A-101");
  assert.equal(formatUnitNumber("Tower A", 1, 4), "A-104");
  assert.equal(formatUnitNumber("Tower A", 2, 1), "A-201");
  assert.equal(formatUnitNumber("Tower A", 15, 4), "A-1504");
});

test("Zod schemas reject invalid inputs and accept valid payloads", () => {
  assert.equal(
    registerSchema.safeParse({
      name: "Aarav",
      email: "AARAV@EXAMPLE.COM",
      password: "Password@123",
    }).success,
    true
  );

  assert.equal(
    registerSchema.safeParse({
      name: "A",
      email: "invalid",
      password: "short",
    }).success,
    false
  );

  assert.equal(
    generateUnitsSchema.safeParse({ numberOfFloors: 0, unitsPerFloor: 4 }).success,
    false
  );
  assert.equal(
    generateUnitsSchema.safeParse({ numberOfFloors: 15, unitsPerFloor: 4 }).success,
    true
  );

  assert.equal(
    unitUpdateSchema.safeParse({
      configuration: "2 BHK",
      carpetArea: 850,
      price: 7500000,
      facing: "East",
    }).success,
    true
  );

  assert.equal(
    unitStatusSchema.safeParse({ status: "BOOKED", resolveActiveHold: false }).success,
    true
  );
  assert.equal(
    projectCreateSchema.safeParse({
      name: "Green Valley Residency",
      city: "Pune",
      area: "Baner",
      description: "Modern residential apartments with clubhouse.",
      possessionDate: "2027-12-31",
    }).success,
    true
  );
});

test("Password hashing and JWT session signing/verification work end-to-end", async () => {
  const hash = await hashPassword("Builder@123");
  assert.notEqual(hash, "Builder@123");
  assert.equal(await verifyPassword("Builder@123", hash), true);
  assert.equal(await verifyPassword("WrongPassword", hash), false);

  const token = await signSessionToken({
    userId: "user_123",
    email: "builder@greenvalley.in",
    name: "Vikram",
    role: "BUILDER",
  });
  const decoded = await verifySessionToken(token);
  assert.deepEqual(decoded, {
    userId: "user_123",
    email: "builder@greenvalley.in",
    name: "Vikram",
    role: "BUILDER",
  });

  assert.equal(await verifySessionToken("tampered.token.value"), null);
});
