import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { brandingQuery } from "@/lib/queries";
import { logoFileError, type LogoSlot } from "@/lib/branding";
import defaultLogo from "@/assets/logo-encontre-na-rota.png.asset.json";
import { Button } from "./ui/button";

export function AdminBranding() {
  const qc = useQueryClient();
  const { data = [] } = useQuery(brandingQuery);
  const [busy, setBusy] = useState<LogoSlot | null>(null);

  const change = async (slot: LogoSlot, file: File) => {
    const error = logoFileError(file);
    if (error) return toast.error(error);
    setBusy(slot);
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${slot}/${crypto.randomUUID()}.${extension}`;
    const bucket = supabase.storage.from("site-branding");
    const previousPath = data.find((item) => item.slot === slot)?.storage_path;
    let saved = false;
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      const upload = await bucket.upload(path, file, { contentType: file.type });
      if (upload.error) throw upload.error;
      const result = await supabase.from("site_branding").upsert({ slot, url: "", storage_path: path, updated_at: new Date().toISOString() });
      if (result.error) throw result.error;
      saved = true;
      if (previousPath) await bucket.remove([previousPath]);
      await qc.invalidateQueries({ queryKey: ["branding"] });
      toast.success("Logomarca atualizada.");
    } catch {
      if (!saved) await bucket.remove([path]);
      toast.error("Não foi possível trocar a logomarca. Tente novamente.");
    } finally {
      setBusy(null);
    }
  };

  const restore = async (slot: LogoSlot) => {
    if (!confirm("Restaurar a logomarca original?")) return;
    setBusy(slot);
    const previousPath = data.find((item) => item.slot === slot)?.storage_path;
    try {
      const result = await supabase.from("site_branding").delete().eq("slot", slot);
      if (result.error) throw result.error;
      if (previousPath) await supabase.storage.from("site-branding").remove([previousPath]);
      await qc.invalidateQueries({ queryKey: ["branding"] });
      toast.success("Logomarca original restaurada.");
    } catch {
      toast.error("Não foi possível restaurar a logomarca.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      {([{ slot: "header", title: "Logomarca do topo" }, { slot: "footer", title: "Logomarca do rodapé" }] as const).map(({ slot, title }) => {
        const current = data.find((item) => item.slot === slot);
        return (
          <section key={slot} className="min-w-0 space-y-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <div className="flex h-32 items-center justify-center rounded-lg bg-primary px-6">
              <img src={current?.url ?? defaultLogo.url} alt={title} className="max-h-20 max-w-full object-contain" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="accent" disabled={busy !== null}>
                <label className={busy !== null ? "pointer-events-none opacity-50" : "cursor-pointer"}>
                  <Upload /> {busy === slot ? "Salvando..." : "Trocar logomarca"}
                  <input aria-label={title} type="file" accept="image/png,image/webp,image/jpeg" className="sr-only" disabled={busy !== null} onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void change(slot, file);
                  }} />
                </label>
              </Button>
              <Button variant="outline" disabled={busy !== null || !current} onClick={() => restore(slot)}><RotateCcw /> Restaurar original</Button>
            </div>
          </section>
        );
      })}
    </div>
  );
}