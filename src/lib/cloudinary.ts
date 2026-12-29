import { v2 as cloudinary } from "cloudinary";

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function getCloudinaryClient() {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary environment variables are not configured.");
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export function createSignedUploadParams(folder: string) {
  const cld = getCloudinaryClient();
  const timestamp = Math.round(Date.now() / 1000);
  const safeFolder = `nila-fancy-store/${folder.replace(/[^a-z0-9_-]/gi, "") || "general"}`;
  const paramsToSign = {
    folder: safeFolder,
    timestamp,
    transformation: "f_auto,q_auto",
  };
  const signature = cld.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET!
  );
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    timestamp,
    signature,
    folder: safeFolder,
    transformation: "f_auto,q_auto",
  };
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: string
): Promise<{ url: string; public_id: string }> {
  const cld = getCloudinaryClient();
  const safeFolder = `nila-fancy-store/${folder.replace(/[^a-z0-9_-]/gi, "") || "general"}`;
  return new Promise((resolve, reject) => {
    const stream = cld.uploader.upload_stream(
      {
        folder: safeFolder,
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "webp" }],
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload failed"));
          return;
        }
        resolve({
          url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteCloudinaryAsset(publicId: string): Promise<boolean> {
  if (!publicId || !isCloudinaryConfigured()) return false;
  try {
    const cld = getCloudinaryClient();
    const res = await cld.uploader.destroy(publicId, { resource_type: "image" });
    return res?.result === "ok" || res?.result === "not found";
  } catch (err) {
    console.error("Cloudinary delete failed:", err);
    return false;
  }
}
