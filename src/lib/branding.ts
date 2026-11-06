export type LogoSlot = "header" | "footer";

export function logoFileError(file: { type: string; size: number }) {
  if (!["image/png", "image/webp", "image/jpeg"].includes(file.type)) return "Use uma imagem PNG, WEBP ou JPG.";
  if (file.size > 5 * 1024 * 1024) return "A imagem deve ter no máximo 5 MB.";
  if (file.size === 0) return "A imagem está vazia.";
  return null;
}