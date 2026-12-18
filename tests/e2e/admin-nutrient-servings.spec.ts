import { test, expect } from "./admin-fixture";
test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires E2E");
test("administrator sees nutrient and serving controls", async ({ adminPage }) => { await adminPage.goto("/admin"); await expect(adminPage.getByText(/nutrients \u00b7 1 servings/).first()).toBeVisible(); await expect(adminPage.getByText("Nutrient values and servings").first()).toBeVisible(); });
