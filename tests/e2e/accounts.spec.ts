import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { databaseOptions } from "../../src/lib/database-options.mjs";
import { expect, test } from "@playwright/test";
import { jsPDF } from "jspdf";
import { hash } from "bcryptjs";
import { PrismaClient } from "../../src/generated/prisma/client";
import { seedSyntheticCatalog } from "./catalog-fixture";

test.skip(process.env.HEALTHTRACK_E2E !== "1", "Requires an explicitly selected local test environment");

test("manages a synthetic account, profile and private report", async ({ page, request }) => {
  test.setTimeout(180_000);
  const providers = await page.request.get("/api/auth/providers");
  expect(providers.ok()).toBe(true);
  const health = await page.request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok" });
  expect(health.headers()["cache-control"]).toBe("no-store");
  const loginResponse = await page.request.get("/login");
  expect(loginResponse.headers()["x-content-type-options"]).toBe("nosniff");
  expect(loginResponse.headers()["x-frame-options"]).toBe("DENY");
  expect(loginResponse.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  const url = new URL(process.env.E2E_DATABASE_URL ?? "");
  if (url.hostname !== "127.0.0.1" || url.port !== "3306" || url.pathname !== "/healthtrack_e2e_db") {
    throw new Error("The account smoke test requires the isolated E2E database");
  }
  const prisma = new PrismaClient({
    adapter: new PrismaMariaDb(databaseOptions(url)),
  });
  const email = `smoke-${randomUUID()}@example.invalid`;
  const otherEmail = `smoke-${randomUUID()}@example.invalid`;
  const password = `Synthetic-${randomUUID()}`;
  const catalog = await seedSyntheticCatalog(prisma, randomUUID().slice(0, 8));
  await prisma.labTestDefinition.upsert({
    where: { code: "hemoglobin" },
    create: { code: "hemoglobin", name: "Hemoglobin", category: "CBC", aliases: ["Hb", "Hgb"] },
    update: {},
  });
  const syntheticEgg = catalog.foods.find(({ name }) => name.startsWith("Synthetic egg"))?.name;
  if (!syntheticEgg) throw new Error("Synthetic egg fixture missing");

  try {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    expect((await page.request.get("/api/account/export")).status()).toBe(401);
    const anonymousUpload = await page.request.post("/api/reports");
    expect(anonymousUpload.status()).toBe(401);
    expect(anonymousUpload.headers()["cache-control"]).toBe("private, no-store");
    expect((await page.request.get("/api/account/reports/laboratory")).status()).toBe(401);
    await page.getByRole("link", { name: "Create an account" }).click();
    const registration = page.getByRole("form", { name: "Create account" });
    await registration.getByLabel("Full name").fill("Synthetic Account");
    await registration.getByLabel("Email").fill(email);
    await registration.getByLabel("Password").fill(password);
    await registration.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/login$/);

    const user = await prisma.user.findUniqueOrThrow({ where: { email }, include: { preferences: true } });
    expect(user.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(user.role).toBe("USER");

    const login = page.getByRole("form", { name: "Sign in" });
    await login.getByLabel("Email").fill(email);
    await login.getByLabel("Password").fill("invalid-password");
    await login.getByRole("button", { name: "Sign in" }).click();
    await expect(login.getByRole("alert")).toContainText("Unable to sign in");
    await login.getByLabel("Password").fill(password);
    await login.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Welcome, Synthetic Account" })).toBeVisible();

    const navigation = page.getByRole("navigation", { name: "Workspace navigation" });
    await expect(navigation.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    await expect(navigation.getByRole("link", { name: "Administrator panel" })).toHaveCount(0);
    for (const width of [375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ path: test.info().outputPath(`dashboard-${width}.png`) });
    }
    await page.setViewportSize({ width: 375, height: 900 });
    await page.getByRole("button", { name: "Toggle workspace navigation" }).click();
    await expect(navigation.getByRole("link", { name: "My health profile" })).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("mobile-sidebar.png") });
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of ["/profile", "/nutrition-targets", "/medical-reports", "/lab-results", "/diet-planner", "/food-diary", "/food-database", "/recipes", "/grocery-list", "/workout-history", "/workout-planner", "/water-tracker", "/sleep-tracker", "/analytics", "/reminders", "/settings"]) {
      await page.goto(route);
      await expect(page.locator("main")).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
      await page.screenshot({ path: test.info().outputPath(`audit-${route.slice(1).replaceAll("/", "-")}-desktop.png`) });
      await page.setViewportSize({ width: 375, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
      await page.screenshot({ path: test.info().outputPath(`audit-${route.slice(1).replaceAll("/", "-")}-mobile.png`) });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Choose theme" }).click();
    await page.getByRole("menuitem", { name: /Dark/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.screenshot({ path: test.info().outputPath("dashboard-dark.png") });
    await page.goto("/profile");
    await page.screenshot({ path: test.info().outputPath("profile-dark.png") });
    expect(await page.locator("main").first().evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe("rgb(255, 255, 255)");
    await page.goto("/dashboard");
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Choose theme" }).click();
    await page.getByRole("menuitem", { name: /System/ }).click();

    const reminder = await prisma.reminder.create({ data: {
      userId: user.id, kind: "custom", title: "Synthetic due reminder",
      timeZone: "UTC", nextDueAt: new Date(Date.now() - 60_000),
    } });
    await page.goto("/reminders");
    const notifications = page.locator("#notifications");
    await notifications.getByRole("button", { name: "Deliver due reminders" }).click();
    await expect(notifications.getByText(/Synthetic due reminder.*Unread/)).toBeVisible();
    await notifications.getByRole("button", { name: "Deliver due reminders" }).click();
    await expect.poll(() => prisma.notification.count({ where: { reminderId: reminder.id } })).toBe(1);
    await notifications.getByRole("button", { name: "Mark all as read" }).click();
    await expect(notifications.getByText(/Synthetic due reminder.*Read/)).toBeVisible();
    await page.goto("/dashboard");

    await navigation.getByRole("link", { name: "My health profile" }).click();
    await expect(page.getByLabel("Date of birth")).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("profile-desktop.png") });
    await page.getByLabel("Date of birth").fill("1995-01-02");
    await page.getByRole("combobox", { name: /^Sex used for applicable calculations/ }).selectOption("female");
    await page.getByRole("button", { name: "Body measurements" }).click();
    await page.getByLabel("Height unit").selectOption("ft-in");
    await page.getByLabel("Height (centimeters or whole feet)").fill("5");
    await page.getByLabel("Additional inches for feet and inches").fill("8");
    await page.getByRole("combobox", { name: /^Weight unit/ }).selectOption("lb");
    await page.getByLabel("Current weight").fill("150");
    await page.getByRole("button", { name: "Lifestyle" }).click();
    await page.getByRole("combobox", { name: /^Activity level/ }).selectOption("moderate");
    await page.getByRole("button", { name: "Diet and food preferences" }).click();
    await page.getByLabel("Food allergies (one per line)").fill("Synthetic allergen");
    await page.getByRole("button", { name: "Medical information" }).click();
    await page.getByRole("combobox", { name: /^Pregnancy or breastfeeding/ }).selectOption("not-applicable");
    await page.getByRole("button", { name: "Health goals" }).click();
    await page.getByRole("checkbox", { name: "Improve fitness" }).check();
    await page.getByRole("button", { name: "Save health profile" }).click();
    await expect(page.getByRole("status")).toHaveText("Health profile saved.");
    const savedProfile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(savedProfile.heightCm?.toString()).toBe("172.72");

    await page.reload();
    await expect(page.getByLabel("Current weight")).toHaveValue("150");
    await expect(page.getByLabel("Height (centimeters or whole feet)")).toHaveValue("5");
    await page.getByRole("button", { name: "Health goals" }).click();
    await expect(page.getByRole("checkbox", { name: "Improve fitness" })).toBeChecked();
    await page.getByLabel("Account menu").click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    const profileLogin = page.getByRole("form", { name: "Sign in" });
    await profileLogin.getByLabel("Email").fill(email);
    await profileLogin.getByLabel("Password").fill(password);
    await profileLogin.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Welcome, Synthetic Account" })).toBeVisible();
    await page.getByRole("heading", { name: "Body mass index" }).waitFor();
    await expect(page.getByText(/Resting energy estimate: \d+ kcal\/day/)).toBeVisible();
    await page.goto("/profile");
    await expect(page.getByLabel("Current weight")).toHaveValue("150");

    const exported = await page.request.get("/api/account/export");
    expect(exported.status()).toBe(200);
    expect(exported.headers()["cache-control"]).toBe("private, no-store");
    const { data } = await exported.json();
    expect(data.email).toBe(email);
    expect(data).not.toHaveProperty("passwordHash");
    expect(data.profile).toMatchObject({ heightCm: "172.72", onboardingComplete: true });
    expect(data.weightLogs).toHaveLength(1);
    expect(data.weightLogs[0].weightKg).toBe("68.04");
    expect(data.allergies[0].name).toBe("Synthetic allergen");

    await page.getByRole("link", { name: "Health estimates" }).click();
    await page.getByRole("button", { name: "Save nutrition targets" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Nutrition targets saved" })).toBeVisible();
    const nutrition = await prisma.nutritionTarget.findFirstOrThrow({
      where: { userId: user.id }, include: { amounts: { include: { nutrient: true } } },
    });
    expect(nutrition.amounts.find((row) => row.nutrient.code === "iron")?.target?.toString()).toBe("18");
    await page.getByRole("button", { name: "Save nutrition targets" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Nutrition targets saved" })).toBeVisible();
    expect(await prisma.nutritionTarget.count({ where: { userId: user.id } })).toBe(1);
    await navigation.getByRole("link", { name: "Dashboard" }).click();
    await page.getByRole("link", { name: "Food database" }).click();
    await page.getByLabel("Search foods").fill("Synthetic egg");
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByRole("link", { name: syntheticEgg, exact: true }).click();
    await page.goto("/recipes");
    await page.getByText("Create a recipe", { exact: true }).click();
    await page.getByLabel("Recipe name").fill("Synthetic egg recipe");
    await page.getByRole("combobox", { name: /^Ingredient/ }).selectOption({ label: syntheticEgg });
    await page.getByLabel("Quantity", { exact: true }).fill("100");
    await page.getByRole("button", { name: "Save recipe" }).click();
    await expect(page.getByRole("heading", { name: "Synthetic egg recipe" })).toBeVisible();
    const recipeId = (await prisma.recipe.findFirstOrThrow({ where: { ownerId: user.id, name: "Synthetic egg recipe" }, select: { id: true } })).id;
    await page.goto("/food-diary");
    await page.getByText("Log a food or recipe", { exact: true }).click();
    await page.getByRole("combobox", { name: /^Food or recipe/ }).selectOption({ label: "Synthetic egg recipe" });
    await page.getByLabel("Quantity", { exact: true }).fill("2");
    await page.getByRole("button", { name: "Log consumption" }).click();
    await expect(page.getByRole("listitem").getByText("Synthetic egg recipe", { exact: true })).toBeVisible();
    await page.getByLabel("Quantity", { exact: true }).last().fill("1");
    await page.getByRole("button", { name: "Save quantity" }).click();
    await expect(page.getByText(/Synthetic egg recipe.*1 serving/)).toBeVisible();
    expect(await prisma.foodLogItem.count({ where: { log: { userId: user.id } } })).toBe(1);

    await page.goto("/diet-planner");
    await expect(page.getByRole("heading", { name: "Diet planner" })).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("diet-planner-desktop.png") });
    await page.goto("/analytics");
    await expect(page.getByRole("heading", { name: "Health analytics" })).toBeVisible();
    for (const kind of ["progress", "nutrition", "laboratory", "lifestyle"]) {
      const pdf = await page.request.get(`/api/account/reports/${kind}`);
      expect(pdf.status()).toBe(200);
      expect(pdf.headers()["cache-control"]).toBe("private, no-store");
      expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
    }
    await page.screenshot({ path: test.info().outputPath("analytics-desktop.png") });
    await page.goto("/diet-planner");
    await page.getByRole("combobox", { name: /^Plan length/ }).selectOption("1");
    await page.getByRole("button", { name: "Generate and save plan" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "There are too few eligible foods with the serving and nutrient data required by your constraints." })).toBeVisible();
    expect(await prisma.dietPlan.count({ where: { userId: user.id } })).toBe(0);
    await page.goto("/profile");
    await page.getByRole("button", { name: "Diet and food preferences" }).click();
    await page.getByLabel("Food allergies (one per line)").fill("");
    await page.getByRole("button", { name: "Health goals" }).click();
    await page.getByRole("button", { name: "Save health profile" }).click();
    await expect(page.getByRole("status")).toHaveText("Health profile saved.");
    expect(await prisma.allergy.count({ where: { userId: user.id, name: "Synthetic allergen" } })).toBe(0);
    await page.reload();
    await expect(page.getByLabel("Food allergies (one per line)")).toHaveValue("");
    await navigation.getByRole("link", { name: "Diet planner" }).click();
    await page.getByRole("combobox", { name: /^Plan length/ }).selectOption("7");
    await page.getByRole("button", { name: "Generate and save plan" }).click();
    await expect(page.getByRole("heading", { name: "Seven-day food plan" })).toBeVisible();
    expect(await prisma.dietPlanDay.count({ where: { plan: { userId: user.id } } })).toBe(7);
    const planUrl = page.url();
    await page.getByRole("button", { name: "Mark consumed" }).first().click();
    await expect(page.getByRole("heading", { name: "Food diary" })).toBeVisible();
    await page.goto(planUrl);
    await page.getByRole("button", { name: "Mark consumed" }).first().click();
    await expect(page.getByRole("heading", { name: "Food diary" })).toBeVisible();
    expect(await prisma.foodLogItem.count({ where: { log: { userId: user.id } } })).toBe(2);
    await page.goto("/water-tracker");
    await page.getByRole("button", { name: "Add 250 mL" }).click();
    await expect(page.getByText("250 mL recorded today", { exact: true })).toBeVisible();
    await page.goto("/sleep-tracker");
    await page.getByLabel("Bedtime").fill("2026-01-03T23:00");
    await page.getByLabel("Wake time").fill("2026-01-04T07:00");
    await page.getByRole("button", { name: "Log sleep" }).click();
    await expect(page.getByText("8.0 hours", { exact: true })).toBeVisible();
    await page.goto("/workout-history");
    await page.getByText("Log a workout", { exact: true }).click();
    await page.getByLabel("Exercise", { exact: true }).fill("Synthetic walk");
    await page.getByRole("combobox", { name: /^Category/ }).selectOption("Walking");
    await page.getByLabel("Duration (minutes)").fill("20");
    await page.getByRole("button", { name: "Log workout" }).click();
    await expect(page.getByRole("heading", { name: "Synthetic walk" })).toBeVisible();
    const exercise = await prisma.exercise.findFirstOrThrow({ where: { ownerId: user.id, name: "Synthetic walk" } });
    expect(await prisma.workoutSet.count({ where: { exerciseId: exercise.id, workoutLog: { userId: user.id } } })).toBe(1);
    await page.goto("/dashboard");

    await page.getByRole("link", { name: "Medical reports" }).click();
    await page.getByText("Add a report", { exact: true }).click();
    const reportForm = page.getByRole("form", { name: "Add report" });
    await reportForm.getByLabel("Report title").fill("Synthetic CBC");
    await reportForm.getByLabel("Report date").fill("2026-01-03");
    await reportForm.getByRole("combobox", { name: /^Category/ }).selectOption("Complete blood count");
    const png = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 120;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#000";
      context.font = "30px Arial";
      context.fillText("HealthTrack OCR test", 24, 65);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    await reportForm.getByLabel("Original file (optional)").setInputFiles({
      name: "synthetic.png", mimeType: "image/png", buffer: Buffer.from(png, "base64"),
    });
    await reportForm.getByRole("button", { name: "Save report" }).click();
    await expect(page).toHaveURL(/\/medical-reports\/[^/]+$/);
    const download = await page.getByRole("link", { name: "Download original" }).getAttribute("href");
    if (!download) throw new Error("Report download link unavailable");
    const attachment = await page.request.get(download);
    expect(attachment.status()).toBe(200);
    expect(attachment.headers()["cache-control"]).toBe("private, no-store");
    expect(await attachment.body()).toEqual(Buffer.from(png, "base64"));
    await page.getByRole("button", { name: "Extract text locally" }).click();
    await page.getByText(/Read extracted text/).click();
    await expect(page.locator("main pre")).toContainText("HealthTrack OCR test");
    await page.getByText("Add a laboratory result", { exact: true }).click();
    const resultForm = page.getByRole("form", { name: "Add laboratory result" });
    await resultForm.getByLabel("Test name").fill("Synthetic test");
    await resultForm.getByLabel("Numeric result").fill("12.3");
    await resultForm.getByLabel("Unit", { exact: true }).fill("g/dL");
    await resultForm.getByLabel("Lower reference limit").fill("10");
    await resultForm.getByLabel("Upper reference limit").fill("15");
    await resultForm.getByLabel("I checked this result against the original report.").check();
    await resultForm.getByRole("button", { name: "Add result" }).click();
    await expect(page.getByText(/Synthetic test.*Within report range/)).toBeVisible();
    expect((await request.get(download)).status()).toBe(401);
    const adminPassword = `Synthetic-admin-${randomUUID()}`;
    await prisma.user.create({
      data: { email: otherEmail, name: "Synthetic administrator", role: "ADMIN", passwordHash: await hash(adminPassword, 12) },
    });
    const other = await page.context().browser()?.newContext();
    if (!other) throw new Error("Second browser context unavailable");
    try {
      const otherPage = await other.newPage();
      await otherPage.goto(new URL("/login", page.url()).href);
      await otherPage.getByLabel("Email").fill(otherEmail);
      await otherPage.getByLabel("Password").fill(adminPassword);
      await otherPage.getByRole("button", { name: "Sign in" }).click();
      await expect(otherPage.getByRole("heading", { name: "Welcome, Synthetic administrator" })).toBeVisible();
      expect((await other.request.get(new URL(download, page.url()).href)).status()).toBe(404);
      const planId = new URL(planUrl).pathname.split("/").at(-1);
      if (!planId) throw new Error("Synthetic plan ID unavailable");
      expect((await other.request.get(new URL(`/api/diet-plans/${planId}/pdf`, page.url()).href)).status()).toBe(404);
      await otherPage.goto(new URL(`/diet-planner/${planId}`, page.url()).href);
      await expect(otherPage.getByRole("heading", { name: "Seven-day food plan" })).toHaveCount(0);
      await otherPage.goto(new URL(`/recipes/${recipeId}`, page.url()).href);
      await expect(otherPage.getByRole("heading", { name: "Synthetic egg recipe" })).toHaveCount(0);
    } finally {
      await other.close();
    }

    const pdf = new jsPDF();
    pdf.text("Hemoglobin 13.2 g/dL 12.0-16.0", 15, 20);
    pdf.addPage();
    pdf.addImage(`data:image/png;base64,${png}`, "PNG", 15, 15, 175, 32);
    const upload = await page.request.post("/api/reports", {
      headers: { Origin: new URL(page.url()).origin },
      multipart: {
        title: "Synthetic PDF report", category: "Complete blood count", reportDate: "2026-01-04",
        original: { name: "synthetic.pdf", mimeType: "application/pdf", buffer: Buffer.from(pdf.output("arraybuffer")) },
      },
    });
    expect(upload.status()).toBe(201);
    const pdfReport = await upload.json();
    await page.goto(`/medical-reports/${pdfReport.id}`);
    const pdfLink = await page.getByRole("link", { name: "Download original" }).getAttribute("href");
    const preview = await page.request.get(`${pdfLink}?preview=1`);
    expect(preview.status()).toBe(200);
    expect(preview.headers()["content-type"]).toContain("image/png");
    await page.getByRole("button", { name: "Extract text locally" }).click();
    await page.getByText(/Read extracted text/).click();
    await expect(page.locator("main pre")).toContainText("Hemoglobin 13.2 g/dL");
    await expect(page.locator("main pre")).toContainText("HealthTrack OCR test");
    await page.getByText("Hemoglobin · 13.2 g/dL", { exact: true }).click();
    const suggestion = page.getByRole("form", { name: "Add laboratory result" }).filter({ visible: true });
    await suggestion.getByLabel("I checked this result against the original report.").check();
    await suggestion.getByRole("button", { name: "Add result" }).click();
    await expect(page.getByText(/Hemoglobin.*Within report range/)).toBeVisible();
    await page.goto("/dashboard");

    await navigation.getByRole("link", { name: "Settings" }).click();
    const change = page.getByRole("form", { name: "Change password" });
    const changedPassword = `Changed-${randomUUID()}`;
    await change.getByLabel("Current password").fill(password);
    await change.getByLabel("New password", { exact: true }).fill(changedPassword);
    await change.getByLabel("Confirm new password").fill(changedPassword);
    await change.getByRole("button").click();
    await expect(page).toHaveURL(/\/login$/);
    expect((await page.request.get("/api/account/export")).status()).toBe(401);

    const token = randomBytes(32).toString("base64url");
    await prisma.passwordReset.create({ data: {
      userId: user.id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 60_000),
    } });
    const recoveredPassword = `Recovered-${randomUUID()}`;
    await page.goto(`/reset-password#token=${token}`);
    await page.getByLabel("New password", { exact: true }).fill(recoveredPassword);
    await page.getByLabel("Confirm new password").fill(recoveredPassword);
    await page.getByRole("button", { name: "Reset password" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await prisma.passwordReset.count({ where: { userId: user.id } })).toBe(0);

    await login.getByLabel("Email").fill(email);
    await login.getByLabel("Password").fill(recoveredPassword);
    await login.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Welcome, Synthetic Account" })).toBeVisible();
    await page.getByText("Synthetic Account", { exact: true }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);

    await login.getByLabel("Email").fill(email);
    await login.getByLabel("Password").fill(recoveredPassword);
    await login.getByRole("button", { name: "Sign in" }).click();
    await navigation.getByRole("link", { name: "Settings" }).click();
    const deletion = page.getByRole("form", { name: "Delete account" });
    await deletion.getByLabel("Current password").fill(recoveredPassword);
    await deletion.getByLabel("Type DELETE to confirm").fill("DELETE");
    await deletion.getByRole("button", { name: "Delete account permanently" }).click();
    await expect(page).toHaveURL(/\/$/);
    expect(await prisma.user.count({ where: { id: user.id } })).toBe(0);
  } finally {
    const secret = process.env.NEXTAUTH_SECRET;
    const window = Math.floor(Date.now() / (15 * 60 * 1000));
    const testEmails = [email, otherEmail];
    const keys = secret ? testEmails.flatMap((testEmail) =>
      ["login", "registration", "account-settings", "password-reset"].flatMap((purpose) =>
        [window - 1, window].map((bucket) =>
          createHmac("sha256", secret).update(JSON.stringify([purpose, testEmail, bucket])).digest("hex"),
        ),
      ),
    ) : [];
    try {
    await prisma.$transaction([
        prisma.auditLog.deleteMany({ where: { actor: { email: { in: testEmails } } } }),
        prisma.user.deleteMany({ where: { email: { in: testEmails } } }),
        prisma.authRateLimit.deleteMany({ where: { key: { in: keys } } }),
      ]);
    await catalog.cleanup();
    } finally {
      await prisma.$disconnect();
    }
  }
});
