import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { photoPathBelongsToBusiness } from "./photo-access";

/** Verify the session and current ownership on every request; never issue bearer image links. */
export async function handlePrivatePhoto(request: Request, photoId: string, method: "GET" | "DELETE") {
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });
  const token = authorization.slice(7);
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization }, fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data: auth, error: authError } = await client.auth.getUser(token);
  if (authError || !auth.user) return new Response("Unauthorized", { status: 401 });
  const { data: photo, error } = await client.from("business_photos")
    .select("id,business_id,storage_path").eq("id", photoId).maybeSingle();
  if (error) return new Response("Unavailable", { status: 503 });
  if (!photo) return new Response("Not found", { status: 404 });
  const { data: business } = await client.from("businesses")
    .select("owner_id").eq("id", photo.business_id).maybeSingle();
  if (business?.owner_id !== auth.user.id) {
    const { data: isAdmin, error: roleError } = await client.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
    if (roleError || isAdmin !== true) return new Response("Not found", { status: 404 });
  }
  if (photo.storage_path && !photoPathBelongsToBusiness(photo.storage_path, photo.business_id)) {
    return new Response("Not found", { status: 404 });
  }
  // Only now may the privileged storage client be used.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  if (method === "DELETE") {
    const result = await client.from("business_photos").delete().eq("id", photo.id).select("id");
    if (result.error) return new Response("Unavailable", { status: 503 });
    if (!result.data?.length) return new Response("Not found", { status: 404 });
    if (photo.storage_path) {
      const removal = await supabaseAdmin.storage.from("business-photos").remove([photo.storage_path]);
      if (removal.error) return new Response("Unavailable", { status: 503 });
    }
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }
  if (!photo.storage_path) return new Response("Not found", { status: 404 });
  const { data: file, error: downloadError } = await supabaseAdmin.storage.from("business-photos").download(photo.storage_path);
  if (downloadError || !file) return new Response("Not found", { status: 404 });
  return new Response(file, { headers: {
    "Content-Type": file.type || "image/webp",
    "Cache-Control": "private, no-store",
    "Vary": "Authorization",
    "X-Content-Type-Options": "nosniff",
  } });
}