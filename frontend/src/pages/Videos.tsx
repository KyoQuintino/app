import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, PlayCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import PageMeta from "@/components/PageMeta";
import type { VideoItem } from "@/lib/types";

// Vídeos publicados ficam definidos localmente, sem depender de API ou banco de dados.
const videos: VideoItem[] = [
  {
    id: "viver-em-paz",
    title: "Viver em Paz para Morrer em Paz",
    description: "Uma mensagem em vídeo para refletir sobre a vida, a paz e o que realmente importa.",
    url: "https://raw.githubusercontent.com/KyoQuintino/v-deos/main/viver_em_paz_reels_final.mp4",
    poster_url: "https://raw.githubusercontent.com/KyoQuintino/site-ebook-profissional-kaiooutlook/main/client/public/assets/vacuidar_2f64436f.webp",
  },
  ...Array.from({ length: 6 }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");
    return {
      id: `digitalquintino-video-${number}`,
      title: `Vídeo ${number} — DigitalQuintino`,
      description: "Assista a este conteúdo em vídeo da coleção DigitalQuintino.",
      url: `https://raw.githubusercontent.com/KyoQuintino/videos/main/video_${number}.mp4`,
      poster_url: "",
    };
  }),
];

// Converte links do YouTube (watch, youtu.be, shorts) em URLs de embed.
function toEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/watch")) {
        const v = u.searchParams.get("v");
        return v ? `https://www.youtube.com/embed/${v}` : null;
      }
      if (u.pathname.startsWith("/embed/")) return url;
      if (u.pathname.startsWith("/shorts/")) return `https://www.youtube.com/embed/${u.pathname.split("/")[2] ?? ""}`;
      return null;
    }
    if (u.hostname === "youtu.be") return `https://www.youtube.com/embed${u.pathname}`;
    return null;
  } catch {
    return null;
  }
}

function isMp4(url: string): boolean {
  try {
    return new URL(url).pathname.toLowerCase().endsWith(".mp4");
  } catch {
    return false;
  }
}

export default function Videos() {
  const [active, setActive] = useState<VideoItem | null>(null);

  return (
    <div>
      <PageMeta
        title="Vídeos"
        description="Trailers, dicas de mediação de leitura e rituais de história em vídeo para famílias leitoras."
      />

      <section className="bg-secondary/60 py-16 md:py-20">
        <div className="mx-auto max-w-7xl space-y-3 px-4 sm:px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Vídeos</p>
          <h1 className="font-heading text-4xl md:text-5xl">Histórias em movimento.</h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Trailers da coleção, dicas de mediação de leitura e rituais de boa noite — para assistir antes de ler.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        {videos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 p-12 text-center" data-testid="videos-empty">
            <p className="font-heading text-lg font-semibold">Os vídeos chegam em breve.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Enquanto isso, conheça a coleção completa na loja.
            </p>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3" data-testid="videos-grid">
            {videos.map((video) => (
              <article key={video.id} className="flex flex-col gap-3" data-testid={`videos-card-${video.id}`}>
                <button
                  type="button"
                  onClick={() => setActive(video)}
                  data-testid={`videos-play-${video.id}`}
                  className="group relative aspect-video overflow-hidden rounded-2xl border border-stone-200/80 bg-[#1C1917]"
                  aria-label={`Reproduzir vídeo ${video.title}`}
                >
                  {video.poster_url ? (
                    <img
                      src={video.poster_url}
                      alt={`Capa do vídeo ${video.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : null}
                  <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(28,25,23,0.15)_0%,rgba(28,25,23,0.6)_100%)]" />
                  <PlayCircle className="absolute left-1/2 top-1/2 size-14 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow transition-transform duration-300 group-hover:scale-110" aria-hidden />
                </button>
                <div>
                  <h2 className="font-heading text-lg font-semibold">{video.title}</h2>
                  {video.description ? <p className="text-sm text-muted-foreground">{video.description}</p> : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:justify-between md:p-12">
          <div className="space-y-2">
            <h2 className="font-heading text-3xl md:text-4xl">Gostou das histórias? Leia a versão completa.</h2>
            <p className="max-w-xl text-primary-foreground/85">Cada vídeo nasce de um e-book da nossa coleção.</p>
          </div>
          <Link to="/loja" data-testid="videos-cta" className={buttonVariants({ size: "lg" }) + " gap-2 bg-white text-primary hover:bg-white/90"}>
            Ver a coleção
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>

      <Dialog open={active !== null} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="sm:max-w-3xl" data-testid="videos-dialog">
          {active ? (
            isMp4(active.url) ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                <video
                  src={active.url}
                  title={active.title}
                  className="h-full w-full"
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                >
                  Seu navegador não conseguiu reproduzir este vídeo.
                </video>
              </div>
            ) : active.url && toEmbed(active.url) ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl">
                <iframe
                  src={toEmbed(active.url) as string}
                  title={active.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="space-y-2 py-6 text-center">
                <DialogTitle className="font-heading text-2xl">{active.title}</DialogTitle>
                <p className="text-sm text-muted-foreground">
                  Este vídeo será publicado em breve.
                </p>
              </div>
            )
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
