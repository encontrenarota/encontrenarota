import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { subcategoriesQuery, sitePageQuery } from "@/lib/queries";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const GROUPS = [{ id: "servicos", name: "Serviços" }, { id: "comercio", name: "Comércio em Geral" }];

export function AdminSubcategories() {
  const qc = useQueryClient();
  const { data = [] } = useQuery(subcategoriesQuery);
  const [names, setNames] = useState<Record<string, string>>({});
  const refresh = () => qc.invalidateQueries({ queryKey: ["subcategories"] });
  const add = async (cat: string) => {
    const name = (names[cat] ?? "").trim();
    if (!name) return;
    const pos = Math.max(0, ...data.filter((s) => s.category === cat && s.slug !== "outros").map((s) => s.position)) + 1;
    const { error } = await supabase.from("subcategories").insert({ category: cat, name, slug: slugify(name), position: pos });
    if (error) return toast.error(error.code === "23505" ? "Essa subcategoria já existe." : "Não foi possível criar.");
    setNames({ ...names, [cat]: "" });
    toast.success("Subcategoria criada.");
    refresh();
  };
  const remove = async (id: string, name: string) => {
    if (!confirm(`Excluir a subcategoria "${name}"?`)) return;
    const { error } = await supabase.from("subcategories").delete().eq("id", id);
    if (error) return toast.error("Não foi possível excluir.");
    toast.success("Subcategoria excluída.");
    refresh();
  };
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {GROUPS.map((g) => (
        <section key={g.id} className="rounded-2xl bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold">{g.name}</h2>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(g.id); }}>
            <Input aria-label={`Nova subcategoria de ${g.name}`} className="h-11" placeholder="Nova subcategoria" value={names[g.id] ?? ""} onChange={(e) => setNames({ ...names, [g.id]: e.target.value })} maxLength={60} />
            <Button type="submit" variant="accent">Criar</Button>
          </form>
          <ul className="mt-4 divide-y">
            {data.filter((s) => s.category === g.id).map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2">
                <span>{s.name}</span>
                <Button variant="ghost" size="icon" aria-label={`Excluir ${s.name}`} onClick={() => remove(s.id, s.name)}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function AdminPages() {
  return (
    <div className="space-y-6">
      <PageEditor slug="termos" />
      <PageEditor slug="privacidade" />
    </div>
  );
}

function PageEditor({ slug }: { slug: string }) {
  const qc = useQueryClient();
  const { data } = useQuery(sitePageQuery(slug));
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) { setTitle(data.title); setBody(data.body); } }, [data]);
  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("site_pages").update({ title, body, updated_at: new Date().toISOString() }).eq("slug", slug);
    setSaving(false);
    if (error) return toast.error("Não foi possível salvar.");
    toast.success("Página salva.");
    qc.invalidateQueries({ queryKey: ["site_page", slug] });
  };
  return (
    <section className="space-y-3 rounded-2xl bg-card p-5 shadow-sm">
      <div><Label htmlFor={`t-${slug}`}>Título</Label><Input id={`t-${slug}`} className="h-11" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div>
        <Label htmlFor={`b-${slug}`}>Texto</Label>
        <Textarea id={`b-${slug}`} rows={12} value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="mt-1 text-xs text-muted-foreground">Deixe uma linha em branco para separar parágrafos.</p>
      </div>
      <div className="flex gap-2">
        <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        <Button asChild variant="outline"><a href={`/${slug}`} target="_blank" rel="noreferrer">Ver página</a></Button>
      </div>
    </section>
  );
}
