"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/admin-auth";
import { defaultCoverFor } from "@/lib/cover-images";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Article } from "@/lib/articles";

type ActionResult<T> = { data?: T; error?: string };

const NOT_CONFIGURED =
  "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to manage articles.";

function normalizeStatus(value: FormDataEntryValue | null): "Published" | "Draft" {
  return String(value || "").toLowerCase() === "published" ? "Published" : "Draft";
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "article"
  );
}

function readingTime(content: string): string {
  const words = content.split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 220))} min read`;
}

function readFields(formData: FormData) {
  const title = String(formData.get("title") || "").trim();
  const excerpt = String(formData.get("excerpt") || "").trim();
  const content = String(formData.get("content") || "").trim();
  const category = String(formData.get("category") || "").trim() || "Strategy";
  const image = String(formData.get("image") || "").trim();
  const status = normalizeStatus(formData.get("status"));
  return { title, excerpt, content, category, image, status };
}

/** Returns a slug that no other article uses, appending -2, -3… if needed. */
async function uniqueSlug(base: string, excludeId?: number): Promise<string> {
  const supabase = createServerSupabaseClient();
  const { data } = await supabase.from("articles").select("id, slug").like("slug", `${base}%`);
  const taken = new Set(
    (data ?? []).filter((row) => row.id !== excludeId).map((row) => row.slug as string)
  );
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function refreshPublicPages(slug?: string) {
  revalidatePath("/articles");
  revalidatePath("/");
  if (slug) revalidatePath(`/articles/${slug}`);
}

export async function listAdminArticles(): Promise<ActionResult<Article[]>> {
  await requireAdmin();
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED };

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) return { error: error.message };
  return { data: data as Article[] };
}

export async function createArticle(formData: FormData): Promise<ActionResult<Article>> {
  await requireAdmin();
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED };

  const fields = readFields(formData);
  if (!fields.title) return { error: "Title is required" };

  const slug = await uniqueSlug(slugify(fields.title));
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from("articles")
    .insert({
      title: fields.title,
      slug,
      // excerpt is NOT NULL in the schema, so store "" rather than null
      excerpt: fields.excerpt,
      content: fields.content || null,
      category: fields.category,
      status: fields.status,
      image: fields.image || defaultCoverFor(slug, fields.category),
      tags: [],
      reading_time: readingTime(fields.content),
    })
    .select("*")
    .single();

  if (error) return { error: error.message };

  refreshPublicPages(slug);
  return { data: data as Article };
}

export async function updateArticle(id: number, formData: FormData): Promise<ActionResult<Article>> {
  await requireAdmin();
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED };

  const fields = readFields(formData);
  if (!fields.title) return { error: "Title is required" };

  const supabase = createServerSupabaseClient();

  // The slug is kept on edit so published links keep working.
  const { data, error } = await supabase
    .from("articles")
    .update({
      title: fields.title,
      excerpt: fields.excerpt,
      content: fields.content || null,
      category: fields.category,
      status: fields.status,
      ...(fields.image ? { image: fields.image } : {}),
      reading_time: readingTime(fields.content),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return { error: error.message };

  refreshPublicPages((data as Article).slug);
  return { data: data as Article };
}

export async function deleteArticle(id: number): Promise<ActionResult<true>> {
  await requireAdmin();
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED };

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("articles")
    .delete()
    .eq("id", id)
    .select("slug")
    .maybeSingle();

  if (error) return { error: error.message };

  refreshPublicPages(data?.slug as string | undefined);
  return { data: true };
}
