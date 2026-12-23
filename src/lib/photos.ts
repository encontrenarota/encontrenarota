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

/** Uploads to the private bucket; views verify access instead of issuing signed URLs. */
export async function uploadBusinessPhoto(userId: string, businessId: string, file: File) {
  const blob = await compressImage(file);
  const path = `${userId}/${businessId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from("business-photos").upload(path, blob, { contentType: "image/webp" });
  if (error) throw new Error("Falha no envio da foto.");
  return { path, url: "" };
}

type PhotoWithPath = { id: string; url: string; storage_path: string | null };

async function privatePhotoRequest(photoId: string, method: "GET" | "DELETE") {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Entre novamente para acessar as fotos.");
  const response = await fetch(`/api/photos/${encodeURIComponent(photoId)}`, {
    method, cache: "no-store", headers: { Authorization: `Bearer ${data.session.access_token}` },
  });
  if (!response.ok) throw new Error("Não foi possível acessar a foto.");
  return response;
}

export async function removeBusinessPhoto(photoId: string) {
  await privatePhotoRequest(photoId, "DELETE");
}

/** Images are fetched with the current session; returned image bytes contain no access token. */
export async function privateBusinessPhotoUrls<T extends { photos: PhotoWithPath[] }>(items: T[]): Promise<T[]> {
  const urls = new Map<string, string>();
  const stored = [...new Map(items.flatMap((item) => item.photos)
    .filter((photo) => photo.storage_path).map((photo) => [photo.id, photo])).values()];
  const load = async (photo: PhotoWithPath) => {
    const response = await privatePhotoRequest(photo.id, "GET");
    const blob = await response.blob();
    const image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Falha ao carregar a foto."));
      reader.readAsDataURL(blob);
    });
    urls.set(photo.id, image);
  };
  // Bound parallelism per panel load; do not share pending requests across users.
  for (let index = 0; index < stored.length; index += 3) {
    await Promise.all(stored.slice(index, index + 3).map(load));
  }
  return items.map((item) => ({
    ...item,
    photos: item.photos.map((photo) => ({
      ...photo,
      url: photo.storage_path ? (urls.get(photo.id) ?? "") : photo.url,
    })),
  }));
}
