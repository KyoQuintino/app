import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPut } from "@/lib/api";
import type { SitePageContent, SiteSection, SiteSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PAGE_OPTIONS = [
  ["/", "Início"], ["/sobre", "Sobre"], ["/loja", "Loja"], ["/vitrine", "Vitrine"],
  ["/galeria", "Galeria"], ["/depoimentos", "Depoimentos"], ["/videos", "Vídeos"],
  ["/faq", "Perguntas frequentes"], ["/contato", "Contato"],
] as const;
const EMPTY_PAGE: SitePageContent = { title: "", intro: "", sections: [] };
const EMPTY_SECTION = (): SiteSection => ({
  id: `section-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  title: "Nova seção", text: "", image_url: "", button_label: "", button_url: "", visible: true,
});

export default function SiteEditor() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: () => apiGet<SiteSettings>("/settings") });
  const [draft, setDraft] = useState<SiteSettings | null>(null);
  const [pageKey, setPageKey] = useState("/");
  const [newSlug, setNewSlug] = useState("");
  const [newPageTitle, setNewPageTitle] = useState("");
  useEffect(() => { if (settings) setDraft(settings); }, [settings]);
  const pages = useMemo(() => Object.keys(draft?.site_content ?? {}), [draft?.site_content]);
  const page = draft?.site_content?.[pageKey] ?? EMPTY_PAGE;
  const updatePage = (patch: Partial<SitePageContent>) => {
    if (!draft) return;
    setDraft({ ...draft, site_content: { ...(draft.site_content ?? {}), [pageKey]: { ...page, ...patch } } });
  };
  const save = useMutation({
    mutationFn: () => apiPut<SiteSettings>("/settings", {
      site_content: draft?.site_content ?? {},
      site_brand: draft?.site_brand ?? {},
      site_theme: draft?.site_theme ?? {},
    }),
    onSuccess: (result) => {
      setDraft(result);
      queryClient.setQueryData(["settings"], result);
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Editor do site publicado com sucesso!");
    },
    onError: () => toast.error("Não foi possível publicar. Verifique a conexão e tente novamente."),
  });
  const addPage = () => {
    const slug = newSlug.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!draft || !slug) return;
    const path = `/pagina/${slug}`;
    if (draft.site_content?.[path]) { toast.error("Já existe uma página com esse endereço."); return; }
    setDraft({ ...draft, site_content: { ...(draft.site_content ?? {}), [path]: { title: newPageTitle.trim() || "Nova página", intro: "", sections: [] } } });
    setPageKey(path); setNewSlug(""); setNewPageTitle("");
  };
  const updateBrand = (key: string, value: string) => setDraft((d) => d ? { ...d, site_brand: { ...(d.site_brand ?? {}), [key]: value } } : d);
  const updateTheme = (key: string, value: string) => setDraft((d) => d ? { ...d, site_theme: { ...(d.site_theme ?? {}), [key]: value } } : d);
  const updateSection = (index: number, patch: Partial<SiteSection>) => {
    const sections = [...page.sections]; sections[index] = { ...sections[index], ...patch }; updatePage({ sections });
  };
  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction; if (target < 0 || target >= page.sections.length) return;
    const sections = [...page.sections]; [sections[index], sections[target]] = [sections[target], sections[index]]; updatePage({ sections });
  };
  const removePage = () => {
    if (!draft || !pageKey.startsWith("/pagina/")) return;
    const next = { ...(draft.site_content ?? {}) }; delete next[pageKey];
    setDraft({ ...draft, site_content: next }); setPageKey("/");
  };
  if (!draft) return <p className="text-sm text-muted-foreground">Carregando editor completo…</p>;
  const pageLabel = PAGE_OPTIONS.find(([path]) => path === pageKey)?.[1] ?? draft.site_content?.[pageKey]?.title ?? pageKey;

  return (
    <div className="space-y-7" data-testid="complete-site-editor">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="font-heading text-2xl font-semibold">Editor completo do site</h2><p className="mt-1 text-sm text-muted-foreground">Edite a identidade visual, o conteúdo das páginas e crie novas páginas e seções. As alterações ficam salvas no servidor.</p></div>
        <Button onClick={() => save.mutate()} disabled={save.isPending} className="gap-2"><Save className="size-4"/>{save.isPending ? "Publicando…" : "Salvar e publicar"}</Button>
      </div>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <h3 className="font-heading text-lg font-semibold">Identidade do site</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Nome exibido no cabeçalho</Label><Input value={draft.site_brand?.name ?? ""} onChange={(e) => updateBrand("name", e.target.value)} placeholder="E-book para toda família"/></div>
          <div className="space-y-1.5"><Label>Frase curta / slogan</Label><Input value={draft.site_brand?.tagline ?? ""} onChange={(e) => updateBrand("tagline", e.target.value)} placeholder="Histórias que aproximam gerações"/></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>URL do logotipo (opcional)</Label><Input value={draft.site_brand?.logo_url ?? ""} onChange={(e) => updateBrand("logo_url", e.target.value)} placeholder="https://..."/></div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <h3 className="font-heading text-lg font-semibold">Cores do site</h3>
        <p className="text-sm text-muted-foreground">Escolha as cores principais. Use o seletor ou informe um código hexadecimal.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {([["primary","Cor principal","#C2410C"],["background","Fundo","#FAF7F2"],["foreground","Texto","#1C1917"],["secondary","Cor secundária","#F5EFE6"]] as const).map(([key,label,fallback]) => (
            <div key={key} className="space-y-1.5"><Label>{label}</Label><div className="flex gap-2"><Input type="color" className="h-10 w-14 p-1" value={draft.site_theme?.[key] || fallback} onChange={(e) => updateTheme(key,e.target.value)}/><Input value={draft.site_theme?.[key] || fallback} onChange={(e) => updateTheme(key,e.target.value)} /></div></div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-heading text-lg font-semibold">Páginas e seções</h3><p className="text-sm text-muted-foreground">Selecione uma página para editar seu título, introdução e blocos de conteúdo.</p></div><select className="h-10 min-w-48 rounded-md border bg-background px-3 text-sm" value={pageKey} onChange={(e) => setPageKey(e.target.value)}>{PAGE_OPTIONS.map(([path,label]) => <option key={path} value={path}>{label}</option>)}{pages.filter((p) => p.startsWith("/pagina/")).map((p) => <option key={p} value={p}>{draft.site_content[p]?.title || p}</option>)}</select></div>
        <div className="grid gap-4">
          <div className="space-y-1.5"><Label>Título da página — {pageLabel}</Label><Input value={page.title} onChange={(e) => updatePage({ title: e.target.value })} placeholder="Título que aparecerá na página"/></div>
          <div className="space-y-1.5"><Label>Texto de apresentação</Label><textarea className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm" value={page.intro} onChange={(e) => updatePage({ intro: e.target.value })} placeholder="Escreva uma introdução para esta página…"/></div>
        </div>
        <div className="space-y-4">
          {page.sections.map((section,index) => (
            <article key={section.id} className="space-y-3 rounded-xl border bg-secondary/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">Seção {index + 1}</strong><div className="flex items-center gap-1">
                <Button type="button" size="icon" variant="outline" aria-label="Mover seção para cima" disabled={index===0} onClick={() => moveSection(index,-1)}><ArrowUp className="size-4"/></Button>
                <Button type="button" size="icon" variant="outline" aria-label="Mover seção para baixo" disabled={index===page.sections.length-1} onClick={() => moveSection(index,1)}><ArrowDown className="size-4"/></Button>
                <Button type="button" size="icon" variant="outline" aria-label={section.visible ? "Ocultar seção" : "Exibir seção"} onClick={() => updateSection(index,{visible:!section.visible})}>{section.visible ? <Eye className="size-4"/> : <EyeOff className="size-4"/>}</Button>
                <Button type="button" size="icon" variant="destructive" aria-label="Excluir seção" onClick={() => updatePage({sections:page.sections.filter((_,i)=>i!==index)})}><Trash2 className="size-4"/></Button>
              </div></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label>Título da seção</Label><Input value={section.title} onChange={(e)=>updateSection(index,{title:e.target.value})}/></div>
                <div className="space-y-1"><Label>URL da imagem</Label><Input value={section.image_url} onChange={(e)=>updateSection(index,{image_url:e.target.value})} placeholder="https://..."/></div>
                <div className="space-y-1 sm:col-span-2"><Label>Texto</Label><textarea className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm" value={section.text} onChange={(e)=>updateSection(index,{text:e.target.value})}/></div>
                <div className="space-y-1"><Label>Texto do botão (opcional)</Label><Input value={section.button_label} onChange={(e)=>updateSection(index,{button_label:e.target.value})}/></div>
                <div className="space-y-1"><Label>Link do botão</Label><Input value={section.button_url} onChange={(e)=>updateSection(index,{button_url:e.target.value})} placeholder="/loja ou https://..."/></div>
              </div>
              {!section.visible && <p className="text-xs text-muted-foreground">Esta seção está oculta no site publicado.</p>}
            </article>
          ))}
          <Button type="button" variant="outline" className="gap-2" onClick={()=>updatePage({sections:[...page.sections,EMPTY_SECTION()]})}><Plus className="size-4"/>Adicionar seção</Button>
        </div>
        {pageKey.startsWith("/pagina/") && <Button type="button" variant="destructive" onClick={removePage}>Excluir esta página</Button>}
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <h3 className="font-heading text-lg font-semibold">Criar nova página</h3>
        <p className="text-sm text-muted-foreground">A nova página ficará disponível em /pagina/nome-da-pagina. Depois, você poderá adicionar seções e publicar.</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><Input value={newPageTitle} onChange={(e)=>setNewPageTitle(e.target.value)} placeholder="Nome da página"/><Input value={newSlug} onChange={(e)=>setNewSlug(e.target.value)} placeholder="endereco-da-pagina"/><Button type="button" variant="outline" onClick={addPage} disabled={!newSlug.trim()} className="gap-2"><Plus className="size-4"/>Criar página</Button></div>
      </section>
      <div className="flex justify-end"><Button onClick={() => save.mutate()} disabled={save.isPending} className="gap-2"><Save className="size-4"/>{save.isPending ? "Publicando…" : "Salvar e publicar alterações"}</Button></div>
    </div>
  );
}

export function PublicSiteContent() {
  const { pathname } = useLocation();
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => apiGet<SiteSettings>("/settings"), retry: false, staleTime: 60_000 });
  const page = data?.site_content?.[pathname];
  if (!page || (!page.title && !page.intro && !page.sections?.some((s) => s.visible))) return null;
  return (
    <section className="mx-auto w-full max-w-7xl space-y-8 px-4 py-12 sm:px-6" data-testid="published-custom-page-content">
      {(page.title || page.intro) && <header className="max-w-3xl space-y-3"><h2 className="font-heading text-3xl md:text-4xl">{page.title}</h2>{page.intro && <p className="text-lg leading-relaxed text-muted-foreground">{page.intro}</p>}</header>}
      <div className="space-y-8">{(page.sections ?? []).filter((s) => s.visible).map((section) => (
        <article key={section.id} className="grid items-center gap-6 overflow-hidden rounded-2xl border bg-card p-5 md:grid-cols-2 md:p-8">
          {section.image_url && <img src={section.image_url} alt={section.title || "Imagem da seção"} loading="lazy" className="max-h-96 w-full rounded-xl object-cover"/>}
          <div className="space-y-3"><h3 className="font-heading text-2xl">{section.title}</h3>{section.text && <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{section.text}</p>}{section.button_label && section.button_url && <a href={section.button_url} className="inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground" target={section.button_url.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{section.button_label}</a>}</div>
        </article>
      ))}</div>
    </section>
  );
}
