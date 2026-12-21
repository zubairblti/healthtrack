/* eslint-disable react-hooks/rules-of-hooks -- Playwright fixture callbacks intentionally use the `use` API. */
import { randomUUID } from "node:crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { test as base, expect } from "@playwright/test";
import { hash } from "bcryptjs";
import { PrismaClient } from "../../src/generated/prisma/client";
import { databaseOptions } from "../../src/lib/database-options.mjs";

type Fixture = { adminPage: import("@playwright/test").Page; userPage: import("@playwright/test").Page; prisma: PrismaClient; suffix: string };
export const test = base.extend<Fixture>({
  suffix: async ({}, use) => use(randomUUID()),
  prisma: async ({}, use) => {
    const raw = process.env.E2E_DATABASE_URL;
    if (!raw) throw new Error("E2E_DATABASE_URL is required; refusing to use the application database");
    const url = new URL(raw);
    if (url.hostname !== "127.0.0.1" || url.port !== "3306" || url.pathname !== "/healthtrack_e2e_db") throw new Error("E2E_DATABASE_URL must target 127.0.0.1:3306/healthtrack_e2e_db");
    const prisma = new PrismaClient({ adapter: new PrismaMariaDb({ ...databaseOptions(url), connectionLimit: 2, connectTimeout: 5000 }) });
    const suffix = randomUUID().slice(0, 12);
    const category = await prisma.foodCategory.create({ data: { slug: `e2e-${suffix}`, name: "E2E Category" } });
    const nutrient = await prisma.nutrient.create({ data: { code: `e2e-${suffix}`, name: "E2E Energy", unit: "kcal" } });
    const food = await prisma.foodItem.create({
      data: {
        name: `E2E Food ${suffix}`,
        sourceName: "HealthTrack E2E",
        sourceKey: suffix,
        categoryId: category.id,
        dietaryTags: [],
        allergenTags: [],
        nutrients: { create: { nutrientId: nutrient.id, per100g: 100, source: "synthetic E2E fixture" } },
        servings: { create: { label: "1 serving", unit: "serving", quantity: 1, grams: 100, source: "synthetic E2E fixture" } },
      },
    });
    try {
      await use(prisma);
    } finally {
      await prisma.foodItem.delete({ where: { id: food.id } });
      await prisma.nutrient.delete({ where: { id: nutrient.id } });
      await prisma.foodCategory.delete({ where: { id: category.id } });
    }
    await prisma.$disconnect();
  },
  adminPage: async ({ browser, prisma, suffix }, use) => {
    const email = `e2e-admin-${suffix}@example.invalid`;
    const password = `Admin-${suffix}`;
    await prisma.user.create({ data: { email, name: "E2E Administrator", role: "ADMIN", passwordHash: await hash(password, 12) } });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await use(page);
    await page.waitForLoadState("networkidle");
    await context.close();
    await prisma.auditLog.deleteMany({ where: { actor: { email } } });
    await prisma.user.deleteMany({ where: { email } });
  },
  userPage: async ({ browser, prisma, suffix }, use) => {
    const email = `e2e-user-${suffix}@example.invalid`;
    const password = `User-${suffix}`;
    await prisma.user.create({ data: { email, name: "E2E User", role: "USER", passwordHash: await hash(password, 12) } });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await use(page);
    await page.waitForLoadState("networkidle");
    await context.close();
    await prisma.user.deleteMany({ where: { email } });
  },
});
export { expect };
