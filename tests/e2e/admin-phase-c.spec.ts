import { randomUUID } from "node:crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { expect, test } from "@playwright/test";
import { hash } from "bcryptjs";
import { PrismaClient } from "../../src/generated/prisma/client";
import { databaseOptions } from "../../src/lib/database-options.mjs";
import mariadb from "mariadb";

test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires an explicitly selected local test environment");

test("administrator catalog and shared recipe acceptance", async ({ browser }) => {
  test.setTimeout(180_000);
  const url = new URL(process.env.E2E_DATABASE_URL ?? "");
  if (url.hostname !== "127.0.0.1" || url.port !== "3306" || url.pathname !== "/healthtrack_e2e_db") throw new Error("E2E_DATABASE_URL must target the isolated E2E database");
  const prisma = new PrismaClient({ adapter: new PrismaMariaDb({ ...databaseOptions(url), connectionLimit: 2, connectTimeout: 5000 }) });
  const sql = async (statement: string, values: unknown[] = []) => {
    const pool = mariadb.createPool({ ...databaseOptions(url), connectionLimit: 1, connectTimeout: 5000 });
    const connection = await pool.getConnection();
    try { return await connection.query(statement, values); } finally { connection.release(); await pool.end(); }
  };
  const suffix = randomUUID();
  const adminEmail = `phase-c-admin-${suffix}@example.invalid`;
  const userEmail = `phase-c-user-${suffix}@example.invalid`;
  const password = `PhaseC-${suffix}`;
  const seedCategory = await prisma.foodCategory.create({ data: { slug: `phase-c-seed-${suffix.slice(0, 8)}`, name: "Phase C Seed Category" } });
  const seedNutrient = await prisma.nutrient.create({ data: { code: `phase-c-seed-${suffix.slice(0, 8)}`, name: "Phase C Seed Nutrient", unit: "kcal" } });
  const food = await prisma.foodItem.create({ data: {
    name: `Phase C Seed Food ${suffix.slice(0, 8)}`, sourceName: "HealthTrack E2E", sourceKey: suffix,
    categoryId: seedCategory.id, dietaryTags: [], allergenTags: [],
    nutrients: { create: { nutrientId: seedNutrient.id, per100g: 100, source: "synthetic E2E fixture" } },
    servings: { create: { label: "1 serving", unit: "serving", quantity: 1, grams: 100, source: "synthetic E2E fixture" } },
  }, select: { id: true, name: true } });
  const categorySlug = `phase-c-${suffix.slice(0, 12)}`;
  const nutrientCode = `phase-${suffix.slice(0, 12)}`;
  let adminContext;
  let userContext;
  const catalogPage = `/admin?q=${encodeURIComponent(food.name)}`;
  try {
    await prisma.user.createMany({ data: [
      { email: adminEmail, name: "Phase C Admin", role: "ADMIN", passwordHash: await hash(password, 12) },
      { email: userEmail, name: "Phase C User", role: "USER", passwordHash: await hash(password, 12) },
    ] });
    adminContext = await browser.newContext();
    const admin = await adminContext.newPage();
    await admin.goto("/login");
    await admin.getByLabel("Email").fill(adminEmail);
    await admin.getByLabel("Password").fill(password);
    await admin.getByRole("button", { name: "Sign in" }).click();
    await expect(admin).toHaveURL(/\/dashboard$/);
    await admin.goto(catalogPage);
    await expect(admin.getByRole("heading", { name: "Administrator panel" })).toBeVisible();
    await expect(admin.getByText(/Catalog foods \(\d+\)/)).toBeVisible();

    const category = admin.getByRole("textbox", { name: "Category slug" });
    await category.fill(categorySlug);
    await admin.getByRole("textbox", { name: "Category name" }).fill("Phase C Test Category");
    await admin.getByRole("button", { name: "Create category" }).click();
    await expect.poll(async () => Number((await sql("SELECT COUNT(*) AS n FROM FoodCategory WHERE slug = ?", [categorySlug]))[0].n)).toBe(1);
    await admin.reload();

    await admin.locator('input[aria-label="Nutrient code"]').evaluate((element, value) => { const input = element as HTMLInputElement; input.value = value; input.dispatchEvent(new Event("input", { bubbles: true })); }, nutrientCode);
    await admin.locator('input[aria-label="Nutrient name"]').evaluate((element) => { const input = element as HTMLInputElement; input.value = "Phase C Test Nutrient"; input.dispatchEvent(new Event("input", { bubbles: true })); });
    await admin.locator('input[aria-label="Nutrient unit"]').evaluate((element) => { const input = element as HTMLInputElement; input.value = "mg"; input.dispatchEvent(new Event("input", { bubbles: true })); });
    await admin.getByRole("button", { name: "Create nutrient" }).click();
    await expect.poll(() => prisma.nutrient.count({ where: { code: nutrientCode } })).toBe(1);

    const alias = `phase-c-alias-${suffix.slice(0, 8)}`;
    await admin.getByLabel("Food alias").first().fill(alias);
    await admin.getByRole("button", { name: "Add alias" }).first().click();
    await expect(admin.getByRole("button", { name: "Add alias" }).first()).toBeEnabled();
    await expect.poll(async () => Number((await sql("SELECT COUNT(*) AS n FROM FoodAlias WHERE value = ?", [alias]))[0].n)).toBe(1);
    await admin.goto("/food-database");
    await admin.getByLabel("Search foods").fill(alias);
    await admin.getByRole("button", { name: "Search" }).click();
    await expect(admin.getByText(food.name, { exact: true }).first()).toBeVisible();
    await admin.goto(catalogPage);

    const firstFood = admin.locator("ul.divide-y > li").first();
    await firstFood.getByRole("button", { name: "Retire record" }).click();
    await expect.poll(async () => (await prisma.foodItem.findUniqueOrThrow({ where: { id: food.id } })).retiredAt).toEqual(expect.any(Date));
    await admin.goto(catalogPage);
    const retired = admin.locator("ul.divide-y > li").filter({ hasText: food.name }).first();
    await retired.getByRole("button", { name: "Restore record" }).click();
    await expect.poll(() => prisma.foodItem.findUnique({ where: { id: food.id }, select: { retiredAt: true } })).toEqual({ retiredAt: null });

    await admin.getByRole("heading", { name: "Shared recipes" }).scrollIntoViewIfNeeded();
    await admin.getByRole("textbox", { name: "New shared recipe name" }).fill(`Phase C Recipe ${suffix.slice(0, 8)}`);
    await admin.getByRole("button", { name: "Create recipe" }).click();
    const recipeName = `Phase C Recipe ${suffix.slice(0, 8)}`;
    const recipeRow = admin.getByRole("listitem").filter({ has: admin.getByText(recipeName, { exact: true }) });
    await expect(recipeRow).toBeVisible();
    const created = await prisma.recipe.findFirstOrThrow({ where: { name: recipeName } });
    await recipeRow.getByRole("button", { name: "Retire recipe" }).click();
    await expect.poll(async () => (await prisma.recipe.findUniqueOrThrow({ where: { id: created.id } })).retiredAt).toEqual(expect.any(Date));
    await admin.goto("/admin");
    await recipeRow.getByRole("button", { name: "Restore recipe" }).click();
    await expect.poll(() => prisma.recipe.findUnique({ where: { id: created.id }, select: { retiredAt: true } })).toEqual({ retiredAt: null });

    await admin.goto("/admin");
    await admin.getByLabel("Import verified foods").locator("input[type=file]").setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from('{"source":{},"foods":[]}') });
    await admin.getByLabel("Import verified foods").getByRole("checkbox", { name: "Validate only (dry run)" }).check();
    await admin.getByLabel("Import verified foods").getByRole("button", { name: "Validate or import" }).click();
    await expect(admin.getByRole("status")).toContainText(/validation failed|invalid/i);

    expect(await prisma.auditLog.count({ where: { actor: { email: adminEmail }, action: { startsWith: "admin." } } })).toBeGreaterThan(4);

    userContext = await browser.newContext();
    const user = await userContext.newPage();
    await user.goto("/login");
    await user.getByLabel("Email").fill(userEmail);
    await user.getByLabel("Password").fill(password);
    await user.getByRole("button", { name: "Sign in" }).click();
    await expect(user).toHaveURL(/\/dashboard$/);
    await user.goto("/admin");
    await expect(user).toHaveURL(/\/dashboard|\/login/);
  } finally {
    await adminContext?.close().catch(() => undefined);
    await userContext?.close().catch(() => undefined);
    await prisma.$transaction([
      prisma.auditLog.deleteMany({ where: { actor: { email: { in: [adminEmail, userEmail] } } } }),
      prisma.foodAlias.deleteMany({ where: { value: { startsWith: `phase-c-alias-${suffix.slice(0, 8)}` } } }),
      prisma.recipe.deleteMany({ where: { name: `Phase C Recipe ${suffix.slice(0, 8)}` } }),
      prisma.foodCategory.deleteMany({ where: { slug: categorySlug } }),
      prisma.nutrient.deleteMany({ where: { code: nutrientCode } }),
      prisma.user.deleteMany({ where: { email: { in: [adminEmail, userEmail] } } }),
      prisma.foodItem.deleteMany({ where: { id: food.id } }),
      prisma.nutrient.deleteMany({ where: { id: seedNutrient.id } }),
      prisma.foodCategory.deleteMany({ where: { id: seedCategory.id } }),
    ]);
    await prisma.$disconnect();
  }
});
