import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Clock, Mail, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import PageMeta from "@/components/PageMeta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiGet, apiPost } from "@/lib/api";
import type { ContactMessage, SiteSettings } from "@/lib/types";

const SUBJECTS = ["Dúvida sobre compra", "Sugestão de título", "Parcerias e escolas", "Outro assunto"];

const initialForm = { name: "", email: "", subject: SUBJECTS[0], message: "" };

export default function Contato() {
  const [form, setForm] = useState(initialForm);
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => apiGet<SiteSettings>("/settings"),
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: (body: typeof initialForm) => apiPost<ContactMessage>("/contact", body),
    onSuccess: () => {
      toast.success("Mensagem enviada com carinho!", {
        description: "Responderemos no seu e-mail em até 1 dia útil.",
      });
      setForm(initialForm);
    },
    onError: () => {
      toast.error("Não foi possível enviar agora.", { description: "Verifique os campos e tente novamente em instantes." });
    },
  });

  const whatsappUrl = settings?.whatsapp
    ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`
    : null;

  const submit = () => {
    if (form.name.trim().length < 2 || !form.email.includes("@") || form.message.trim().length < 5) {
      toast.error("Confira os campos", { description: "Preencha nome, um e-mail válido e sua mensagem." });
      return;
    }
    mutation.mutate({ ...form, subject: form.subject || SUBJECTS[0] });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <PageMeta
        title="Contato"
        description="Fale com a equipe da E-book para toda família: WhatsApp, e-mail e formulário — respondemos em até 1 dia útil."
      />
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Contato</p>
        <h1 className="font-heading text-4xl md:text-5xl">Vamos conversar sobre a próxima história.</h1>
        <p className="text-lg text-muted-foreground">
          Dúvidas sobre pedidos, sugestões de títulos, parcerias com escolas — escreva para a gente.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_minmax(0,380px)]">
        <form
          className="space-y-5 rounded-3xl border border-stone-200/80 bg-card p-6 md:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          data-testid="contact-form"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="contato-nome">Seu nome</Label>
              <Input
                id="contato-nome"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Maria Silva"
                data-testid="contact-name-input"
                autoComplete="name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contato-email">Seu e-mail</Label>
              <Input
                id="contato-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="maria@email.com.br"
                data-testid="contact-email-input"
                autoComplete="email"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="contato-assunto">Assunto</Label>
            <Select value={form.subject} onValueChange={(v) => setForm({ ...form, subject: v })}>
              <SelectTrigger id="contato-assunto" data-testid="contact-subject-select">
                <SelectValue>{form.subject}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {SUBJECTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="contato-mensagem">Mensagem</Label>
            <Textarea
              id="contato-mensagem"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Escreva sua mensagem…"
              rows={6}
              data-testid="contact-message-textarea"
            />
          </div>
          <Button type="submit" size="lg" disabled={mutation.isPending} data-testid="contact-submit-button" className="gap-2">
            <Send className="size-4" aria-hidden />
            {mutation.isPending ? "Enviando…" : "Enviar mensagem"}
          </Button>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-stone-200/80 bg-card p-6" data-testid="contact-whatsapp-card">
            <span className="flex size-10 items-center justify-center rounded-xl bg-green-50 text-green-700">
              <MessageCircle className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-heading text-lg font-semibold">WhatsApp</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Atendimento rápido para dúvidas sobre pedidos e presentes.
            </p>
            {whatsappUrl ? (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-testid="contact-whatsapp-link">
                <Button variant="outline" className="mt-4 w-full gap-2 border-green-700 text-green-700 hover:bg-green-50 hover:text-green-700">
                  Abrir conversa no WhatsApp
                </Button>
              </a>
            ) : (
              <Button
                variant="outline"
                className="mt-4 w-full gap-2"
                onClick={() => toast.info("WhatsApp em breve", { description: "Por enquanto, prefira o e-mail — respondemos rápido!" })}
                data-testid="contact-whatsapp-soon-button"
              >
                WhatsApp em breve
              </Button>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200/80 bg-card p-6" data-testid="contact-email-card">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Mail className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-heading text-lg font-semibold">E-mail</h2>
            <p className="mt-1 break-all text-sm text-muted-foreground">
              {settings?.email || "contato@ebookparatodafamilia.com.br"}
            </p>
            <a href={`mailto:${settings?.email || "contato@ebookparatodafamilia.com.br"}`} data-testid="contact-email-link">
              <Button variant="outline" className="mt-4 w-full gap-2">
                Escrever um e-mail
              </Button>
            </a>
          </div>

          <div className="rounded-2xl bg-secondary p-6" data-testid="contact-response-time">
            <span className="flex size-10 items-center justify-center rounded-xl bg-card text-primary">
              <Clock className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-heading text-lg font-semibold">Tempo de resposta</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Respondemos em até 1 dia útil. Dúvidas sobre entrega: confira primeiro as{" "}
              <Link to="/faq" data-testid="contact-faq-link" className="font-medium text-primary hover:underline">
                Perguntas Frequentes
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
