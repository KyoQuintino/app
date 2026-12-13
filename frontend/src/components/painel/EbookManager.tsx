import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Pencil, Plus, Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { brl } from "@/lib/format";
import { CATEGORIES } from "@/lib/categories";
import type { Ebook, SheetSyncResult } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const emptyForm = {
  title: "",
  author: "E-book para toda família",
  category: CATEGORIES[0].name,
  age_range: "",
  synopsis: "",
  description: "",
  pages: 32,
  file_format: "PDF + ePub",
  price: 19.9,
  cover_url: "",
  hotmart_url: "",
  featured: false,
  on_sale: false,
  sale_price: null as number | null,
};

export default function EbookManager() {
  const getToken = async () => null;
  const queryClient = useQueryClient();
  const { data: ebooks, isLoading: ebooksLoading, isError: ebooksError, refetch: refetchEbooks } = useQuery({
    queryKey: ["ebooks"],
    queryFn: () => apiGet<Ebook[]>("/ebooks"),
    retry: 2,
    refetchOnWindowFocus: true,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Ebook | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Ebook | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["ebooks"] });
    queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
  };

  const save = useMutation({
    mutationFn: async () => {
      const token = (await getToken()) ?? undefined;
      const body = { ...form, price: Number(form.price), pages: Number(form.pages) };
      return editing ? apiPut<Ebook>(`/ebooks/${editing.id}`, body, token) : apiPost<Ebook>("/ebooks", body, token);
    },
    onSuccess: () => {
      toast.success(editing ? "E-book atualizado!" : "E-book publicado na loja!");
      setDialogOpen(false);
      refresh();
    },
    onError: () => toast.error("Não foi possível salvar o e-book.", { description: "Revise os campos e tente novamente." }),
  });

  const remove = useMutation({
    mutationFn: async (target: Ebook) => apiDelete(`/ebooks/${target.id}`, (await getToken()) ?? undefined),
    onSuccess: () => {
      toast.success("E-book removido da estante.");
      setDeleteTarget(null);
      refresh();
    },
    onError: () => toast.error("Não foi possível remover agora."),
  });

  const toggleFeatured = useMutation({
    mutationFn: async (ebook: Ebook) =>
      apiPut<Ebook>(`/ebooks/${ebook.id}`, { featured: !ebook.featured }, (await getToken()) ?? undefined),
    onSuccess: refresh,
    onError: () => toast.error("Não foi possível atualizar o destaque."),
  });

  const sync = useMutation({
    mutationFn: async (mode: "import" | "export") => {
      const token = (await getToken()) ?? undefined;
      return apiPost<SheetSyncResult>("/catalog/sync-sheet", { mode }, token);
    },
    onSuccess: (data) => {
      if (data.mode === "import") {
        toast.success("Planilha importada!", { description: `${data.criados ?? 0} criados · ${data.atualizados ?? 0} atualizados.` });
      } else {
        toast.success("Catálogo exportado!", { description: `${data.rows ?? 0} e-books escritos na planilha.` });
      }
      refresh();
    },
    onError: (err) => {
      const detail =
        err instanceof ApiError && err.body && typeof err.body === "object" && "detail" in err.body
          ? String((err.body as { detail: unknown }).detail)
          : "Tente novamente em instantes.";
      toast.error("Não foi possível sincronizar a planilha.", { description: detail });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (ebook: Ebook) => {
    setEditing(ebook);
    setForm({
      title: ebook.title,
      author: ebook.author,
      category: ebook.category,
      age_range: ebook.age_range,
      synopsis: ebook.synopsis,
      description: ebook.description,
      pages: ebook.pages,
      file_format: ebook.file_format,
      price: ebook.price,
      cover_url: ebook.cover_url,
      hotmart_url: ebook.hotmart_url,
      featured: ebook.featured,
      on_sale: ebook.on_sale ?? false,
      sale_price: ebook.sale_price ?? null,
    });
    setDialogOpen(true);
  };

  const set = (patch: Partial<typeof emptyForm>) => setForm({ ...form, ...patch });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">E-books</h2>
          <p className="text-sm text-muted-foreground">Gerencie títulos, preços e os links de checkout da Hotmart.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => sync.mutate("import")}
            disabled={sync.isPending}
            data-testid="painel-sync-import-button"
            className="gap-1.5"
          >
            <Download className="size-4" aria-hidden />
            {sync.isPending ? "Sincronizando…" : "Importar da planilha"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => sync.mutate("export")}
            disabled={sync.isPending}
            data-testid="painel-sync-export-button"
            className="gap-1.5"
          >
            <Upload className="size-4" aria-hidden />
            Exportar para planilha
          </Button>
          <Button onClick={openCreate} data-testid="painel-new-ebook-button" className="gap-2">
            <Plus className="size-4" aria-hidden />
            Novo e-book
          </Button>
        </div>
      </div>

      {ebooksLoading ? (
        <p role="status" className="rounded-xl border p-4 text-sm text-muted-foreground">Carregando e-books…</p>
      ) : ebooksError ? (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-destructive/30 p-4 text-sm">
          <p>Não foi possível carregar o catálogo. A API não respondeu corretamente; isso não significa que seus e-books foram apagados.</p>
          <div><Button variant="outline" size="sm" onClick={() => refetchEbooks()}>Tentar novamente</Button></div>
        </div>
      ) : (
      <>
      <div className="space-y-3 md:hidden">
        {(ebooks ?? []).map((ebook) => (
          <article key={ebook.id} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-card p-3" data-testid={`painel-ebook-mobile-${ebook.id}`}>
            {ebook.cover_url ? <img src={ebook.cover_url} alt="" className="h-20 w-14 shrink-0 rounded-md object-cover" /> : <div className="h-20 w-14 shrink-0 rounded-md bg-secondary" />}
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-snug">{ebook.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{brl(ebook.price)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => openEdit(ebook)} data-testid={`painel-edit-mobile-${ebook.id}`} className="gap-1.5">
                  <Pencil className="size-4" aria-hidden /> Editar
                </Button>
                <Button size="sm" variant="outline" onClick={() => setDeleteTarget(ebook)} data-testid={`painel-delete-mobile-${ebook.id}`} className="gap-1.5">
                  <Trash2 className="size-4" aria-hidden /> Excluir
                </Button>
              </div>
            </div>
          </article>
        ))}
        {(ebooks ?? []).length === 0 ? <p className="rounded-xl border p-4 text-sm text-muted-foreground">Nenhum e-book encontrado.</p> : null}
      </div>

      <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-14">Capa</TableHead>
            <TableHead>Título</TableHead>
            <TableHead className="hidden md:table-cell">Categoria</TableHead>
            <TableHead>Preço</TableHead>
            <TableHead className="hidden sm:table-cell">Views</TableHead>
            <TableHead className="hidden sm:table-cell">Cliques</TableHead>
            <TableHead>Destaque</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(ebooks ?? []).map((ebook) => (
            <TableRow key={ebook.id} data-testid={`painel-ebook-row-${ebook.id}`}>
              <TableCell>
                {ebook.cover_url ? (
                  <img src={ebook.cover_url} alt="" className="h-12 w-8 rounded object-cover" />
                ) : (
                  <div className="h-12 w-8 rounded bg-secondary" />
                )}
              </TableCell>
              <TableCell className="max-w-52">
                <p className="truncate font-medium">{ebook.title}</p>
                <p className="truncate text-xs text-muted-foreground">{ebook.author}</p>
              </TableCell>
              <TableCell className="hidden md:table-cell">{ebook.category}</TableCell>
              <TableCell>{brl(ebook.price)}</TableCell>
              <TableCell className="hidden sm:table-cell">{ebook.views}</TableCell>
              <TableCell className="hidden sm:table-cell">{ebook.clicks}</TableCell>
              <TableCell>
                <button
                  type="button"
                  onClick={() => toggleFeatured.mutate(ebook)}
                  data-testid={`painel-featured-toggle-${ebook.id}`}
                  aria-label={ebook.featured ? "Remover dos destaques" : "Marcar como destaque"}
                >
                  <Star className={ebook.featured ? "size-5 fill-amber-400 text-amber-400" : "size-5 text-stone-300"} />
                </button>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(ebook)} data-testid={`painel-edit-${ebook.id}`} aria-label={`Editar ${ebook.title}`}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => setDeleteTarget(ebook)} data-testid={`painel-delete-${ebook.id}`} aria-label={`Excluir ${ebook.title}`}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
      </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl" data-testid="painel-ebook-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editing ? "Editar e-book" : "Novo e-book"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ebook-title">Título</Label>
              <Input id="ebook-title" value={form.title} onChange={(e) => set({ title: e.target.value })} data-testid="ebook-form-title-input" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ebook-author">Autor</Label>
              <Input id="ebook-author" value={form.author} onChange={(e) => set({ author: e.target.value })} data-testid="ebook-form-author-input" />
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => set({ category: v })}>
                <SelectTrigger data-testid="ebook-form-category-select">
                  <SelectValue>{form.category}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.name} value={c.name}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ebook-price">Preço (R$)</Label>
              <Input id="ebook-price" type="number" step="0.01" min="0" value={form.price} onChange={(e) => set({ price: Number(e.target.value) })} data-testid="ebook-form-price-input" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ebook-age">Faixa etária</Label>
              <Input id="ebook-age" value={form.age_range} onChange={(e) => set({ age_range: e.target.value })} placeholder="Ex.: 6 a 10 anos" data-testid="ebook-form-age-input" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ebook-pages">Páginas</Label>
              <Input id="ebook-pages" type="number" min="1" value={form.pages} onChange={(e) => set({ pages: Number(e.target.value) })} data-testid="ebook-form-pages-input" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ebook-format">Formato</Label>
              <Input id="ebook-format" value={form.file_format} onChange={(e) => set({ file_format: e.target.value })} data-testid="ebook-form-format-input" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="ebook-cover">Capa do e-book (URL da imagem)</Label>
              <Input id="ebook-cover" value={form.cover_url} onChange={(e) => set({ cover_url: e.target.value })} placeholder="Cole o endereço da imagem: https://…" data-testid="ebook-form-cover-input" />
              {form.cover_url ? (
                <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3">
                  <img src={form.cover_url} alt="Prévia da capa" className="h-28 w-20 rounded-md object-cover shadow-sm" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                  <p className="text-xs text-muted-foreground">Prévia da capa. Confira se a imagem está correta antes de salvar.</p>
                </div>
              ) : <p className="text-xs text-muted-foreground">A capa aparecerá na vitrine e na página do produto.</p>}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ebook-hotmart">Link de checkout da Hotmart</Label>
              <Input
                id="ebook-hotmart"
                value={form.hotmart_url}
                onChange={(e) => set({ hotmart_url: e.target.value })}
                placeholder="https://pay.hotmart.com/seu-produto"
                data-testid="ebook-form-hotmart-input"
              />
              <p className="text-xs text-muted-foreground">Cole aqui o link de pagamento do produto na Hotmart. Vazio = botão informa que o link está a caminho.</p>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ebook-synopsis">Sinopse</Label>
              <Textarea id="ebook-synopsis" value={form.synopsis} onChange={(e) => set({ synopsis: e.target.value })} rows={3} data-testid="ebook-form-synopsis-textarea" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ebook-description">Descrição completa</Label>
              <Textarea id="ebook-description" value={form.description} onChange={(e) => set({ description: e.target.value })} rows={4} data-testid="ebook-form-description-textarea" />
            </div>
            <div className="space-y-3 rounded-xl border p-4 sm:col-span-2">
              <p className="font-medium">Visibilidade e promoção</p>
              <label className="flex items-center gap-2">
                <Checkbox checked={form.featured} onCheckedChange={(checked: boolean) => set({ featured: checked })} data-testid="ebook-form-featured-checkbox" />
                <span className="text-sm">Exibir nos destaques da página inicial e da vitrine</span>
              </label>
              <label className="flex items-center gap-2">
                <Checkbox checked={form.on_sale} onCheckedChange={(checked: boolean) => set({ on_sale: checked, sale_price: checked ? form.sale_price : null })} data-testid="ebook-form-onsale-checkbox" />
                <span className="text-sm">Marcar como promoção</span>
              </label>
              {form.on_sale ? (
                <div className="max-w-xs space-y-1.5">
                  <Label htmlFor="ebook-sale-price">Preço promocional (R$)</Label>
                  <Input id="ebook-sale-price" type="number" step="0.01" min="0.01" max={form.price} value={form.sale_price ?? ""} onChange={(e) => set({ sale_price: e.target.value === "" ? null : Number(e.target.value) })} data-testid="ebook-form-sale-price-input" />
                  <p className="text-xs text-muted-foreground">De {brl(Number(form.price) || 0)} por {form.sale_price ? brl(form.sale_price) : "—"}. Atualize também o valor no checkout do provedor de pagamento para cobrar o preço promocional.</p>
                </div>
              ) : null}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="ebook-form-cancel-button">
              Cancelar
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending || form.title.trim().length < 2 || (form.on_sale && (!form.sale_price || form.sale_price <= 0 || form.sale_price >= Number(form.price)))} data-testid="ebook-form-save-button">
              {save.isPending ? "Salvando…" : "Salvar e-book"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md" data-testid="painel-delete-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Remover e-book?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            “{deleteTarget?.title}” sai da loja imediatamente. Essa ação não pode ser desfeita.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} data-testid="painel-delete-cancel-button">
              Manter
            </Button>
            <Button variant="destructive" onClick={() => deleteTarget && remove.mutate(deleteTarget)} disabled={remove.isPending} data-testid="painel-delete-confirm-button">
              {remove.isPending ? "Removendo…" : "Remover"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {editing ? (
        <Badge variant="outline" className="hidden">
          editando {editing.id}
        </Badge>
      ) : null}
    </div>
  );
}
