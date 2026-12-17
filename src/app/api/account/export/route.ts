import { currentUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to export your data" }, { status: 401, headers: privateHeaders });

  const data = await database().user.findUnique({
    where: { id: user.id },
    select: {
      id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true,
      profile: true, preferences: true, conditions: true, allergies: true, medications: true,
      goals: true, measurements: true, weightLogs: true,
      reports: {
        include: {
          results: true,
          files: { select: { originalName: true, contentType: true, sizeBytes: true, createdAt: true } },
        },
      },
      nutritionTargets: { include: { amounts: true } },
      foods: { include: { nutrients: true, servings: true } },
      recipes: { include: { ingredients: true } },
      dietPlans: { include: { days: { include: { meals: { include: { items: true } } } } } },
      foodLogs: { include: { items: true } },
      nutritionSummaries: true,
      workoutPlans: { include: { exercises: true } },
      exercises: true,
      workoutLogs: { include: { sets: true } },
      waterLogs: true,
      sleepLogs: true,
      groceryLists: { include: { items: true } },
      reminders: true,
      notifications: true,
      auditLogs: { select: { action: true, createdAt: true } },
    },
  });
  if (!data) return Response.json({ error: "Account unavailable" }, { status: 404, headers: privateHeaders });

  return Response.json({ exportedAt: new Date().toISOString(), data }, {
    headers: { ...privateHeaders, "Content-Disposition": 'attachment; filename="healthtrack-data.json"' },
  });
}
