import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/security";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  deleteCloudinaryAsset,
  isCloudinaryConfigured,
  MAX_IMAGE_SIZE_BYTES,
  uploadBufferToCloudinary,
} from "@/lib/cloudinary";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "products");
    const folder = folderRaw.replace(/[^a-z0-9_-]/gi, "") || "products";

    // Only allow public uploads for UPI payment screenshots; all other folders require super_admin.
    const isPaymentScreenshot = folder === "payments";
    if (!isPaymentScreenshot) {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (admin.adminRole !== "super_admin") {
        return NextResponse.json({ error: "Forbidden. Only Admin can upload store assets." }, { status: 403 });
      }
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
    }
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload JPG, PNG, WebP, or GIF only." },
        { status: 400 }
      );
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 5 MB upload limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Primary: Cloudinary server-side signed upload with WebP optimization
    if (isCloudinaryConfigured()) {
      const uploaded = await uploadBufferToCloudinary(buffer, folder, file.type);
      return NextResponse.json({
        url: uploaded.url,
        public_id: uploaded.public_id,
        storage: "cloudinary",
      });
    }

    // Local development fallback (gitignored public/uploads) when Cloudinary isn't set yet
    if (process.env.VERCEL === "1" || process.env.CF_PAGES === "1" || process.env.CLOUDFLARE === "1") {
      return NextResponse.json(
        { error: "Cloudinary credentials must be configured in production." },
        { status: 503 }
      );
    }

    const ext = EXT_BY_MIME[file.type] || ".png";
    const filename = `${crypto.randomUUID()}${ext}`;
    const targetDir = path.join(process.cwd(), "public", "uploads", folder);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, filename), buffer);

    return NextResponse.json({
      url: `/uploads/${folder}/${filename}`,
      public_id: `local:${folder}/${filename}`,
      storage: "local",
    });
  } catch (err) {
    console.error("Image upload error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.adminRole !== "super_admin") {
    return NextResponse.json({ error: "Forbidden. Only Admin can delete store assets." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const publicId = typeof body.public_id === "string" ? body.public_id : "";
  if (!publicId) {
    return NextResponse.json({ error: "public_id is required" }, { status: 400 });
  }

  if (publicId.startsWith("local:")) {
    const rel = publicId.replace(/^local:/, "");
    const resolved = path.resolve(process.cwd(), "public", "uploads", rel);
    const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
    if (resolved.startsWith(uploadsRoot) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    return NextResponse.json({ deleted: true });
  }

  const deleted = await deleteCloudinaryAsset(publicId);
  return NextResponse.json({ deleted });
}
