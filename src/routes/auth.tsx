import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth";
import { PASSWORD_HINT, passwordError } from "@/lib/password";

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/painel");

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => (typeof s.next === "string" ? { next: s.next } : {}),
  head: () => ({
    meta: [
      { title: "Entrar - Encontre na Rota" },
      { name: "description", content: "Entre ou crie sua conta para cadastrar seu negócio e avaliar estabelecimentos." },
      { property: "og:title", content: "Entrar - Encontre na Rota" },
      { property: "og:description", content: "Acesse sua conta no Encontre na Rota." },
    ],
  }),
  component: Page,
});

function Page() {
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const target = safeNext(next);

  useEffect(() => {
    if (!loading && user) navigate({ to: target, replace: true });
  }, [user, loading, target, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("E-mail ou senha incorretos.");
    } else {
      const pwErr = passwordError(password);
      if (pwErr) { toast.error(pwErr); setBusy(false); return; }
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: `${window.location.origin}${target}`, data: { full_name: name } },
      });
      if (error) toast.error(error.message.includes("registered") ? "Este e-mail já tem conta." : "Não foi possível criar a conta.");
      else toast.success("Conta criada! Confira seu e-mail para confirmar o cadastro.");
    }
    setBusy(false);
  };

  const google = async () => {
    sessionStorage.setItem("authNext", target);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (r.error) toast.error("Não foi possível entrar com Google.");
  };

  useEffect(() => {
    const saved = sessionStorage.getItem("authNext");
    if (saved && user) { sessionStorage.removeItem("authNext"); navigate({ to: safeNext(saved), replace: true }); }
  }, [user, navigate]);

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-bold">{mode === "in" ? "Entrar" : "Criar conta"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Para cadastrar seu negócio ou avaliar estabelecimentos.</p>
        <Button variant="outline" className="mt-6 w-full" onClick={google}>Continuar com Google</Button>
        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />ou<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "up" && <div><Label htmlFor="name">Seu nome</Label><Input id="name" className="h-11" value={name} onChange={(e) => setName(e.target.value)} required /></div>}
          <div><Label htmlFor="email">E-mail</Label><Input id="email" type="email" autoComplete="email" className="h-11" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div><Label htmlFor="pw">Senha</Label><Input id="pw" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} minLength={6} className="h-11" value={password} onChange={(e) => setPassword(e.target.value)} required />{mode === "up" && <p className="mt-1 text-xs text-muted-foreground">{PASSWORD_HINT}</p>}</div>
          <Button type="submit" variant="accent" className="w-full" disabled={busy}>{busy ? "Aguarde..." : mode === "in" ? "Entrar" : "Criar conta"}</Button>
        </form>
        {mode === "in" && (
          <button type="button" className="mt-2 min-h-11 w-full text-sm text-muted-foreground hover:underline" onClick={async () => {
            if (!email) { toast.error("Digite seu e-mail acima primeiro."); return; }
            const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
            if (error) toast.error("Não foi possível enviar o e-mail.");
            else toast.success("Enviamos um link de recuperação para seu e-mail.");
          }}>Esqueci minha senha</button>
        )}
        <button className="mt-4 min-h-11 w-full text-sm font-semibold text-primary hover:underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Não tem conta? Criar conta" : "Já tem conta? Entrar"}
        </button>
      </div>
    </div>
  );
}
