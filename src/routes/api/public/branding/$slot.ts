import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { publicClient } from "@/lib/public.functions";

export const Route = createFileRoute("/api/public/branding/$slot")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const parsed = z.object({ slot: z.enum(["header", "footer"]) }).safeParse(params);
        if (!parsed.success) return new Response("Not found", { status: 404 });

        // Resolve the current row on every request so replaced artwork disappears immediately.
        const { data, error } = await publicClient()
          .from("site_branding")
          .select("storage_path")
          .eq("slot", parsed.data.slot)
          .maybeSingle();
        if (error) {
          console.error(error);
          return new Response("Unavailable", { status: 503 });
        }
        if (!data?.storage_path) return new Response("Not found", { status: 404 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: file, error: downloadError } = await supabaseAdmin.storage
          .from("site-branding")
          .download(data.storage_path);
        if (downloadError || !file) return new Response("Not found", { status: 404 });

        return new Response(file, {
          headers: {
            "Content-Type": file.type || "application/octet-stream",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
