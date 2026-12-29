import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { computeDashboardMetrics, type DateRangePreset } from "@/lib/db/analytics";
import { getDatabaseEngineName } from "@/lib/db";
import { isCloudinaryConfigured } from "@/lib/cloudinary";

export async function GET(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const { searchParams } = new URL(req.url);
  const range = (searchParams.get("range") || "month") as DateRangePreset;
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  const metrics = await computeDashboardMetrics(range, start, end);
  return NextResponse.json({
    ...metrics,
    system: {
      database: getDatabaseEngineName(),
      storage: isCloudinaryConfigured() ? "cloudinary" : "local",
    },
  });
}
