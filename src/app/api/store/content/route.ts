import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const content = await db.getWebsiteContent();
  return NextResponse.json({ content });
}
