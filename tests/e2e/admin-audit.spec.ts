import { test, expect } from "./admin-fixture";
test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires E2E");
test("administrator mutations create audit records", async ({ adminPage, prisma, suffix }) => {
  const food = await prisma.foodItem.findFirstOrThrow({
    where: { sourceName: "HealthTrack E2E", name: { startsWith: "E2E Food " } },
    orderBy: { createdAt: "desc" },
  });
  await adminPage.goto(`/admin?q=${encodeURIComponent(food.name)}`);
  await adminPage.getByRole("button", { name: "Retire record" }).click();
  await expect.poll(() => prisma.auditLog.count({ where: {
    actor: { is: { email: `e2e-admin-${suffix}@example.invalid` } },
    action: "admin.food_retired",
    resourceId: food.id,
  } })).toBe(1);
});
