import "dotenv/config";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../src/generated/prisma/client";
import { databaseOptions } from "../../src/lib/database-options.mjs";
import { rebuildDailyNutritionSummary } from "../../src/lib/nutrition/consumption-summary";

const raw = process.env.E2E_DATABASE_URL;
if (!raw) throw new Error("E2E_DATABASE_URL is required for the summary integration test");
const url = new URL(raw);
if (url.hostname !== "127.0.0.1" || url.port !== "3306" || url.pathname !== "/healthtrack_e2e_db" || url.username !== "healthtrack_e2e") {
  throw new Error("The summary integration test may only use healthtrack_e2e_db");
}

const prisma = new PrismaClient({ adapter: new PrismaMariaDb({ ...databaseOptions(url), connectionLimit: 1 }) });
const email = `summary-${randomUUID()}@example.invalid`;

describe("daily nutrition summary transaction", () => {
  afterAll(async () => {
    await prisma.auditLog.deleteMany({ where: { actor: { email } } });
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("rebuilds normally and with a transaction client, rolls back, and keeps one summary and its audit event", async () => {
    const user = await prisma.user.create({ data: { email, name: "Synthetic summary account" }, select: { id: true } });
    const date = new Date("2026-12-18T00:00:00.000Z");
    const rollbackDate = new Date("2026-12-19T00:00:00.000Z");
    const auditId = `summary-audit-${randomUUID()}`;
    await prisma.auditLog.create({ data: { id: auditId, actorId: user.id, action: "account.registered", resourceType: "User" } });

    const first = await rebuildDailyNutritionSummary(user.id, date, prisma);
    await prisma.$transaction((tx) => rebuildDailyNutritionSummary(user.id, date, tx));
    expect(await prisma.dailyNutritionSummary.count({ where: { userId: user.id, date } })).toBe(1);
    expect(first.nutrientTotals).toEqual({});
    expect(first.missingNutrients).toEqual([]);

    await expect(prisma.$transaction(async (tx) => {
      await rebuildDailyNutritionSummary(user.id, rollbackDate, tx);
      throw new Error("rollback probe");
    })).rejects.toThrow("rollback probe");
    expect(await prisma.dailyNutritionSummary.count({ where: { userId: user.id, date: rollbackDate } })).toBe(0);
    expect(await prisma.auditLog.count({ where: { id: auditId, actorId: user.id } })).toBe(1);
  });
});
