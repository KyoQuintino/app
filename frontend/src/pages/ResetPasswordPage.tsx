import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiPost, ApiError } from "@/lib/api";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [email, setEmail] = useState("markyoquintino@gmail.com");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function requestReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      await apiPost("/admin-auth/password-reset/request", { email });
      setSent(true);
    } catch {
      setError("Não foi possível solicitar a recuperação agora. Tente novamente.");
    } finally { setLoading(false); }
  }

  async function confirmReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (password !== confirmation) { setError("As senhas não coincidem."); return; }
    setLoading(true);
    try {
      await apiPost("/admin-auth/password-reset/confirm", { token, password });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 400
        ? "O link expirou ou é inválido, ou a senha não atende aos requisitos."
        : "Não foi possível atualizar a senha. Tente novamente.");
    } finally { setLoading(false); }
  }

  return <main className="flex min-h-svh items-center justify-center bg-background p-6">
    <section className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-7 shadow-sm">
      <div><h1 className="font-heading text-2xl font-semibold">{token ? "Criar nova senha" : "Esqueci minha senha"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{token ? "Escolha uma senha nova para o painel administrativo." : "Informe o e-mail administrativo para receber um link de recuperação."}</p></div>
      {done ? <p role="status" className="text-sm text-green-700">Senha atualizada. Você já pode entrar no painel.</p>
        : token ? <form onSubmit={confirmReset} className="space-y-4">
          <div className="space-y-2"><label htmlFor="new-password" className="text-sm font-medium">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 text-sm" /></div>
          <div className="space-y-2"><label htmlFor="confirm-password" className="text-sm font-medium">Confirmar senha</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} required value={confirmation} onChange={e=>setConfirmation(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 text-sm" /></div>
          <p className="text-xs text-muted-foreground">Use pelo menos 12 caracteres.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={loading} className="h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60">{loading ? "Salvando…" : "Atualizar senha"}</button>
        </form> : sent ? <p role="status" className="text-sm text-muted-foreground">Se o endereço estiver autorizado, você receberá as instruções por e-mail. Verifique também o spam.</p>
          : <form onSubmit={requestReset} className="space-y-4">
            <div className="space-y-2"><label htmlFor="reset-email" className="text-sm font-medium">E-mail</label><input id="reset-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 text-sm" /></div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <button disabled={loading} className="h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60">{loading ? "Enviando…" : "Enviar link de recuperação"}</button>
          </form>}
      <Link to="/sign-in" className="block text-center text-sm text-muted-foreground hover:underline">Voltar ao login</Link>
    </section>
  </main>;
}
