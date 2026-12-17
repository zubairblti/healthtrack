import { z } from "zod";

export const email = z.email().max(254).transform((value) => value.toLowerCase());
export const password = z.string().min(1).refine(
  (value) => new TextEncoder().encode(value).length <= 72,
  "Use a password of at most 72 bytes.",
);

export const signInInput = z.object({ email, password });
export const newPassword = password.refine((value) => value.length >= 12, "Use at least 12 characters.");

export const registerInput = signInInput.extend({
  name: z.string().trim().min(2).max(120),
  password: newPassword,
});
