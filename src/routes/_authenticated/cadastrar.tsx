import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { BasicFields, emptyForm, toRow, type BusinessFormValues } from "@/components/BusinessForm";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { slugify, onlyDigits } from "@/lib/business";
import { uploadBusinessPhoto } from "@/lib/photos";

export const Route = createFileRoute("/_authenticated/cadastrar")({
  head: () => ({
    meta: [
      { title: "Cadastre seu negócio - Encontre na Rota" },
      { name: "description", content: "Cadastre grátis seu negócio na Rota Ecológica dos Milagres." },
      { property: "og:title", content: "Cadastre seu negócio - Encontre na Rota" },
      { property: "og:description", content: "Apareça para turistas e moradores da Rota dos Milagres." },
    ],
  }),
  component: Page,
});

function Page() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [v, setV] = useState<BusinessFormValues>(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<BusinessFormValues>) => setV((o) => ({ ...o, ...p }));

  const next = () => {
    if (!v.name.trim() || !v.category || !v.city) return toast.error("Preencha nome, categoria e cidade.");
    if (onlyDigits(v.whatsapp).length < 10) return toast.error("Informe o WhatsApp com DDD.");
    setStep(2);
  };

  const finish = async () => {
    if (!file) return toast.error("Envie pelo menos uma foto.");
    setSaving(true);
    try {
      const { data: b, error } = await supabase
        .from("businesses")
        .insert({ ...toRow(v), slug: slugify(v.name), owner_id: user.id })
        .select("id")
        .single();
      if (error || !b) throw new Error("Não foi possível cadastrar.");
      const { url, path } = await uploadBusinessPhoto(user.id, b.id, file);
      await supabase.from("business_photos").insert({ business_id: b.id, url, storage_path: path, position: 0, is_main: true });
      toast.success("Cadastro enviado! Vamos revisar e publicar em breve.");
      navigate({ to: "/painel", search: { id: b.id } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-bold">Cadastre seu negócio</h1>
      <p className="mt-1 text-muted-foreground">Leva 2 minutos. Os outros dados você completa depois no painel.</p>
      <ol className="mt-6 flex gap-2" aria-label="Etapas">
        {["Dados básicos", "Foto"].map((s, i) => (
          <li key={s} className={`flex-1 rounded-full py-2 text-center text-sm font-semibold ${step === i + 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`} aria-current={step === i + 1 ? "step" : undefined}>{i + 1}. {s}</li>
        ))}
      </ol>
      <div className="mt-6 space-y-4 rounded-2xl bg-card p-5 shadow-sm">
        {step === 1 ? (
          <>
            <BasicFields v={v} set={set} />
            <Button variant="accent" className="w-full" onClick={next}>Continuar</Button>
          </>
        ) : (
          <>
            <label htmlFor="photo" className="flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-input bg-muted text-center text-muted-foreground">
              {preview ? <img src={preview} alt="Prévia da foto" className="h-full w-full object-cover" /> : (<><ImagePlus className="size-10" /><span className="font-semibold">Toque para escolher uma foto</span><span className="text-xs">Use fotos horizontais, bem iluminadas</span></>)}
            </label>
            <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)}>Voltar</Button>
              <Button variant="accent" className="flex-1" onClick={finish} disabled={saving}>{saving ? "Enviando..." : "Enviar cadastro"}</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
