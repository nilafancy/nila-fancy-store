"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import type { WebsiteContentMap } from "@/lib/types";

export function CmsAdminClient() {
  const [content, setContent] = useState<WebsiteContentMap | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((d) => setContent(d.content));
  }, []);

  const saveSection = async <K extends keyof WebsiteContentMap>(key: K) => {
    if (!content) return;
    setSavingKey(key);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, content: content[key] }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success(`Saved "${key}" section!`);
    } catch {
      toast.error("Failed to save content.");
    } finally {
      setSavingKey(null);
    }
  };

  const uploadBanner = async (section: "hero" | "promo", e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !content) return;
    setUploading(section);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setContent({
        ...content,
        [section]: { ...content[section], bannerUrl: data.url, bannerPublicId: data.public_id },
      });
      toast.success("Banner uploaded! Click Save to publish.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  };

  if (!content) return <div className="py-12 text-center text-sm text-[#75616B]">Loading CMS editor...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#24181E]">Website Content Manager</h1>
        <p className="text-xs text-[#75616B]">Edit banners, hero copy, announcement bar, about story, navigation, and footer live.</p>
      </div>

      {/* Announcement */}
      <section className="space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#24181E]">Top Announcement Bar</h2>
          <Button size="sm" onClick={() => saveSection("announcement")} disabled={savingKey === "announcement"}>
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={content.announcement.enabled}
            onChange={(e) => setContent({ ...content, announcement: { ...content.announcement, enabled: e.target.checked } })}
          />
          Show announcement bar
        </label>
        <Input
          value={content.announcement.text}
          onChange={(e) => setContent({ ...content, announcement: { ...content.announcement, text: e.target.value } })}
        />
      </section>

      {/* Hero Banner */}
      <section className="space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#24181E]">Homepage Hero Banner</h2>
          <Button size="sm" onClick={() => saveSection("hero")} disabled={savingKey === "hero"}>
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label>Eyebrow</Label><Input value={content.hero.eyebrow} onChange={(e) => setContent({ ...content, hero: { ...content.hero, eyebrow: e.target.value } })} /></div>
          <div><Label>Primary CTA Label</Label><Input value={content.hero.ctaLabel} onChange={(e) => setContent({ ...content, hero: { ...content.hero, ctaLabel: e.target.value } })} /></div>
          <div className="sm:col-span-2"><Label>Headline</Label><Input value={content.hero.title} onChange={(e) => setContent({ ...content, hero: { ...content.hero, title: e.target.value } })} /></div>
          <div className="sm:col-span-2"><Label>Subtitle</Label><Textarea value={content.hero.subtitle} onChange={(e) => setContent({ ...content, hero: { ...content.hero, subtitle: e.target.value } })} /></div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
            <img src={content.hero.bannerUrl} alt="Hero preview" className="h-20 w-36 rounded-xl border border-[#CFD5DC] object-cover" />
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#CFD5DC] px-4 text-xs font-semibold hover:border-[#D94B7F]">
              {uploading === "hero" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Upload Hero Image
              <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadBanner("hero", e)} />
            </label>
          </div>
        </div>
      </section>

      {/* Promo Banner */}
      <section className="space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#24181E]">Gift Hamper Promo Banner</h2>
          <Button size="sm" onClick={() => saveSection("promo")} disabled={savingKey === "promo"}>
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label>Eyebrow</Label><Input value={content.promo.eyebrow} onChange={(e) => setContent({ ...content, promo: { ...content.promo, eyebrow: e.target.value } })} /></div>
          <div><Label>Button Text</Label><Input value={content.promo.ctaLabel} onChange={(e) => setContent({ ...content, promo: { ...content.promo, ctaLabel: e.target.value } })} /></div>
          <div className="sm:col-span-2"><Label>Title</Label><Input value={content.promo.title} onChange={(e) => setContent({ ...content, promo: { ...content.promo, title: e.target.value } })} /></div>
          <div className="sm:col-span-2"><Label>Subtitle</Label><Textarea value={content.promo.subtitle} onChange={(e) => setContent({ ...content, promo: { ...content.promo, subtitle: e.target.value } })} /></div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
            <img src={content.promo.bannerUrl} alt="Promo preview" className="h-20 w-36 rounded-xl border border-[#CFD5DC] object-cover" />
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#CFD5DC] px-4 text-xs font-semibold hover:border-[#D94B7F]">
              {uploading === "promo" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Upload Promo Image
              <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadBanner("promo", e)} />
            </label>
          </div>
        </div>
      </section>

      {/* About & Footer */}
      <section className="space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#24181E]">About Page Copy</h2>
          <Button size="sm" onClick={() => saveSection("about")} disabled={savingKey === "about"}>
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
        </div>
        <Input value={content.about.title} onChange={(e) => setContent({ ...content, about: { ...content.about, title: e.target.value } })} />
        <Textarea value={content.about.story} onChange={(e) => setContent({ ...content, about: { ...content.about, story: e.target.value } })} />
      </section>

      <section className="space-y-4 rounded-2xl border border-[#E4E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#24181E]">Footer</h2>
          <Button size="sm" onClick={() => saveSection("footer")} disabled={savingKey === "footer"}>
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
        </div>
        <div><Label>Description</Label><Textarea value={content.footer.description} onChange={(e) => setContent({ ...content, footer: { ...content.footer, description: e.target.value } })} /></div>
        <div><Label>Copyright</Label><Input value={content.footer.copyright} onChange={(e) => setContent({ ...content, footer: { ...content.footer, copyright: e.target.value } })} /></div>
      </section>
    </div>
  );
}
