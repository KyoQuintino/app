import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router-dom";
import { BookOpen, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { brl } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ChatEntry, Ebook } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CheckoutButton from "@/components/CheckoutButton";
import { PUBLIC_EBOOKS } from "@/lib/publicCatalog";

const STORAGE_KEY = "assistente-leitura-historico";
const SUGGESTIONS = [
  "Quero um livro para crianças",
  "Sugestões para ler em família",
  "Quais são os livros cristãos?",
  "Como faço para comprar?",
];

function findRecommendations(message: string): Ebook[] {
  const normalized = message.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const terms = normalized.split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  const scored = PUBLIC_EBOOKS.map((book) => {
    const haystack = [book.title, book.author, book.category, book.description, book.synopsis]
      .join(" ").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const score = terms.reduce((total, term) => total + (haystack.includes(term) ? (book.title.toLowerCase().includes(term) ? 3 : 1) : 0), 0);
    return { book, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map(({ book }) => book);
}

function buildAnswer(message: string, recs: Ebook[]): string {
  const text = message.toLocaleLowerCase("pt-BR");
  if (/compr|pag|checkout|cartao|cartão|pix/.test(text)) {
    return "Para comprar, escolha um e-book e toque em “Comprar”. Você será direcionado ao checkout indicado na página do livro. Confira as condições e as instruções de entrega exibidas pelo vendedor antes de concluir o pedido.";
  }
  if (/receb|entreg|baix|email|e-mail|download/.test(text)) {
    return "Após concluir a compra, confira o e-mail informado no checkout e também a caixa de spam. As instruções de acesso e entrega são apresentadas pela plataforma responsável pelo pagamento.";
  }
  if (/contato|atend|equipe|humano|whatsapp/.test(text)) {
    return "Se precisar de atendimento da equipe, acesse a página Contato pelo menu do site. Lá você encontra os canais disponíveis.";
  }
  if (recs.length) {
    return "Encontrei estas opções no catálogo que podem combinar com o que você procura. Veja as sugestões abaixo e toque em “Ver detalhes” para conhecer cada e-book.";
  }
  if (/infantil|crian|filh|idade|anos|beb[eê]/.test(text)) {
    return "Posso ajudar a encontrar uma leitura para a idade e o interesse da criança. Conte um pouco mais sobre a faixa etária ou o tema que procura, como histórias, oração, valores ou aventuras.";
  }
  return "Sou o Assistente de Leitura Familiar. Posso ajudar a explorar os e-books do catálogo, sugerir leituras por tema e orientar sobre compra e acesso. Experimente perguntar pelo assunto ou título de um livro.";
}

function loadHistory(): ChatEntry[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? (JSON.parse(value) as ChatEntry[]).slice(-30) : [];
  } catch {
    return [];
  }
}

// Assistente local: usa o catálogo público do próprio site e não depende de API ou banco de dados.
export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<ChatEntry[]>(loadHistory);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openHandler = () => setOpen(true);
    window.addEventListener("assistant:open", openHandler);
    return () => window.removeEventListener("assistant:open", openHandler);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-30)));
    } catch {
      // O histórico é opcional; a conversa continua funcionando sem armazenamento local.
    }
  }, [entries]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [entries, busy]);

  const send = (raw: string) => {
    const message = raw.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    const recs = findRecommendations(message);
    const answer: ChatEntry = {
      role: "assistant",
      content: buildAnswer(message, recs),
      ...(recs.length ? { recs } : {}),
    };
    const userEntry: ChatEntry = { role: "user", content: message };
    setEntries((prev) => [...prev, userEntry, answer].slice(-30));
    setBusy(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        data-testid="assistant-toggle-button"
        aria-label={open ? "Fechar assistente de leitura" : "Abrir assistente de leitura"}
        className="fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-200 hover:scale-105 active:scale-95"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.aside
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            data-testid="assistant-panel"
            className="fixed bottom-[5.5rem] right-5 z-50 flex h-[min(32rem,calc(100svh-8rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white/95 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center gap-3 border-b border-stone-100 bg-secondary/60 px-4 py-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sparkles className="size-5" aria-hidden />
              </span>
              <div className="flex-1">
                <p className="font-heading text-sm font-semibold">Assistente de Leitura Familiar</p>
                <p className="text-xs text-muted-foreground">Sugestões de e-books e ajuda com a loja</p>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {entries.length === 0 ? (
                <div className="space-y-4">
                  <div className="rounded-2xl rounded-tl-sm bg-secondary px-4 py-3 text-sm leading-relaxed">
                    Olá! Sou o assistente da loja. Posso ajudar você a encontrar e-books por tema, descobrir leituras para a família e tirar dúvidas básicas sobre como comprar.
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => send(s)}
                        data-testid="assistant-chip"
                        className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                entries.map((entry, i) => (
                  <div key={i} className="space-y-2">
                    <div
                      className={cn(
                        "max-w-[85%] whitespace-pre-wrap text-sm leading-relaxed",
                        entry.role === "user"
                          ? "ml-auto rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground"
                          : "rounded-2xl rounded-tl-sm bg-secondary px-4 py-2.5",
                      )}
                    >
                      {entry.content}
                    </div>
                    {entry.recs?.length ? (
                      <div className="space-y-2">
                        {entry.recs.map((rec: Ebook) => (
                          <div
                            key={rec.id}
                            data-testid={`assistant-recommendation-${rec.id}`}
                            className="flex gap-3 rounded-xl border border-stone-200/80 bg-card p-2.5"
                          >
                            {rec.cover_url ? (
                              <img src={rec.cover_url} alt={`Capa do e-book ${rec.title}`} className="h-20 w-14 shrink-0 rounded-md object-cover" />
                            ) : (
                              <span className="flex h-20 w-14 shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                                <BookOpen className="size-5" aria-hidden />
                              </span>
                            )}
                            <div className="flex min-w-0 flex-1 flex-col">
                              <p className="truncate font-heading text-sm font-semibold">{rec.title}</p>
                              <p className="text-xs text-muted-foreground">{rec.category} · {brl(rec.price)}</p>
                              <div className="mt-auto flex items-center gap-2 pt-1.5">
                                <Link to={`/livro/${rec.id}`} onClick={() => setOpen(false)} data-testid={`assistant-recommendation-details-${rec.id}`} className="text-xs font-medium text-primary hover:underline">
                                  Ver detalhes
                                </Link>
                                <CheckoutButton ebook={rec} size="sm" label="Comprar" className="h-7 px-2.5 text-xs" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            <div className="flex gap-2 border-t border-stone-100 p-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send(input)}
                placeholder="Ex.: livros sobre oração ou família"
                data-testid="assistant-input"
                disabled={busy}
                aria-label="Sua mensagem para o assistente"
              />
              <Button size="icon" onClick={() => send(input)} disabled={busy || !input.trim()} data-testid="assistant-send-button" aria-label="Enviar mensagem">
                <Send className="size-4" />
              </Button>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
