import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Gift, Package, Sparkles } from "lucide-react";
import PageMeta from "@/components/PageMeta";
import CheckoutButton from "@/components/CheckoutButton";
import TrustBadges from "@/components/TrustBadges";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { brl } from "@/lib/format";
import { apiGet } from "@/lib/api";
import type { Ebook } from "@/lib/types";
import { mergePublicCatalog, PUBLIC_EBOOKS } from "@/lib/publicCatalog";
import { getEbookCover } from "@/lib/ebookCovers";

const BUNDLES = [
  {
    icon: Package,
    title: "Início na Leitura",
    price: "R$ 49,90",
    text: "Três e-books infantis para criar o ritual da história antes de dormir.",
    categoria: "Família e Educação",
  },
  {
    icon: Gift,
    title: "Família Completa",
    price: "R$ 89,90",
    text: "Da primeira infância ao juvenil: histórias para cada faixa etária da casa.",
    categoria: "todos",
  },
  {
    icon: Sparkles,
    title: "Pais Primeiro",
    price: "R$ 59,90",
    text: "Guias práticos para transformar a leitura em rotina de conexão.",
    categoria: "Família e Educação",
  },
];

export default function Vitrine() {
  const [quickview, setQuickview] = useState<Ebook | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const { data: catalog = PUBLIC_EBOOKS } = useQuery({ queryKey: ["ebooks"], queryFn: async () => { try { const items = await apiGet<Ebook[]>("/ebooks"); return items.length ? mergePublicCatalog(items) : PUBLIC_EBOOKS; } catch { return PUBLIC_EBOOKS; } } });
  const featured = catalog.filter((ebook) => ebook.featured);

  const scrollBy = (dir: number) => {
    carouselRef.current?.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  return (
    <div>
      <PageMeta
        title="Vitrine"
        description="Destaques em grande estilo: os e-books mais desejados das famílias leitoras, com checkout rápido via Hotmart."
      />

      <section className="bg-[#1C1917] py-16 text-[#FAF7F2] md:py-20">
        <div className="mx-auto max-w-7xl space-y-3 px-4 sm:px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Vitrine</p>
          <h1 className="font-heading text-4xl md:text-5xl">Os favoritos da estante, em destaque.</h1>
          <p className="max-w-xl text-lg text-white/70">
            Uma seleção especial dos títulos mais amados — prontos para a compra rápida com garantia de 7 dias.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl">Carrossel de destaques</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={() => scrollBy(-1)} data-testid="vitrine-prev-button" aria-label="Anterior">
              <ChevronLeft className="size-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => scrollBy(1)} data-testid="vitrine-next-button" aria-label="Próximo">
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        <div
          ref={carouselRef}
          data-testid="vitrine-carousel"
          className="mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [scrollbar-width:thin]"
        >
          {featured.map((ebook) => (
            <article
              key={ebook.id}
              data-testid={`vitrine-card-${ebook.id}`}
              className="flex w-[280px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-card shadow-sm sm:w-[320px]"
            >
              {getEbookCover(ebook.title, ebook.cover_url) ? (
                <img
                  src={getEbookCover(ebook.title, ebook.cover_url)}
                  alt={`Capa do e-book ${ebook.title}`}
                  className="aspect-[2/3] w-full object-cover"
                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                />
              ) : null}
              <div className="flex flex-1 flex-col gap-2 p-5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{ebook.category}</p>
                <h3 className="font-heading text-xl leading-snug">{ebook.title}</h3>
                <p className="text-sm text-muted-foreground">{ebook.author}</p>
                <p className="mt-auto pt-2 font-heading text-2xl">{ebook.on_sale && ebook.sale_price != null && ebook.sale_price < ebook.price ? <><span className="mr-2 text-base text-white/60 line-through">{brl(ebook.price)}</span><span className="text-primary">{brl(ebook.sale_price)}</span></> : brl(ebook.price)}</p>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setQuickview(ebook)} data-testid={`vitrine-quickview-${ebook.id}`}>
                    Compra rápida
                  </Button>
                  <Link
                    to={`/livro/${ebook.id}`}
                    data-testid={`vitrine-details-${ebook.id}`}
                    className={buttonVariants({ size: "sm", variant: "ghost" })}
                  >
                    Detalhes
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-secondary/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-xl space-y-2">
            <h2 className="font-heading text-3xl">Coleções sugeridas</h2>
            <p className="text-muted-foreground">Combinações que funcionam bem juntos — você escolhe os títulos na loja.</p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {BUNDLES.map(({ icon: Icon, title, price, text, categoria }) => (
              <div key={title} className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-card p-6" data-testid={`vitrine-bundle-${title}`}>
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="font-heading text-xl font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
                <p className="font-heading text-2xl">{price}</p>
                <Link
                  to={categoria === "todos" ? "/loja" : `/loja?categoria=${encodeURIComponent(categoria)}`}
                  data-testid={`vitrine-bundle-cta-${title}`}
                  className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  Montar minha coleção
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Dialog open={quickview !== null} onOpenChange={(o) => !o && setQuickview(null)}>
        <DialogContent className="sm:max-w-lg" data-testid="vitrine-quickview-dialog">
          {quickview ? (
            <div className="grid gap-6 sm:grid-cols-[140px_1fr]">
              {getEbookCover(quickview.title, quickview.cover_url) ? (
                <img
                  src={getEbookCover(quickview.title, quickview.cover_url)}
                  alt={`Capa do e-book ${quickview.title}`}
                  className="aspect-[2/3] w-full rounded-xl object-cover"
                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                />
              ) : null}
              <div className="space-y-3">
                <Badge variant="secondary">{quickview.category}</Badge>
                <DialogTitle className="font-heading text-2xl leading-snug">{quickview.title}</DialogTitle>
                <p className="text-sm text-muted-foreground">
                  {quickview.author} · {quickview.age_range || "Todas as idades"}
                </p>
                <p className="font-heading text-3xl">{quickview.on_sale && quickview.sale_price != null && quickview.sale_price < quickview.price ? <><span className="mr-2 text-lg text-muted-foreground line-through">{brl(quickview.price)}</span>{brl(quickview.sale_price)}</> : brl(quickview.price)}</p>
                <div className="space-y-3 pt-1">
                  <CheckoutButton ebook={quickview} label="Garantir Meu E-book" className="w-full" />
                  <TrustBadges />
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
