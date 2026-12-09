import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { BookOpenText, HeartHandshake, Instagram, Mail, Send, ShieldCheck, Zap } from "lucide-react";
import { toast } from "sonner";
import { apiPost } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NAV_LINKS } from "@/components/layout/Header";

const SITE_LINKS = [
  { to: "/sobre", label: "Sobre" },
  { to: "/galeria", label: "Galeria" },
  { to: "/depoimentos", label: "Depoimentos" },
  { to: "/videos", label: "Vídeos" },
  { to: "/faq", label: "Perguntas Frequentes" },
  { to: "/painel", label: "Painel" },
];

const SEALS = [
  { icon: ShieldCheck, label: "Pagamento seguro via Hotmart" },
  { icon: Zap, label: "Acesso imediato por e-mail" },
  { icon: HeartHandshake, label: "Garantia incondicional de 7 dias" },
];

export default function Footer() {
  const [email, setEmail] = useState("");

  const subscribeMutation = useMutation({
    mutationFn: (value: string) =>
      apiPost<{ status: string; message: string }>("/newsletter/subscribe", { email: value }),
    onSuccess: (data) => {
      setEmail("");
      toast.success("Inscrição registrada!", {
        description:
          data.status === "pending"
            ? "Confirme a inscrição pelo e-mail que você vai receber."
            : "Você receberá as dicas de leitura em família no seu e-mail.",
      });
    },
    onError: () => {
      toast.error("Não foi possível inscrever agora.", {
        description: "Tente novamente em instantes.",
      });
    },
  });

  const subscribe = () => {
    if (!email.includes("@")) {
      toast.error("Digite um e-mail válido para receber as dicas de leitura.");
      return;
    }
    subscribeMutation.mutate(email);
  };

  return (
    <footer className="bg-[#1C1917] text-[#FAF7F2]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <BookOpenText className="size-5" aria-hidden />
              </span>
              <span className="font-heading text-lg font-semibold">E-book para toda família</span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-white/70">
              Uma livraria digital feita para aproximar gerações. Histórias escolhidas com carinho para serem lidas
              em voz alta, em dupla ou em silêncio — juntos.
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white/90">Navegação</h3>
            <ul className="mt-4 space-y-2.5">
              {NAV_LINKS.slice(0, 4).map((l) => (
                <li key={l.to}>
                  <Link to={l.to} data-testid={`footer-link-${l.label.toLowerCase()}`} className="text-sm text-white/70 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white/90">
              Institucional
            </h3>
            <ul className="mt-4 space-y-2.5">
              {SITE_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} data-testid={`footer-link-${l.label.toLowerCase().replace(/\s+/g, "-")}`} className="text-sm text-white/70 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5">
            <div>
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white/90">
                Dicas de leitura em família
              </h3>
              <p className="mt-3 text-sm text-white/70">
                Uma ideia de história e um ritual de leitura por semana, direto no seu e-mail.
              </p>
              <div className="mt-3 flex gap-2">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com.br"
                  data-testid="newsletter-input"
                  className="border-white/20 bg-white/10 text-white placeholder:text-white/40"
                  onKeyDown={(e) => e.key === "Enter" && subscribe()}
                />
                <Button size="icon" onClick={subscribe} disabled={subscribeMutation.isPending} data-testid="newsletter-submit-button" aria-label="Assinar boletim">
                  <Send className="size-4" />
                </Button>
              </div>
            </div>
            <ul className="space-y-2 text-sm text-white/70">
              <li className="flex items-center gap-2">
                <Mail className="size-4 text-white/50" aria-hidden />
                contato@ebookparatodafamilia.com.br
              </li>
              <li className="flex items-center gap-2">
                <Instagram className="size-4 text-white/50" aria-hidden />
                @ebookparatodafamilia
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/10 pt-8">
          {SEALS.map(({ icon: Icon, label }) => (
            <span key={label} className="inline-flex items-center gap-2 text-xs text-white/70">
              <Icon className="size-4 text-green-400" aria-hidden />
              {label}
            </span>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-white/50">
          © {new Date().getFullYear()} E-book para toda família. Todos os direitos reservados. Feito com carinho para
          leitores brasileiros.
        </p>
      </div>
    </footer>
  );
}
