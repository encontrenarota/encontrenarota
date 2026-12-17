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

/** Uploads to the private bucket. Public and owner views issue their own short-lived URLs. */
export async function uploadBusinessPhoto(userId: string, businessId: string, file: File) {
  const blob = await compressImage(file);
  const path = `${userId}/${businessId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from("business-photos").upload(path, blob, { contentType: "image/webp" });
  if (error) throw new Error("Falha no envio da foto.");
  return { path, url: "" };
}

type PhotoWithPath = { url: string; storage_path: string | null };

/** Refreshes photos visible to an owner/admin; stored URLs are never trusted. */
export async function signedBusinessPhotoUrls<T extends { photos: PhotoWithPath[] }>(items: T[]): Promise<T[]> {
  const paths = items.flatMap((item) => item.photos.map((p) => p.storage_path).filter((path): path is string => !!path));
  if (!paths.length) return items;
  const { data, error } = await supabase.storage.from("business-photos").createSignedUrls(paths, 60 * 5);
  if (error) throw new Error("Falha ao carregar as fotos.");
  const urls = new Map<string, string>();
  for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  return items.map((item) => ({
    ...item,
    photos: item.photos.map((photo) => ({
      ...photo,
      url: photo.storage_path ? (urls.get(photo.storage_path) ?? "") : photo.url,
    })),
  }));
}
