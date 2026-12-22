/** Defense in depth before a public route downloads from the private bucket. */
export function photoPathBelongsToBusiness(path: string, businessId: string): boolean {
  const folders = path.split("/");
  return !path.includes("..") && folders[1] === businessId && folders.length >= 3;
}