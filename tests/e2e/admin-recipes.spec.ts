import { test, expect } from "./admin-fixture";
test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires E2E");
test("administrator creates a shared recipe", async ({ adminPage, prisma, suffix }) => { const name=`E2E Recipe ${suffix.slice(0,8)}`; await adminPage.goto("/admin"); await adminPage.getByLabel("New shared recipe name").fill(name); await adminPage.getByRole("button",{name:"Create recipe"}).click(); await expect.poll(()=>prisma.recipe.count({where:{name}})).toBe(1); });
