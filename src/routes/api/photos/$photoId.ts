import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/photos/$photoId")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.string().uuid().safeParse(params.photoId).success) return new Response("Not found", { status: 404 });
        const { handlePrivatePhoto } = await import("@/lib/private-photos.server");
        return handlePrivatePhoto(request, params.photoId, "GET");
      },
      DELETE: async ({ request, params }) => {
        if (!z.string().uuid().safeParse(params.photoId).success) return new Response("Not found", { status: 404 });
        const { handlePrivatePhoto } = await import("@/lib/private-photos.server");
        return handlePrivatePhoto(request, params.photoId, "DELETE");
      },
    },
  },
});