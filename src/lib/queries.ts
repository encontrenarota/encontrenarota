import { queryOptions } from "@tanstack/react-query";
import { listBusinesses, getBusinessBySlug } from "./public.functions";
import { supabase } from "@/integrations/supabase/client";

export const businessesQuery = queryOptions({
  queryKey: ["businesses"],
  queryFn: () => listBusinesses(),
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
