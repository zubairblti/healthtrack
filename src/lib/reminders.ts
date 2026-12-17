export function nextReminderTime(current: Date, recurrence: unknown) {
  if (!recurrence || typeof recurrence !== "object" || Array.isArray(recurrence)) return null;
  const frequency = (recurrence as { frequency?: unknown }).frequency;
  const next = new Date(current);
  if (frequency === "daily") next.setUTCDate(next.getUTCDate() + 1);
  else if (frequency === "weekly") next.setUTCDate(next.getUTCDate() + 7);
  else return null;
  return next;
}
