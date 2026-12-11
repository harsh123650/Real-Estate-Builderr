import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";

interface CookieJar {
  cookie: string;
}

async function apiFetch(
  path: string,
  options: RequestInit = {},
  jar?: CookieJar
): Promise<{ status: number; data: Record<string, unknown>; setCookie?: string }> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (jar?.cookie) {
    headers.set("Cookie", jar.cookie);
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    redirect: "manual",
  });

  const setCookieHeader = res.headers.get("set-cookie");
  const cookiePair = setCookieHeader ? setCookieHeader.split(";")[0] : undefined;
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response
  }
  return { status: res.status, data, setCookie: cookiePair };
}

async function pageFetch(path: string, jar?: CookieJar) {
  const headers = new Headers();
  if (jar?.cookie) {
    headers.set("Cookie", jar.cookie);
  }
  return fetch(`${BASE_URL}${path}`, { headers, redirect: "manual" });
}

async function login(email: string, password: string): Promise<CookieJar> {
  const res = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Expected login 200 for ${email}, got ${res.status}`);
  assert.ok(res.setCookie, `Expected session cookie for ${email}`);
  return { cookie: res.setCookie };
}

async function run() {
  console.log(`Running E2E & Security Verification against ${BASE_URL}...`);

  // 0. Health check
  const health = await apiFetch("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.data.database, "connected");

  // 1. Invalid credentials
  const badLogin = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "builder@greenvalley.in", password: "WrongPassword" }),
  });
  assert.equal(badLogin.status, 401);

  // 2. Authenticate Builder and Buyers
  const builderJar = await login("builder@greenvalley.in", "Builder@123");
  const buyer1Jar = await login("aarav.buyer@example.com", "Buyer@123");
  const buyer2Jar = await login("priya.buyer@example.com", "Buyer@123");

  // 3. SSR Route Guards & Page Rendering
  for (const path of [
    "/builder/dashboard",
    "/builder/projects",
    "/builder/towers",
    "/builder/inventory",
  ]) {
    const res = await pageFetch(path, builderJar);
    assert.equal(res.status, 200, `Expected 200 for builder page ${path}`);
  }

  for (const path of ["/buyer/projects", "/buyer/my-holds", "/buyer/profile"]) {
    const res = await pageFetch(path, buyer1Jar);
    assert.equal(res.status, 200, `Expected 200 for buyer page ${path}`);
  }

  const buyerOnBuilderPage = await pageFetch("/builder/dashboard", buyer1Jar);
  assert.equal(buyerOnBuilderPage.status, 307);
  assert.ok(
    buyerOnBuilderPage.headers.get("location")?.includes("/buyer/projects"),
    "Buyer accessing /builder/dashboard must be redirected"
  );

  // 4. Scenario 6: Buyer accessing builder dashboard API -> 403
  const buyerDash = await apiFetch("/api/dashboard/summary", {}, buyer1Jar);
  assert.equal(buyerDash.status, 403);

  const builderDash = await apiFetch("/api/dashboard/summary", {}, builderJar);
  assert.equal(builderDash.status, 200);

  // 5. Builder creates project, tower, generates units, edits unit specs
  const createProj = await apiFetch(
    "/api/projects",
    {
      method: "POST",
      body: JSON.stringify({
        name: "E2E Verification Heights",
        city: "Bengaluru",
        area: "Whitefield",
        description: "Automated verification project for unit generation and holds.",
        possessionDate: "2028-03-31",
      }),
    },
    builderJar
  );
  assert.equal(createProj.status, 201);
  const projectId = (createProj.data.project as { id: string }).id;

  const createTower = await apiFetch(
    `/api/projects/${projectId}/towers`,
    {
      method: "POST",
      body: JSON.stringify({
        name: "Tower E",
        numberOfFloors: 5,
        unitsPerFloor: 4,
      }),
    },
    builderJar
  );
  assert.equal(createTower.status, 201);
  const towerId = (createTower.data.tower as { id: string }).id;

  const genUnits = await apiFetch(
    `/api/towers/${towerId}/generate-units`,
    {
      method: "POST",
      body: JSON.stringify({
        numberOfFloors: 5,
        unitsPerFloor: 4,
        defaultConfiguration: "2 BHK",
        defaultCarpetArea: 850,
        defaultPrice: 7500000,
        defaultFacing: "East",
      }),
    },
    builderJar
  );
  assert.equal(genUnits.status, 201);
  const summary = genUnits.data.summary as { createdCount: number; totalUnits: number };
  assert.equal(summary.createdCount, 20);
  assert.equal(summary.totalUnits, 20);

  const unitsRes = await apiFetch(`/api/towers/${towerId}/units`, {}, builderJar);
  assert.equal(unitsRes.status, 200);
  const units = unitsRes.data.units as Array<{ id: string; unitNumber: string }>;
  const unitE101 = units.find((u) => u.unitNumber === "E-101")!;
  const unitE102 = units.find((u) => u.unitNumber === "E-102")!;
  const unitE103 = units.find((u) => u.unitNumber === "E-103")!;
  const unitE104 = units.find((u) => u.unitNumber === "E-104")!;
  assert.ok(unitE101 && unitE102 && unitE103 && unitE104);

  const builderEditUnit = await apiFetch(
    `/api/units/${unitE101.id}`,
    {
      method: "PUT",
      body: JSON.stringify({
        configuration: "3 BHK",
        carpetArea: 1200,
        price: 10800000,
        facing: "North-East",
      }),
    },
    builderJar
  );
  assert.equal(builderEditUnit.status, 200);
  assert.equal((builderEditUnit.data.unit as { pricePerSqFt: number }).pricePerSqFt, 9000);

  // 6. Scenario 4 & 5: Buyer cannot edit price or mark unit as booked
  const buyerEdit = await apiFetch(
    `/api/units/${unitE101.id}`,
    {
      method: "PUT",
      body: JSON.stringify({
        configuration: "2 BHK",
        carpetArea: 850,
        price: 1000000,
        facing: "East",
      }),
    },
    buyer1Jar
  );
  assert.equal(buyerEdit.status, 403);

  const buyerBook = await apiFetch(
    `/api/units/${unitE101.id}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status: "BOOKED" }),
    },
    buyer1Jar
  );
  assert.equal(buyerBook.status, 403);

  // 7. Scenario 2: Priya already has 2 seeded active holds -> 3rd hold rejected (409)
  const priyaThird = await apiFetch(
    `/api/units/${unitE101.id}/hold`,
    { method: "POST" },
    buyer2Jar
  );
  assert.equal(priyaThird.status, 409);

  // 8. Scenario 1: Concurrent holds by two fresh buyers on E-101 -> exactly 1 succeeds
  const regA = await apiFetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "Concurrent Buyer A",
      email: `conc.a.${Date.now()}@example.com`,
      password: "Password@123",
    }),
  });
  assert.equal(regA.status, 201);
  const jarA: CookieJar = { cookie: regA.setCookie! };

  const regB = await apiFetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "Concurrent Buyer B",
      email: `conc.b.${Date.now()}@example.com`,
      password: "Password@123",
    }),
  });
  assert.equal(regB.status, 201);
  const jarB: CookieJar = { cookie: regB.setCookie! };

  const [holdA, holdB] = await Promise.all([
    apiFetch(`/api/units/${unitE101.id}/hold`, { method: "POST" }, jarA),
    apiFetch(`/api/units/${unitE101.id}/hold`, { method: "POST" }, jarB),
  ]);
  assert.deepEqual([holdA.status, holdB.status].sort(), [201, 409]);

  const winnerJar = holdA.status === 201 ? jarA : jarB;
  const loserJar = holdA.status === 201 ? jarB : jarA;

  // 9. Scenario 3: Loser cannot release winner's hold -> 403
  const stealRelease = await apiFetch(
    `/api/units/${unitE101.id}/hold`,
    { method: "DELETE" },
    loserJar
  );
  assert.equal(stealRelease.status, 403);

  // 10. Scenario 7: Builder cannot book E-101 without resolving active hold -> 409
  const directBook = await apiFetch(
    `/api/units/${unitE101.id}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status: "BOOKED", resolveActiveHold: false }),
    },
    builderJar
  );
  assert.equal(directBook.status, 409);

  // Winner releases own hold -> 200
  const winnerRelease = await apiFetch(
    `/api/units/${unitE101.id}/hold`,
    { method: "DELETE" },
    winnerJar
  );
  assert.equal(winnerRelease.status, 200);

  // 11. Scenario 8: Concurrent holds on 3 different units by same buyer -> max 2 succeed
  const [c1, c2, c3] = await Promise.all([
    apiFetch(`/api/units/${unitE102.id}/hold`, { method: "POST" }, jarA),
    apiFetch(`/api/units/${unitE103.id}/hold`, { method: "POST" }, jarA),
    apiFetch(`/api/units/${unitE104.id}/hold`, { method: "POST" }, jarA),
  ]);
  assert.equal([c1, c2, c3].filter((r) => r.status === 201).length, 2);

  // Release jarA holds & delete test project
  for (const unit of [unitE102, unitE103, unitE104]) {
    await apiFetch(`/api/units/${unit.id}/hold`, { method: "DELETE" }, jarA);
  }
  const delProj = await apiFetch(`/api/projects/${projectId}`, { method: "DELETE" }, builderJar);
  assert.equal(delProj.status, 200);

  // 12. Logout clears session
  const logoutRes = await apiFetch("/api/auth/logout", { method: "POST" }, builderJar);
  assert.equal(logoutRes.status, 200);

  console.log("All E2E, SSR, RBAC & 8 security/concurrency scenarios PASSED!");
}

run().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
