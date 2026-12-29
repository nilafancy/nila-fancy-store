import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { createSignedUploadParams, isCloudinaryConfigured } from "@/lib/cloudinary";

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin", "manager"]);
  if (auth.error) return auth.error;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Cloudinary is not configured. Use /api/upload for local development storage." },
      { status: 503 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const folder = typeof body.folder === "string" ? body.folder : "products";
  return NextResponse.json(await createSignedUploadParams(folder));
}
