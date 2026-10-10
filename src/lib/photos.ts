import { supabase } from "@/integrations/supabase/client";

const MAX_DIM = 1600;
const MAX_BYTES = 5 * 1024 * 1024;
export const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export async function compressImage(file: File): Promise<Blob> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Formato não aceito. Use JPG, PNG ou WEBP.");
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIM / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  let q = 0.85;
  let blob: Blob | null = null;
  do {
    blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
    q -= 0.15;
  } while (blob && blob.size > MAX_BYTES && q > 0.3);
  if (!blob || blob.size > MAX_BYTES) throw new Error("Imagem muito grande (máx. 5 MB).");
  return blob;
}

/** Uploads to the private bucket and returns a long-lived signed URL. */
export async function uploadBusinessPhoto(userId: string, businessId: string, file: File) {
  const blob = await compressImage(file);
  const path = `${userId}/${businessId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from("business-photos").upload(path, blob, { contentType: "image/webp" });
  if (error) throw new Error("Falha no envio da foto.");
  const { data, error: e2 } = await supabase.storage.from("business-photos").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (e2 || !data) throw new Error("Falha ao gerar link da foto.");
  return { path, url: data.signedUrl };
}
