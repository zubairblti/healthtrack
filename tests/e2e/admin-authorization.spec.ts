import { test, expect } from "./admin-fixture";
test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires E2E");
test("regular users cannot access administration", async ({ userPage }) => { await userPage.goto("/admin"); await expect(userPage).toHaveURL(/dashboard|login/); });
