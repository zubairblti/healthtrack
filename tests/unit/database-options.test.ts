import { expect, it, vi } from "vitest";
import { databaseOptions } from "../../src/lib/database-options.mjs";

it("preserves the dedicated database port and decodes escaped credentials", () => {
  expect(databaseOptions("mysql://example:p%40ss@127.0.0.1:3307/healthtrack_db")).toEqual({
    host: "127.0.0.1", port: 3307, user: "example", password: "p@ss", database: "healthtrack_db",
  });
  expect(databaseOptions("mysql://example:p%40ss@127.0.0.1:3307/healthtrack_db", true).ssl).toBe(true);
  vi.stubEnv("DATABASE_SSL", "true");
  try {
    expect(databaseOptions("mysql://example:p%40ss@127.0.0.1:3307/healthtrack_db").ssl).toBe(true);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("rejects unauthenticated or incomplete database URLs", () => {
  expect(() => databaseOptions(undefined)).toThrow("DATABASE_URL is required");
  expect(() => databaseOptions("mysql://127.0.0.1:3307/healthtrack_db")).toThrow("authenticated account");
  expect(() => databaseOptions("mysql://example:password@127.0.0.1:3307/")).toThrow("authenticated account");
});
