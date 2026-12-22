import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { publicClient } from "@/lib/public.functions";
import { photoPathBelongsToBusiness } from "@/lib/photo-access";

export const Route = createFileRoute("/api/public/photos/$photoId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const parsed = z.object({ photoId: z.string().uuid() }).safeParse(params);
        if (!parsed.success) return new Response("Not found", { status: 404 });

        // The public table policy returns this row only while its business is published.
        const { data, error } = await publicClient()
          .from("business_photos")
          .select("storage_path,business_id")
          .eq("id", parsed.data.photoId)
          .maybeSingle();
        if (error) {
          console.error(error);
          return new Response("Unavailable", { status: 503 });
        }
        if (!data?.storage_path || !photoPathBelongsToBusiness(data.storage_path, data.business_id)) {
          return new Response("Not found", { status: 404 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: file, error: downloadError } = await supabaseAdmin.storage
          .from("business-photos")
          .download(data.storage_path);
        if (downloadError || !file) return new Response("Not found", { status: 404 });

        return new Response(file, {
          headers: {
            "Content-Type": file.type || "image/webp",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
