import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Mail } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPatch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ContactMessage } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function MessagesPanel() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { data: messages } = useQuery({
    queryKey: ["contact-messages"],
    queryFn: async () => apiGet<ContactMessage[]>("/contact", (await getToken()) ?? undefined),
    refetchInterval: 30_000,
  });

  const markRead = useMutation({
    mutationFn: async (message: ContactMessage) =>
      apiPatch<ContactMessage>(`/contact/${message.id}/read`, undefined, (await getToken()) ?? undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contact-messages"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: () => toast.error("Não foi possível marcar como lida."),
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-semibold">Mensagens de contato</h2>
        <p className="text-sm text-muted-foreground">O que as famílias estão escrevendo para a loja.</p>
      </div>

      {(messages ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 p-10 text-center" data-testid="messages-empty">
          <Mail className="mx-auto size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma mensagem recebida ainda.</p>
        </div>
      ) : (
        <ul className="space-y-3" data-testid="messages-list">
          {(messages ?? []).map((m) => (
            <li
              key={m.id}
              data-testid={`messages-item-${m.id}`}
              className={`rounded-2xl border p-5 ${m.read ? "border-stone-200/80 bg-card" : "border-primary/30 bg-primary/5"}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {m.name} <span className="text-sm font-normal text-muted-foreground">· {m.email}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(m.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {m.read ? (
                    <Badge variant="secondary">Lida</Badge>
                  ) : (
                    <Badge>Nova</Badge>
                  )}
                  {!m.read ? (
                    <Button variant="outline" size="sm" onClick={() => markRead.mutate(m)} data-testid={`contact-mark-read-${m.id}`} className="gap-1.5">
                      <Check className="size-4" aria-hidden />
                      Marcar como lida
                    </Button>
                  ) : null}
                </div>
              </div>
              <p className="mt-3 text-sm font-medium">{m.subject}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
