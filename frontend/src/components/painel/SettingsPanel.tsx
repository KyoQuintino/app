import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPut } from "@/lib/api";
import type { SiteSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsPanel() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => apiGet<SiteSettings>("/settings"),
  });
  const [form, setForm] = useState<SiteSettings | null>(null);

  useEffect(() => {
    if (settings && !form) setForm(settings);
  }, [settings, form]);

  const save = useMutation({
    mutationFn: async (body: SiteSettings) => {
      const token = (await getToken()) ?? undefined;
      return apiPut<SiteSettings>(
        "/settings",
        {
          banner_enabled: body.banner_enabled,
          banner_text: body.banner_text,
          whatsapp: body.whatsapp,
          email: body.email,
          instagram: body.instagram,
          spreadsheet_url: body.spreadsheet_url,
          videos: body.videos,
        },
        token,
      );
    },
    onSuccess: () => {
      toast.success("Configurações salvas!");
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: () => toast.error("Não foi possível salvar agora. Tente novamente."),
  });

  if (!form) {
    return <p className="text-sm text-muted-foreground">Carregando configurações…</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-semibold">Configurações do site</h2>
        <p className="text-sm text-muted-foreground">Aviso do topo, contatos exibidos na loja e links dos vídeos.</p>
      </div>

      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-card p-6" data-testid="settings-banner-section">
        <h3 className="font-heading text-lg font-semibold">Aviso do topo</h3>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={form.banner_enabled}
            onCheckedChange={(checked: boolean) => setForm({ ...form, banner_enabled: checked })}
            data-testid="settings-banner-enabled-checkbox"
          />
          <span className="text-sm">Exibir a faixa de aviso acima do menu</span>
        </label>
        <div className="space-y-1.5">
          <Label htmlFor="settings-banner-text">Texto do aviso</Label>
          <Input
            id="settings-banner-text"
            value={form.banner_text}
            onChange={(e) => setForm({ ...form, banner_text: e.target.value })}
            data-testid="settings-banner-text-input"
          />
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-card p-6" data-testid="settings-contact-section">
        <h3 className="font-heading text-lg font-semibold">Contato</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="settings-whatsapp">WhatsApp (só números)</Label>
            <Input
              id="settings-whatsapp"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="5511999999999"
              data-testid="settings-whatsapp-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-email">E-mail de atendimento</Label>
            <Input
              id="settings-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              data-testid="settings-email-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-instagram">Instagram (@)</Label>
            <Input
              id="settings-instagram"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              placeholder="@ebookparatodafamilia"
              data-testid="settings-instagram-input"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-card p-6" data-testid="settings-sheets-section">
        <h3 className="font-heading text-lg font-semibold">Planilha de catálogo (Google Sheets)</h3>
        <p className="text-sm text-muted-foreground">
          Cole o link da planilha usada para sincronizar o catálogo. Colunas esperadas: id, titulo, autor, categoria,
          faixa_etaria, preco, link_hotmart, capa_url, destaque, paginas, formato, sinopse, descricao.
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="settings-spreadsheet">Link da planilha</Label>
          <Input
            id="settings-spreadsheet"
            value={form.spreadsheet_url}
            onChange={(e) => setForm({ ...form, spreadsheet_url: e.target.value })}
            placeholder="https://docs.google.com/spreadsheets/d/…"
            data-testid="settings-spreadsheet-input"
          />
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-card p-6" data-testid="settings-videos-section">
        <h3 className="font-heading text-lg font-semibold">Vídeos</h3>
        <p className="text-sm text-muted-foreground">
          Cole os links do YouTube (assistir/watch, youtu.be ou shorts) de cada vídeo. Vazio = “Em breve”.
        </p>
        {form.videos.map((video, i) => (
          <div key={video.id} className="grid gap-3 rounded-xl bg-secondary/60 p-4 sm:grid-cols-[1fr_1fr]">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={`video-title-${i}`}>Título do vídeo {i + 1}</Label>
              <Input
                id={`video-title-${i}`}
                value={video.title}
                onChange={(e) => {
                  const videos = [...form.videos];
                  videos[i] = { ...video, title: e.target.value };
                  setForm({ ...form, videos });
                }}
                data-testid={`settings-video-title-${i}-input`}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={`video-url-${i}`}>Link do YouTube {i + 1}</Label>
              <Input
                id={`video-url-${i}`}
                value={video.url}
                onChange={(e) => {
                  const videos = [...form.videos];
                  videos[i] = { ...video, url: e.target.value };
                  setForm({ ...form, videos });
                }}
                placeholder="https://www.youtube.com/watch?v=…"
                data-testid={`settings-video-url-${i}-input`}
              />
            </div>
          </div>
        ))}
      </section>

      <Button onClick={() => save.mutate(form)} disabled={save.isPending} data-testid="settings-save-button" className="gap-2">
        <Save className="size-4" aria-hidden />
        {save.isPending ? "Salvando…" : "Salvar configurações"}
      </Button>
    </div>
  );
}
