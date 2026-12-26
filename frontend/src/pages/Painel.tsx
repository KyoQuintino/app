import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Eye, MessageSquare, MousePointerClick, ShieldAlert, Sparkles } from "lucide-react";
import PageMeta from "@/components/PageMeta";
import { apiGet, apiPost } from "@/lib/api";
import type { AdminStats, Me } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EbookManager from "@/components/painel/EbookManager";
import MessagesPanel from "@/components/painel/MessagesPanel";
import SettingsPanel from "@/components/painel/SettingsPanel";
import UsersPanel from "@/components/painel/UsersPanel";
import SiteEditor from "@/components/painel/SiteEditor";

function StatCard({ icon: Icon, label, value, testId }: { icon: typeof Eye; label: string; value: number | string; testId: string }) {
  return (
    <div className="rounded-2xl border border-stone-200/80 bg-card p-5" data-testid={testId}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <p className="mt-3 font-heading text-3xl">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export default function Painel() {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<Me>("/me"),
    retry: false,
  });

  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => apiGet<AdminStats>("/admin/stats"),
    enabled: me.data?.role === "admin",
    retry: false,
  });

  if (me.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="h-40 animate-pulse rounded-2xl bg-stone-200" />
      </div>
    );
  }

  if (me.isError) return <Navigate to="/sign-in" replace />;

  if (me.data && me.data.role !== "admin") {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
        <PageMeta title="Painel" />
        <ShieldAlert className="size-10 text-primary" aria-hidden />
        <h1 className="font-heading text-3xl">Acesso restrito ao responsável da loja</h1>
        <p className="text-muted-foreground">
          O Painel é exclusivo do administrador. Para liberar o seu acesso, defina o e-mail do administrador em
          <strong> Manage → Secrets → ADMIN_EMAIL</strong> e entre na loja com esse e-mail.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <PageMeta title="Painel" description="Painel do responsável da loja: catálogo, links da Hotmart, mensagens e configurações." />
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Painel</p>
        <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-heading text-4xl">Gerencie a estante.</h1><button type="button" disabled={loggingOut} onClick={async () => { setLoggingOut(true); try { await apiPost("/admin-auth/logout"); } finally { navigate("/sign-in", { replace: true }); } }} className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted">{loggingOut ? "Saindo…" : "Sair"}</button></div>
      </div>

      <Tabs defaultValue="visao" className="mt-10">
        <TabsList className="flex-wrap">
          <TabsTrigger value="visao" data-testid="painel-tab-visao">
            Visão geral
          </TabsTrigger>
          <TabsTrigger value="ebooks" data-testid="painel-tab-ebooks">
            E-books
          </TabsTrigger>
          <TabsTrigger value="mensagens" data-testid="painel-tab-mensagens">
            Mensagens{stats.data?.unread_messages ? ` (${stats.data.unread_messages})` : ""}
          </TabsTrigger>
          <TabsTrigger value="editor" data-testid="painel-tab-editor">Editor do site</TabsTrigger>
          <TabsTrigger value="configuracoes" data-testid="painel-tab-configuracoes">
            Configurações
          </TabsTrigger>
          <TabsTrigger value="usuarios" data-testid="painel-tab-usuarios">
            Usuários
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visao" className="mt-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard icon={BookOpen} label="E-books publicados" value={stats.data?.ebooks ?? "—"} testId="painel-stat-ebooks" />
            <StatCard icon={Eye} label="Visualizações" value={stats.data?.views_total ?? "—"} testId="painel-stat-views" />
            <StatCard icon={MousePointerClick} label="Cliques no checkout" value={stats.data?.clicks_total ?? "—"} testId="painel-stat-clicks" />
            <StatCard icon={MessageSquare} label="Mensagens" value={stats.data?.contact_messages ?? "—"} testId="painel-stat-messages" />
            <StatCard icon={Sparkles} label="Sessões do assistente" value={stats.data?.chat_sessions ?? "—"} testId="painel-stat-chats" />
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Dica: o link de checkout de cada e-book é o que conecta os botões “Comprar” ao Hotmart — edite em
            E-books → lápis.
          </p>
        </TabsContent>
        <TabsContent value="ebooks" className="mt-6">
          <EbookManager />
        </TabsContent>
        <TabsContent value="mensagens" className="mt-6">
          <MessagesPanel />
        </TabsContent>
        <TabsContent value="editor" className="mt-6"><SiteEditor /></TabsContent>
        <TabsContent value="configuracoes" className="mt-6">
          <SettingsPanel />
        </TabsContent>
        <TabsContent value="usuarios" className="mt-6">
          <UsersPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
