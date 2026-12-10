"use client";

import Link from "next/link";
import {
  CalendarCheck,
  FileText,
  Home,
  Inbox,
  LogOut,
  MessageSquareQuote,
  PenLine,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ArticleEditor } from "@/components/article-editor";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/data/content";
import { testimonials } from "@/content/testimonials";
import type { Article } from "@/lib/articles";
import {
  createArticle,
  deleteArticle,
  listAdminArticles,
  updateArticle,
} from "@/lib/articles-actions";
import { logout } from "@/lib/admin-auth-actions";
import { getBookings, updateBookingStatus } from "@/lib/bookings-actions";
import { defaultCoverFor, nextCover } from "@/lib/cover-images";

const CATEGORIES = ["Loyalty", "CRM", "Data", "Audit", "Strategy"] as const;

type Booking = { id: number; name: string; type: string; when: string; status: string };

type Draft = {
  title: string;
  excerpt: string;
  content: string;
  category: string;
  image: string;
};

const emptyDraft = (): Draft => ({
  title: "",
  excerpt: "",
  content: "",
  category: "Loyalty",
  image: nextCover(null, "Loyalty"),
});

const isPublished = (status: string) => status.toLowerCase() === "published";

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState("articles");

  const signOut = async () => {
    await logout();
    router.refresh();
  };

  const [articles, setArticles] = useState<Article[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [articlesError, setArticlesError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);

  const loadArticles = useCallback(async () => {
    setLoadingArticles(true);
    const result = await listAdminArticles().catch(() => ({
      data: undefined,
      error: "Your session has expired. Reload the page to sign in again.",
    }));
    if (result.error) {
      setArticlesError(result.error);
    } else {
      setArticlesError(null);
      setArticles(result.data ?? []);
    }
    setLoadingArticles(false);
  }, []);

  useEffect(() => {
    loadArticles();
    getBookings()
      .then(setBookings)
      .catch(() => setBookings([]))
      .finally(() => setLoadingBookings(false));
  }, [loadArticles]);

  const stats = useMemo(() => {
    const published = articles.filter((a) => isPublished(a.status)).length;
    return [
      { label: "Published articles", value: published, icon: FileText },
      { label: "Drafts", value: articles.length - published, icon: PenLine },
      {
        label: "Pending bookings",
        value: bookings.filter((b) => b.status !== "Confirmed").length,
        icon: Inbox,
      },
      { label: "Total bookings", value: bookings.length, icon: CalendarCheck },
    ];
  }, [articles, bookings]);

  const startNew = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setEditorVersion((version) => version + 1);
  };

  const startEdit = (article: Article) => {
    setEditingId(article.id);
    setDraft({
      title: article.title,
      excerpt: article.excerpt ?? "",
      content: article.content ?? "",
      category: article.category,
      image: article.image ?? "",
    });
    setEditorVersion((version) => version + 1);
    setTab("articles");
  };

  const save = async (status: "Published" | "Draft") => {
    if (!draft.title.trim()) {
      toast.error("Give the article a title first");
      return;
    }

    const formData = new FormData();
    formData.append("title", draft.title);
    formData.append("excerpt", draft.excerpt);
    formData.append("content", draft.content);
    formData.append("category", draft.category);
    formData.append("image", draft.image);
    formData.append("status", status);

    setSaving(true);
    const result =
      editingId === null ? await createArticle(formData) : await updateArticle(editingId, formData);
    setSaving(false);

    if (result.error || !result.data) {
      toast.error(result.error ?? "Could not save the article");
      return;
    }

    const saved = result.data;
    setArticles((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)]);
    toast.success(
      editingId === null
        ? status === "Published"
          ? "Article published"
          : "Draft saved"
        : "Changes saved"
    );
    startNew();
  };

  const remove = async (article: Article) => {
    if (!window.confirm(`Delete "${article.title}"? This cannot be undone.`)) return;

    const result = await deleteArticle(article.id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    setArticles((prev) => prev.filter((a) => a.id !== article.id));
    if (editingId === article.id) startNew();
    toast.success("Article deleted");
  };

  const navItems = [
    { value: "articles", icon: FileText, label: "Articles" },
    { value: "bookings", icon: CalendarCheck, label: "Bookings" },
    { value: "testimonials", icon: MessageSquareQuote, label: "Testimonials" },
  ];

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto flex max-w-7xl">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-5 lg:flex">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground">
              MN
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-sidebar-foreground">Martin Ngoni</p>
              <p className="text-xs text-sidebar-foreground/60">Administrator</p>
            </div>
          </div>
          <nav className="mt-8 space-y-1 text-sm">
            {navItems.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  tab === item.value
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:text-sidebar-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" /> {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-auto space-y-1 text-sm">
            <Link
              href="/"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground"
            >
              <Home className="h-4 w-4" /> View site
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1 px-5 py-8 sm:px-8">
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:justify-between">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold text-primary">Dashboard</h1>
              <p className="mt-1 text-sm text-muted-foreground">Manage articles and booking requests.</p>
            </div>
            <Button variant="outline" className="shrink-0 lg:hidden" onClick={signOut}>
              <LogOut /> Sign out
            </Button>
          </header>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((m) => (
              <div key={m.label} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{m.label}</span>
                  <m.icon className="h-4 w-4 text-emerald" />
                </div>
                <p className="mt-3 font-display text-2xl font-bold text-primary">{m.value}</p>
              </div>
            ))}
          </div>

          <Tabs value={tab} onValueChange={setTab} className="mt-8">
            <TabsList className="flex h-auto flex-wrap gap-1 bg-secondary p-1">
              {navItems.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="articles" className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft self-start">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                  <h2 className="text-sm font-semibold text-primary">All articles</h2>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{articles.length} total</span>
                    <Button variant="ghost" size="icon" aria-label="Reload articles" onClick={loadArticles}>
                      <RefreshCw />
                    </Button>
                  </div>
                </div>
                {loadingArticles ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">Loading articles…</div>
                ) : articlesError ? (
                  <div className="p-6 text-center text-sm text-destructive">{articlesError}</div>
                ) : articles.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    No articles yet. Write the first one on the right.
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {articles.map((a) => (
                      <li
                        key={a.id}
                        className={`grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-4 px-6 py-4 ${
                          editingId === a.id ? "bg-accent/40" : ""
                        }`}
                      >
                        <img
                          src={a.image || defaultCoverFor(a.slug, a.category)}
                          alt=""
                          className="h-10 w-14 rounded-md object-cover"
                          loading="lazy"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-primary">{a.title}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                            <span>{a.category}</span>
                            <span>{formatDate(a.created_at.slice(0, 10))}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold ${
                                isPublished(a.status)
                                  ? "bg-accent text-accent-foreground"
                                  : "bg-secondary text-muted-foreground"
                              }`}
                            >
                              {isPublished(a.status) ? "Published" : "Draft"}
                            </span>
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button variant="ghost" size="icon" aria-label={`Edit ${a.title}`} onClick={() => startEdit(a)}>
                            <Pencil />
                          </Button>
                          <Button variant="ghost" size="icon" aria-label={`Delete ${a.title}`} onClick={() => remove(a)}>
                            <Trash2 />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="self-start rounded-2xl border border-border bg-card p-6 shadow-soft xl:sticky xl:top-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
                    {editingId === null ? (
                      <>
                        <Plus className="h-4 w-4 text-emerald" /> New article
                      </>
                    ) : (
                      <>
                        <Pencil className="h-4 w-4 text-emerald" /> Editing article
                      </>
                    )}
                  </h2>
                  {editingId !== null && (
                    <Button variant="ghost" size="sm" onClick={startNew}>
                      <X /> Cancel
                    </Button>
                  )}
                </div>
                <div className="mt-5 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="atitle">Title</Label>
                    <Input
                      id="atitle"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      placeholder="Article title"
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="acategory">Category</Label>
                    <select
                      id="acategory"
                      value={draft.category}
                      onChange={(e) => {
                        const category = e.target.value;
                        setDraft({ ...draft, category, image: nextCover(null, category) });
                      }}
                      className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="aexcerpt">Excerpt</Label>
                    <Textarea
                      id="aexcerpt"
                      rows={3}
                      value={draft.excerpt}
                      onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                      placeholder="A short summary shown on article cards"
                      className="resize-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Body</Label>
                    <ArticleEditor
                      key={`${editingId ?? "new"}-${editorVersion}`}
                      initialContent={draft.content}
                      onChange={(content) => setDraft((current) => ({ ...current, content }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Cover image</Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={() => setDraft({ ...draft, image: nextCover(draft.image, draft.category) })}
                      >
                        <Shuffle /> Shuffle
                      </Button>
                    </div>
                    {draft.image && (
                      <img src={draft.image} alt="" className="aspect-16/9 w-full rounded-xl object-cover" />
                    )}
                    <p className="text-xs text-muted-foreground">
                      Stock photo from Unsplash, matched to the category.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" disabled={saving} onClick={() => save("Draft")}>
                      <Save /> {editingId === null ? "Save draft" : "Save as draft"}
                    </Button>
                    <Button variant="hero" className="flex-1" disabled={saving} onClick={() => save("Published")}>
                      {editingId === null ? "Publish" : "Save & publish"}
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="bookings" className="mt-6">
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                {loadingBookings ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">Loading bookings…</div>
                ) : bookings.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">No bookings yet.</div>
                ) : (
                  <ul className="divide-y divide-border">
                    {bookings.map((b) => (
                      <li key={b.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-primary">{b.name}</p>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {b.type} · {b.when}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              b.status === "Confirmed"
                                ? "bg-accent text-accent-foreground"
                                : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            {b.status}
                          </span>
                          {b.status !== "Confirmed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                await updateBookingStatus(b.id, "Confirmed");
                                setBookings((prev) =>
                                  prev.map((x) => (x.id === b.id ? { ...x, status: "Confirmed" } : x))
                                );
                                toast.success(`Confirmed ${b.name}`);
                              }}
                            >
                              Confirm
                            </Button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </TabsContent>

            <TabsContent value="testimonials" className="mt-6">
              <p className="mb-4 text-xs text-muted-foreground">
                Testimonials are read-only here for now. They live in <code>src/content/testimonials.ts</code>.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {testimonials.map((t) => (
                  <div key={t.name} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
                    <p className="truncate text-sm font-semibold text-primary">{t.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{t.role}</p>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      "{t.quote}"
                    </p>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
