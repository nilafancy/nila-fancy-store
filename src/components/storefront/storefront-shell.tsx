import React from "react";
import { db } from "@/lib/db";
import { StoreHeader } from "./header";
import { StoreFooter } from "./footer";

export async function StorefrontShell({ children }: { children: React.ReactNode }) {
  const [settings, content, categories] = await Promise.all([
    db.getStoreSettings(),
    db.getWebsiteContent(),
    db.listCategories(true),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StoreHeader settings={settings} content={content} />
      <main className="flex-1">{children}</main>
      <StoreFooter settings={settings} content={content} categories={categories} />
    </div>
  );
}
