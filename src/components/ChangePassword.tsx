import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_HINT, passwordError } from "@/lib/password";

export function ChangePassword() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = passwordError(pw);
    if (err) return toast.error(err);
    if (pw !== pw2) return toast.error("As senhas não conferem.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) toast.error("Não foi possível alterar a senha.");
    else { toast.success("Senha alterada!"); setPw(""); setPw2(""); }
  };
  return (
    <form onSubmit={submit} className="max-w-md space-y-3 rounded-2xl bg-card p-6 shadow-sm">
      <h2 className="text-xl font-bold">Alterar senha</h2>
      <p className="text-sm text-muted-foreground">{PASSWORD_HINT}</p>
      <div><Label htmlFor="npw">Nova senha</Label><Input id="npw" type="password" autoComplete="new-password" className="h-11" value={pw} onChange={(e) => setPw(e.target.value)} required /></div>
      <div><Label htmlFor="npw2">Confirmar nova senha</Label><Input id="npw2" type="password" autoComplete="new-password" className="h-11" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></div>
      <Button type="submit" variant="accent" disabled={busy}>{busy ? "Aguarde..." : "Salvar nova senha"}</Button>
    </form>
  );
}
