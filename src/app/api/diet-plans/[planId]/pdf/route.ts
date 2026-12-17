import { jsPDF } from "jspdf";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ planId: string }> }) {
  const user = await requireUser();
  const { planId } = await params;
  const plan = await database().dietPlan.findFirst({ where: { id: planId, userId: user.id }, include: { days: { orderBy: { day: "asc" }, include: { meals: { orderBy: { position: "asc" }, include: { items: { orderBy: { position: "asc" } } } } } } } });
  if (!plan) return new Response("Not found", { status: 404 });
  const pdf = new jsPDF();
  pdf.setFontSize(16); pdf.text(plan.title, 14, 18);
  let y = 34;
  for (const day of plan.days) {
    if (y > 270) { pdf.addPage(); y = 18; }
    pdf.setFontSize(12); pdf.text(day.day.toISOString().slice(0, 10), 14, y); y += 7;
    for (const meal of day.meals) {
      pdf.setFontSize(10); pdf.text(meal.name, 18, y); y += 5;
      for (const item of meal.items) { if (y > 285) { pdf.addPage(); y = 18; } pdf.setFontSize(8); pdf.text(`- ${item.itemName}: ${item.quantity.toString()} ${item.unit}`, 22, y); y += 4; }
      y += 2;
    }
  }
  const buffer = Buffer.from(pdf.output("arraybuffer"));
  return new Response(buffer, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="healthtrack-${planId}.pdf"`, "Cache-Control": "private, no-store" } });
}
