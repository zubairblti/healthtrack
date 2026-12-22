"use server";

import { requireUser } from "@/lib/auth/session";
import { profileInput } from "@/lib/profile/input";
import { saveProfile } from "@/lib/profile/save";

export async function saveProfileForm(_previous: { message: string }, form: FormData) {
  const user = await requireUser();
  const parsed = profileInput.safeParse({
    ...Object.fromEntries(form),
    goals: form.getAll("goals"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path[0];
    return { message: issue.code === "custom" && !issue.message.startsWith("Invalid input")
      ? issue.message
      : `Check the field ${String(field ?? "value")}. Enter a number or choose one of the available options.` };
  }

  try {
    await saveProfile(user.id, parsed.data);
    return { message: "Health profile saved.", success: true };
  } catch {
    return { message: "We couldn't save your health profile. Please try again.", success: false };
  }
}
