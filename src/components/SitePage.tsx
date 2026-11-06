import { useSuspenseQuery } from "@tanstack/react-query";
import { sitePageQuery } from "@/lib/queries";

export function SitePage({ slug, fallbackTitle }: { slug: string; fallbackTitle: string }) {
  const { data } = useSuspenseQuery(sitePageQuery(slug));
  const paras = (data?.body ?? "").split(/\n\s*\n/).filter(Boolean);
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-10">
      <h1 className="text-3xl font-bold">{data?.title || fallbackTitle}</h1>
      {paras.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
    </article>
  );
}
