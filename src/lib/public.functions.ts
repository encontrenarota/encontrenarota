import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { Business } from "./business";

export function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const shim: typeof fetch = (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: shim },
  });
}

const SELECT =
  "id,slug,name,category,subcategory,description,city,address,maps_url,lat,lng,whatsapp,phone,email,website,instagram,hours,price_range,payments,google_reviews_url,plan,verified,status,rejection_reason,created_at,photos:business_photos(id,url,storage_path,position,is_main),reviews(rating)";

type Row = Omit<Business, "rating" | "reviewCount"> & { reviews: { rating: number }[] };

function toBusiness(r: Row): Business {
  const { reviews, ...rest } = r;
  const count = reviews?.length ?? 0;
  const avg = count ? reviews.reduce((s, x) => s + x.rating, 0) / count : 0;
  return { ...rest, hours: (rest.hours ?? {}) as Business["hours"], rating: avg, reviewCount: count };
}

type Sb = ReturnType<typeof publicClient>;
type P = { id: string; url: string; storage_path?: string | null; position: number; is_main: boolean };

/** Replaces stored long-lived links with short-lived ones so unpublishing revokes access quickly. */
async function freshPhotoUrls<T extends { photos: P[] }>(sb: Sb, items: T[]): Promise<T[]> {
  const paths = items.flatMap((b) => b.photos.map((p) => p.storage_path).filter((x): x is string => !!x));
  const map = new Map<string, string>();
  if (paths.length) {
    const { data } = await sb.storage.from("business-photos").createSignedUrls(paths, 60 * 60 * 6);
    for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  }
  return items.map((b) => ({
    ...b,
    photos: b.photos.map(({ storage_path, ...p }) => ({ ...p, url: storage_path ? (map.get(storage_path) ?? "") : p.url })).filter((p) => p.url),
  }));
}

export const listBusinesses = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb
    .from("businesses")
    .select(SELECT)
    .eq("status", "publicado")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return freshPhotoUrls(sb, (data as unknown as Row[]).map(toBusiness));
});

export const getBusinessBySlug = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: row, error } = await sb.from("businesses").select(SELECT).eq("slug", data.slug).eq("status", "publicado").maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return null;
    const [b] = await freshPhotoUrls(sb, [toBusiness(row as unknown as Row)]);
    const { data: reviews } = await sb
      .from("reviews")
      .select("id,author_name,rating,comment,created_at,user_id,reply:review_replies(body,updated_at)")
      .eq("business_id", b.id)
      .order("created_at", { ascending: false });
    return {
      business: b,
      reviews: (reviews ?? []).map((r) => ({
        ...r,
        reply: Array.isArray(r.reply) ? (r.reply[0] ?? null) : (r.reply ?? null),
      })),
    };
  });

export type Sub = { id: string; category: string; slug: string; name: string; position: number };

export const listSubcategories = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient().from("subcategories").select("id,category,slug,name,position").order("position").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Sub[];
});

export const getSitePage = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().max(40) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row } = await publicClient().from("site_pages").select("slug,title,body,updated_at").eq("slug", data.slug).maybeSingle();
    return row;
  });

export const getBranding = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient().from("site_branding").select("slot,url");
  if (error) throw new Error(error.message);
  return data ?? [];
});
