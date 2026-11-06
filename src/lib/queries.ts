import { queryOptions } from "@tanstack/react-query";
import { listBusinesses, getBusinessBySlug, getBranding } from "./public.functions";
import { supabase } from "@/integrations/supabase/client";

export const businessesQuery = queryOptions({
  queryKey: ["businesses"],
  queryFn: () => listBusinesses(),
  staleTime: 60_000,
});

export const brandingQuery = queryOptions({
  queryKey: ["branding"],
  queryFn: () => getBranding(),
  staleTime: 60_000,
});

export const businessQuery = (slug: string) =>
  queryOptions({
    queryKey: ["business", slug],
    queryFn: () => getBusinessBySlug({ data: { slug } }),
  });

export async function logEvent(businessId: string, kind: "view" | "whatsapp" | "phone" | "website" | "instagram") {
  try {
    await supabase.from("business_events").insert({ business_id: businessId, kind });
  } catch {
    /* ignore */
  }
}

import { listSubcategories, getSitePage, type Sub } from "./public.functions";
import { useQuery } from "@tanstack/react-query";

export const subcategoriesQuery = queryOptions({
  queryKey: ["subcategories"],
  queryFn: () => listSubcategories(),
  staleTime: 60_000,
});

export const sitePageQuery = (slug: string) =>
  queryOptions({ queryKey: ["site_page", slug], queryFn: () => getSitePage({ data: { slug } }) });

export type SubMap = Record<string, { slug: string; pt: string }[]>;
export function groupSubs(list: Sub[]): SubMap {
  const m: SubMap = {};
  for (const s of list) (m[s.category] ??= []).push({ slug: s.slug, pt: s.name });
  return m;
}
/** Subcategories grouped by category slug (empty until loaded). */
export function useSubs(): SubMap {
  const { data = [] } = useQuery(subcategoriesQuery);
  return groupSubs(data);
}
export const findSub = (m: SubMap, cat?: string | null, sub?: string | null) =>
  (cat ? m[cat] : undefined)?.find((s) => s.slug === sub);
