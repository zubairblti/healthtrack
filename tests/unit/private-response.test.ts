import { expect, it } from "vitest";
import { privatePdf } from "../../src/lib/private-response";

it("returns private PDF bytes with a safe attachment filename", async () => {
  const body = new TextEncoder().encode("%PDF-1.7");
  const response = privatePdf(body.buffer, "health report.pdf");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  expect(response.headers.get("content-type")).toBe("application/pdf");
  expect(response.headers.get("content-disposition")).toBe("attachment; filename*=UTF-8''health%20report.pdf");
  expect(await response.text()).toBe("%PDF-1.7");
});
