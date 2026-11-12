import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { subcategoriesQuery } from "@/lib/queries";
import { slugify } from "@/lib/business";
import { CATEGORIES, CITIES } from "@/lib/constants";
import { buildRows, parseCsv, CSV_TEMPLATE, type ImportRow } from "@/lib/csv-import";

export function AdminImport() {
  const { user } = useAuth();
  const { data: subs = [] } = useQuery(subcategoriesQuery);
  const qc = useQueryClient();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [busy, setBusy] = useState(false);

  async function onFile(f?: File) {
    if (!f) return;
    const buf = await f.arrayBuffer();
    let text = new TextDecoder("utf-8").decode(buf);
    if (text.includes("\uFFFD")) text = new TextDecoder("windows-1252").decode(buf);
    setRows(buildRows(parseCsv(text), subs as { category: string; slug: string; name: string }[]));
  }

  function template() {
    const url = URL.createObjectURL(new Blob(["\uFEFF" + CSV_TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "modelo-estabelecimentos.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const valid = rows.filter((r) => !r.errors.length);

  async function save() {
    if (!user || !valid.length) return;
    setBusy(true);
    let ok = 0;
    for (const r of valid) {
      const slug = `${slugify(r.data.name!)}-${Math.random().toString(36).slice(2, 6)}`;
      const { data: b, error } = await supabase.from("businesses")
        .insert({ ...(r.data as Record<string, string | null>), slug, owner_id: user.id, status: "publicado" } as never).select("id").single();
      if (error || !b) continue;
      await supabase.from("businesses").update({ status: "publicado", plan: r.data.plan! }).eq("id", b.id);
      ok++;
    }
    setBusy(false);
    toast.success(`${ok} estabelecimento(s) importado(s) e publicado(s).`);
    if (ok < valid.length) toast.error(`${valid.length - ok} não puderam ser salvos.`);
    setRows([]);
    qc.invalidateQueries();
  }

  return (
    <div className="space-y-4 rounded-2xl bg-card p-4 shadow-sm">
      <p className="text-sm text-muted-foreground">Envie uma planilha CSV (separada por ; ou ,). Colunas: nome, categoria, subcategoria, cidade, endereco, whatsapp, telefone, email, instagram, site, descricao, plano. Categoria e cidade usam os nomes do site; plano: Gratuito, Padrão ou Destaque. Os estabelecimentos são publicados na hora e podem receber fotos depois em "Editar".</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={template}>Baixar modelo</Button>
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
          Escolher planilha
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      <details className="rounded-xl border p-3 text-sm">
        <summary className="cursor-pointer font-medium">Ver categorias, subcategorias e cidades aceitas</summary>
        <ul className="mt-2 space-y-1">
          {CATEGORIES.map((c) => {
            const s = (subs as { category: string; name: string }[]).filter((x) => x.category === c.slug);
            return <li key={c.slug}><strong>{c.pt}</strong>{s.length ? `: ${s.map((x) => x.name).join(", ")}` : ""}</li>;
          })}
        </ul>
        <p className="mt-2 text-muted-foreground">Cidades: {CITIES.map((c) => c.name).join(", ")}. Também aceita nomes comuns como "Depósito de Bebidas", "Pousada", "Restaurante", "Pizzaria", "Barbearia", "Farmácia" ou "Milagres".</p>
      </details>
      {rows.length > 0 && (
        <>
          <p className="text-sm">{valid.length} de {rows.length} linha(s) prontas para importar.</p>
          <div className="max-h-96 overflow-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left"><th className="p-2">Linha</th><th className="p-2">Nome</th><th className="p-2">Categoria</th><th className="p-2">Cidade</th><th className="p-2">Situação</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.line} className="border-b last:border-0">
                  <td className="p-2">{r.line}</td><td className="p-2">{r.data.name}</td><td className="p-2">{r.data.category}</td><td className="p-2">{r.data.city}</td>
                  <td className={`p-2 ${r.errors.length ? "text-destructive" : "text-primary"}`}>{r.errors.length ? r.errors.join(", ") : "OK"}</td>
                </tr>))}</tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <Button onClick={save} disabled={busy || !valid.length}>{busy ? "Importando..." : `Importar ${valid.length}`}</Button>
            <Button variant="outline" onClick={() => setRows([])}>Cancelar</Button>
          </div>
        </>
      )}
    </div>
  );
}
