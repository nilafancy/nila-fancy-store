export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    (process.env.CLOUDINARY_CLOUD_NAME || "").trim() &&
      (process.env.CLOUDINARY_API_KEY || "").trim() &&
      (process.env.CLOUDINARY_API_SECRET || "").trim()
  );
}

async function sha1Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function signParamsString(params: Record<string, string | number>): string {
  return Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
}

function getSafeFolder(folder: string): string {
  const cleaned = folder.replace(/[^a-z0-9_-]/gi, "") || "general";
  return `nila-fancy-store/${cleaned}`;
}

export async function createSignedUploadParams(folder: string) {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary environment variables are not configured.");
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME!.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();

  const timestamp = Math.round(Date.now() / 1000);
  const safeFolder = getSafeFolder(folder);
  const transformation = "f_auto,q_auto";
  const toSign = signParamsString({
    folder: safeFolder,
    timestamp,
    transformation,
  });
  const signature = await sha1Hex(`${toSign}${apiSecret}`);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder: safeFolder,
    transformation,
  };
}

export async function uploadBufferToCloudinary(
  buffer: Buffer | Uint8Array,
  folder: string,
  mimeType = "image/png"
): Promise<{ url: string; public_id: string }> {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary environment variables are not configured.");
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME!.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();

  const timestamp = Math.round(Date.now() / 1000);
  const safeFolder = getSafeFolder(folder);
  const transformation = "q_auto,f_webp";
  const toSign = signParamsString({
    folder: safeFolder,
    timestamp,
    transformation,
  });
  const signature = await sha1Hex(`${toSign}${apiSecret}`);

  const base64 = Buffer.from(buffer).toString("base64");
  const dataUri = `data:${mimeType};base64,${base64}`;

  const form = new FormData();
  form.append("file", dataUri);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", safeFolder);
  form.append("transformation", transformation);
  form.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });

  const json = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!res.ok || !json.secure_url || !json.public_id) {
    throw new Error(json.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  return {
    url: json.secure_url,
    public_id: json.public_id,
  };
}

export async function deleteCloudinaryAsset(publicId: string): Promise<boolean> {
  if (!publicId || !isCloudinaryConfigured()) return false;
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();

    const timestamp = Math.round(Date.now() / 1000);
    const toSign = signParamsString({ public_id: publicId, timestamp });
    const signature = await sha1Hex(`${toSign}${apiSecret}`);

    const form = new FormData();
    form.append("public_id", publicId);
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("signature", signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: "POST",
      body: form,
    });
    const json = (await res.json()) as { result?: string };
    return res.ok && (json.result === "ok" || json.result === "not found");
  } catch (err) {
    console.error("Cloudinary delete failed:", err);
    return false;
  }
}
