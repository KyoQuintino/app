import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router-dom";
import { BookOpen, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiStream } from "@/lib/api";
import { brl } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ChatEntry, Ebook } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CheckoutButton from "@/components/CheckoutButton";

const STORAGE_KEY = "assistente-session-id";
const SUGGESTIONS = [
  "Livros para crianças de 4 anos",
  "Sugestão para ler em família",
  "Como recebo meu e-book?",
  "O pagamento é seguro?",
];

function ensureSessionId(): string {
  let id = localStorage.getItem(STORAGE_KEY) ?? "";
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, id);
  }
  return id;
}

// Floating "Assistente de Leitura Familiar": answers questions in pt-BR, streams the
// reply over SSE and attaches e-book recommendation cards to each answer.
export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const historyLoaded = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openHandler = () => setOpen(true);
    window.addEventListener("assistant:open", openHandler);
    return () => window.removeEventListener("assistant:open", openHandler);
  }, []);

  useEffect(() => {
    if (!open || historyLoaded.current) return;
    historyLoaded.current = true;
    apiGet<{ messages: { role: string; content: string }[] }>(`/assistant/history/${ensureSessionId()}`)
      .then((h) => {
        const restored = h.messages.map((m): ChatEntry => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.content,
        }));
        if (restored.length) setEntries(restored);
      })
      .catch(() => {
        // no history yet (or offline) — the widget starts fresh
      });
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [entries, busy]);

  const send = async (raw: string) => {
    const message = raw.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    setEntries((prev) => [...prev, { role: "user", content: message }, { role: "assistant", content: "" }]);
    try {
      const result = await apiStream("/assistant/chat", { session_id: ensureSessionId(), message }, (delta) => {
        setEntries((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last?.role === "assistant") next[next.length - 1] = { ...last, content: last.content + delta };
          return next;
        });
      });
      setEntries((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role !== "assistant") return next;
        if ("error" in result && result.error) {
          next[next.length - 1] = { ...last, content: result.error };
        } else if ("recommendations" in result && result.recommendations.length) {
          next[next.length - 1] = { ...last, recs: result.recommendations };
        }
        return next;
      });
    } catch {
      setEntries((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === "assistant" && !last.content) {
          next[next.length - 1] = {
            ...last,
            content: "Tive um problema para responder agora. Tente novamente em instantes.",
          };
        }
        return next;
      });
      toast.error("Não foi possível falar com o assistente agora.");
    } finally {
      setBusy(false);
    }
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
                <p className="text-xs text-muted-foreground">Recomendo e-books e tiro suas dúvidas</p>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {entries.length === 0 ? (
                <div className="space-y-4">
                  <div className="rounded-2xl rounded-tl-sm bg-secondary px-4 py-3 text-sm leading-relaxed">
                    Olá! Sou o assistente da loja. Quer uma indicação para a faixa etária do seu filho, ajuda para
                    escolher o próximo livro da família, ou tem alguma dúvida sobre compra e entrega?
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
                      {entry.content || <span className="inline-block animate-pulse">Digitando…</span>}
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
                              <img
                                src={rec.cover_url}
                                alt={`Capa do e-book ${rec.title}`}
                                className="h-20 w-14 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <span className="flex h-20 w-14 shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                                <BookOpen className="size-5" aria-hidden />
                              </span>
                            )}
                            <div className="flex min-w-0 flex-1 flex-col">
                              <p className="truncate font-heading text-sm font-semibold">{rec.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {rec.category} · {brl(rec.price)}
                              </p>
                              <div className="mt-auto flex items-center gap-2 pt-1.5">
                                <Link
                                  to={`/livro/${rec.id}`}
                                  onClick={() => setOpen(false)}
                                  data-testid={`assistant-recommendation-details-${rec.id}`}
                                  className="text-xs font-medium text-primary hover:underline"
                                >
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
                placeholder="Ex.: livros para uma criança de 6 anos"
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
