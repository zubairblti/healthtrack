import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { createReminder, deleteReminder, toggleReminder, deliverDueNotifications } from "./actions";

export const instant = false;

export default async function RemindersPage() {
  const user = await requireUser();
  const [reminders, notifications] = await Promise.all([
    database().reminder.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    database().notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  return <main className="page-shell"><h1>Reminders</h1>
    <section className="card"><h2>Create reminder</h2><form action={createReminder} className="flex flex-wrap gap-2"><input name="title" required maxLength={180} placeholder="Reminder title" aria-label="Reminder title" /><select name="kind" defaultValue="custom" aria-label="Reminder type"><option value="custom">Custom</option><option value="water">Water</option><option value="meal">Meal</option><option value="workout">Workout</option><option value="medication">Medication</option></select><input name="due" type="datetime-local" aria-label="Due time" /><button className="auth-button" type="submit">Save reminder</button></form></section>
    <section className="card"><h2>Your reminders</h2>{reminders.length === 0 ? <p>No reminders configured.</p> : <ul>{reminders.map((item) => <li key={item.id}><strong>{item.title}</strong> · {item.kind} · {item.enabled ? "enabled" : "disabled"} <form action={toggleReminder.bind(null, item.id, !item.enabled)}><button type="submit">{item.enabled ? "Disable" : "Enable"}</button></form><form action={deleteReminder.bind(null, item.id)}><button type="submit">Delete</button></form></li>)}</ul>}</section>
    <section className="card"><h2>Notifications</h2><form action={deliverDueNotifications}><button className="auth-button" type="submit">Deliver due reminders</button></form>{notifications.length === 0 ? <p>No notifications yet.</p> : <ul>{notifications.map((item) => <li key={item.id}>{item.title} · <time dateTime={item.createdAt.toISOString()}>{item.createdAt.toLocaleString("en-PK")}</time></li>)}</ul>}</section>
  </main>;
}
