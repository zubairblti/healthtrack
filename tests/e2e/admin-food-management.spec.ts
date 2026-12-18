import { test, expect } from "./admin-fixture";
test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires E2E");
test("administrator can edit catalog metadata", async ({ adminPage, prisma }) => {
  const food = await prisma.foodItem.findFirstOrThrow({ where: { sourceName: "HealthTrack E2E", name: { startsWith: "E2E Food " } }, orderBy: { createdAt: "desc" } });
  const name = `${food.name} edited`;
  const sourceUrl = "https://example.invalid/synthetic-food";
  await adminPage.goto(`/admin?q=${encodeURIComponent(food.name)}`);
  await adminPage.getByLabel(`Edit ${food.name} name`, { exact: true }).fill(name);
  await adminPage.getByLabel(`Edit ${food.name} source URL`, { exact: true }).fill(sourceUrl);
  await adminPage.getByRole("button", { name: "Save metadata" }).click();
  await expect.poll(() => prisma.foodItem.findUnique({ where: { id: food.id }, select: { name: true, sourceUrl: true } })).toEqual({ name, sourceUrl });
  await adminPage.reload();
  await expect(adminPage.getByLabel(`Edit ${name} source URL`, { exact: true })).toHaveValue(sourceUrl);
});
