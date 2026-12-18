import { randomUUID } from "node:crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { expect, test } from "@playwright/test";
import { hash } from "bcryptjs";
import { PrismaClient } from "../../src/generated/prisma/client";
import { databaseOptions } from "../../src/lib/database-options.mjs";

test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires an explicitly selected local test environment");

test("admin category and nutrient actions work sequentially", async ({ page }) => {
  test.setTimeout(60_000);
  const url = new URL(process.env.E2E_DATABASE_URL ?? "");
  if (url.hostname !== "127.0.0.1" || url.port !== "3306" || url.pathname !== "/healthtrack_e2e_db") throw new Error("E2E_DATABASE_URL must target the isolated E2E database");
  const prisma = new PrismaClient({ adapter: new PrismaMariaDb({ ...databaseOptions(url), connectionLimit: 2, connectTimeout: 5000 }) });
  const suffix = randomUUID();
  const email = `phase-c-seq-${suffix}@example.invalid`;
  const password = `PhaseC-${suffix}`;
  const slug = `seq-${suffix.slice(0, 12)}`;
  const code = `seq-${suffix.slice(0, 12)}`;
  try {
    await prisma.user.create({ data: { email, name: "Sequential Admin", role: "ADMIN", passwordHash: await hash(password, 12) } });
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/admin");
    const categoryForm = page.locator("form").filter({ has: page.locator('input[aria-label="Category slug"]') });
    await expect(categoryForm).toBeVisible();
    await categoryForm.locator('input[aria-label="Category slug"]').fill(slug);
    await categoryForm.locator('input[aria-label="Category name"]').fill("Sequential category");
    await categoryForm.getByRole("button", { name: "Create category" }).click();
    await expect.poll(() => prisma.foodCategory.count({ where: { slug } })).toBe(1);
    await page.reload();
    const nutrientForm = page.locator("form").filter({ has: page.locator('input[aria-label="Nutrient code"]') });
    await expect(nutrientForm).toBeVisible();
    await nutrientForm.locator('input[aria-label="Nutrient code"]').fill(code);
    await nutrientForm.locator('input[aria-label="Nutrient name"]').fill("Sequential nutrient");
    await nutrientForm.locator('input[aria-label="Nutrient unit"]').fill("mg");
    await nutrientForm.getByRole("button", { name: "Create nutrient" }).click();
    await expect.poll(() => prisma.nutrient.count({ where: { code } })).toBe(1);
  } finally {
    await prisma.$transaction([
      prisma.auditLog.deleteMany({ where: { actor: { email } } }),
      prisma.foodCategory.deleteMany({ where: { slug } }),
      prisma.nutrient.deleteMany({ where: { code } }),
      prisma.user.deleteMany({ where: { email } }),
    ]);
    await prisma.$disconnect();
  }
});
