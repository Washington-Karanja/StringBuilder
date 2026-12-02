import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { posts as localPosts, type Post } from "@/data/content";
import { defaultCoverFor } from "@/lib/cover-images";

export type Article = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string | null;
  category: string;
  image: string | null;
  status: string;
  tags: string[] | null;
  reading_time: string | null;
  created_at: string;
  updated_at: string;
};

// Older rows (e.g. the seed) use lowercase "published"; treat status case-insensitively.
function isPublished(status: string | null | undefined): boolean {
  return String(status || "").toLowerCase() === "published";
}

function mapSupabaseArticleToPost(article: Article): Post {
  const paragraphs = article.content
    ? article.content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    : [];
  const storedExcerpt = article.excerpt?.trim() || "";
  const excerpt =
    storedExcerpt && storedExcerpt !== article.content?.trim()
      ? storedExcerpt
      : paragraphs[0] || "";

  const post: Post = {
    slug: article.slug,
    title: article.title,
    excerpt,
    category: article.category,
    tags: article.tags || [],
    date: article.created_at?.split("T")[0] || "",
    readingTime: article.reading_time || "3 min read",
    cover: article.image || defaultCoverFor(article.slug, article.category),
    status: isPublished(article.status) ? "Published" : "Draft",
    body: paragraphs.length > 0 ? paragraphs : [],
  };

  if (article.content) {
    post.content = article.content;
  }

  return post;
}

export async function getArticles(): Promise<Post[]> {
  if (!isSupabaseConfigured()) {
    return localPosts.filter((p) => p.status === "Published");
  }

  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .ilike("status", "published")
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return localPosts.filter((p) => p.status === "Published");
    }

    return data.map(mapSupabaseArticleToPost);
  } catch {
    return localPosts.filter((p) => p.status === "Published");
  }
}

export async function getArticleBySlug(slug: string): Promise<Post | null> {
  if (!isSupabaseConfigured()) {
    return localPosts.find((p) => p.slug === slug) || null;
  }

  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .eq("slug", slug)
      .ilike("status", "published")
      .maybeSingle();

    if (error || !data) {
      return localPosts.find((p) => p.slug === slug) || null;
    }

    return mapSupabaseArticleToPost(data);
  } catch {
    return localPosts.find((p) => p.slug === slug) || null;
  }
}

export async function getAllArticles(): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return [];
    }

    return data;
  } catch {
    return [];
  }
}

export const articleCategories = [
  "Loyalty",
  "Data",
  "Audit",
  "CRM",
  "Strategy",
] as const;

export type ArticleCategory = (typeof articleCategories)[number];
