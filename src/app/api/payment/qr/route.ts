import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const amountPaise = Number(searchParams.get("amount") || 0);
  const settings = await db.getStoreSettings();

  if (settings.payment_qr_url && !searchParams.get("dynamic")) {
    return NextResponse.json({
      qrUrl: settings.payment_qr_url,
      upiId: settings.upi_id,
      accountName: settings.upi_account_name,
      isUploadedQr: true,
    });
  }

  const amountRupees = amountPaise > 0 ? (amountPaise / 100).toFixed(2) : "";
  const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upi_id || "nilafancystore@upi")}&pn=${encodeURIComponent(
    settings.upi_account_name || settings.store_name
  )}&cu=INR${amountRupees ? `&am=${amountRupees}` : ""}`;

  const qrUrl = await QRCode.toDataURL(upiUri, {
    width: 320,
    margin: 2,
    color: { dark: "#24181E", light: "#FFFFFF" },
  });

  return NextResponse.json({
    qrUrl,
    upiUri,
    upiId: settings.upi_id,
    accountName: settings.upi_account_name,
    isUploadedQr: false,
  });
}
