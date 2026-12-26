import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpenText, Loader2 } from "lucide-react";
import { apiPost, ApiError } from "@/lib/api";

export default function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("markyoquintino@gmail.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiPost("/admin-auth/login", { email, password });
      navigate("/painel", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 503
        ? "O acesso ainda não foi configurado no servidor."
        : "E-mail ou senha incorretos. Confira os dados e tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-svh bg-background">
      <div className="hidden flex-1 flex-col justify-between bg-[#1C1917] p-12 text-[#FAF7F2] lg:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><BookOpenText className="size-5" /></span>
          <span className="font-heading text-lg font-semibold">E-book para toda família</span>
        </Link>
        <div className="space-y-4">
          <h1 className="font-heading text-4xl leading-snug">Acesso administrativo.</h1>
          <p className="max-w-md text-white/70">Entre para gerenciar o catálogo, as mensagens e as configurações da loja.</p>
        </div>
        <p className="text-xs text-white/50">Área restrita ao administrador.</p>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-7 shadow-sm">
          <div><h2 className="font-heading text-2xl font-semibold">Entrar no painel</h2><p className="mt-1 text-sm text-muted-foreground">Use suas credenciais administrativas.</p></div>
          <div className="space-y-2"><label htmlFor="admin-email" className="text-sm font-medium">E-mail</label><input id="admin-email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 text-sm" /></div>
          <div className="space-y-2"><label htmlFor="admin-password" className="text-sm font-medium">Senha</label><input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 text-sm" /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button type="submit" disabled={loading} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60">{loading && <Loader2 className="size-4 animate-spin" />}{loading ? "Verificando…" : "Entrar"}</button>
          <Link to="/reset-password" className="block text-right text-sm text-primary hover:underline">Esqueci minha senha</Link>
          <Link to="/" className="block text-center text-sm text-muted-foreground hover:underline">Voltar à loja</Link>
        </form>
      </div>
    </div>
  );
}
