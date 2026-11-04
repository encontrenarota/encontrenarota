import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { PASSWORD_HINT, passwordError } from "@/lib/password";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha - Encontre na Rota" },
      { name: "description", content: "Defina uma nova senha para sua conta no Encontre na Rota." },
      { property: "og:title", content: "Nova senha - Encontre na Rota" },
      { property: "og:description", content: "Recupere o acesso à sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const pwErr = passwordError(pw);
    if (pwErr) { toast.error(pwErr); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) toast.error("Link inválido ou expirado. Peça um novo.");
    else { toast.success("Senha alterada!"); navigate({ to: "/painel" }); }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form onSubmit={submit} className="space-y-3 rounded-2xl bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Definir nova senha</h1>
        <div><Label htmlFor="pw">Nova senha</Label><Input id="pw" type="password" autoComplete="new-password" className="h-11" value={pw} onChange={(e) => setPw(e.target.value)} required /><p className="mt-1 text-xs text-muted-foreground">{PASSWORD_HINT}</p></div>
        <Button type="submit" variant="accent" className="w-full" disabled={busy}>{busy ? "Aguarde..." : "Salvar senha"}</Button>
      </form>
    </div>
  );
}
