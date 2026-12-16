import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import PageMeta from "@/components/PageMeta";
import EbookCard from "@/components/EbookCard";
import TestimonialCard from "@/components/TestimonialCard";
import TrustBadges from "@/components/TrustBadges";
import { apiGet } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { CATEGORIES } from "@/lib/categories";
import type { Ebook, Novidade, Testimonial } from "@/lib/types";
import { getEbookCover } from "@/lib/ebookCovers";
import { mergePublicCatalog, PUBLIC_EBOOKS } from "@/lib/publicCatalog";

const HERO_IMG =
  "https://images.unsplash.com/photo-1714646793075-6dbfc604e664?crop=entropy&cs=srgb&fm=jpg&q=85";

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.4 },
};

export default function Home() {
  const featured = useQuery({
    queryKey: ["ebooks", { destaque: true }],
    // Exibe os destaques locais imediatamente; a API atualiza em segundo plano.
    initialData: PUBLIC_EBOOKS.filter((book) => book.featured),
    placeholderData: PUBLIC_EBOOKS.filter((book) => book.featured),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        const items = await apiGet<Ebook[]>("/ebooks");
        return (items.length ? mergePublicCatalog(items) : PUBLIC_EBOOKS).filter((book) => book.featured);
      } catch {
        return PUBLIC_EBOOKS.filter((book) => book.featured);
      }
    },
  });
  const testimonials = useQuery({
    queryKey: ["testimonials"],
    queryFn: () => apiGet<Testimonial[]>("/testimonials"),
    retry: false,
  });
  const novidades = useQuery({
    queryKey: ["novidades"],
    queryFn: () => apiGet<Novidade[]>("/novidades"),
    retry: false,
    staleTime: 300_000,
  });

  const openAssistant = () => window.dispatchEvent(new CustomEvent("assistant:open"));

  return (
    <div>
      <PageMeta
        title="Loja de e-books para toda a família"
        description="E-books infantis, contos, aventuras juvenis e guias para pais. Compra segura via Hotmart, acesso imediato em PDF e ePub e garantia de 7 dias."
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#1C1917]">
        <img
          src={HERO_IMG}
          alt="Família lendo um livro junta"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(28,25,23,0.72)_0%,rgba(28,25,23,0.86)_100%)]" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-12 px-4 py-20 sm:px-6 md:py-28 lg:flex-row lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-2xl space-y-6 text-[#FAF7F2]"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs backdrop-blur">
              <ShieldCheck className="size-4 text-green-400" aria-hidden />
              E-books entregues por e-mail em segundos
            </span>
            <h1 className="font-heading text-4xl leading-[1.1] sm:text-5xl lg:text-[3.25rem]">
              Histórias que juntam a família na mesma página.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              E-books infantis, contos, aventuras juvenis e guias para pais — com compra segura via Hotmart, acesso
              imediato em PDF e ePub e garantia incondicional de 7 dias.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/loja" data-testid="hero-cta-loja" className={buttonVariants({ size: "lg" })}>
                Ver Coleção
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <button
                type="button"
                onClick={openAssistant}
                data-testid="hero-cta-assistente"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 text-sm font-medium text-white backdrop-blur transition-colors hover:bg-white/20 active:scale-[0.98]"
              >
                <Sparkles className="size-4" aria-hidden />
                Pedir uma recomendação
              </button>
            </div>
            <TrustBadges tone="inverse" className="pt-2" />
          </motion.div>

          {featured.data && featured.data.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="lg:ml-auto"
            >
              <Link
                to={`/livro/${featured.data[0].id}`}
                data-testid="hero-featured-card"
                className="group block w-56 rounded-2xl border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-md transition-transform duration-300 hover:-translate-y-1"
              >
                {getEbookCover(featured.data[0].title, featured.data[0].cover_url) ? (
                  <img
                    src={getEbookCover(featured.data[0].title, featured.data[0].cover_url)}
                    alt={`Capa do e-book ${featured.data[0].title}`}
                    className="aspect-[2/3] w-full rounded-xl object-cover"
                  />
                ) : null}
                <p className="mt-3 font-heading text-sm font-semibold text-white">{featured.data[0].title}</p>
                <p className="text-xs text-white/70">Mais detalhes na loja →</p>
              </Link>
            </motion.div>
          ) : null}
        </div>
      </section>

      {/* Categorias */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20">
        <motion.div {...fadeUp} className="space-y-2">
          <h2 className="font-heading text-3xl">Para cada idade, uma história</h2>
          <p className="max-w-xl text-muted-foreground">
            Do primeiro livro de bebê aos mistérios juvenis — e apoio para quem lê junto.
          </p>
        </motion.div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map(({ name, icon: Icon, blurb }, i) => (
            <motion.div key={name} {...fadeUp} transition={{ duration: 0.4, delay: i * 0.05 }}>
              <Link
                to={`/loja?categoria=${encodeURIComponent(name)}`}
                data-testid={`home-category-${i}`}
                className="flex h-full flex-col gap-2 rounded-2xl border border-stone-200/80 bg-card p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="font-heading text-base font-semibold">{name}</span>
                <span className="text-sm text-muted-foreground">{blurb}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Destaques */}
      <section className="bg-secondary/60 py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div {...fadeUp} className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-heading text-3xl">Destaques da estante</h2>
              <p className="text-muted-foreground">Os e-books mais amados pelas famílias leitoras.</p>
            </div>
            <Link to="/loja" data-testid="home-see-all" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Ver todos os e-books
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </motion.div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6">
            {(featured.data ?? []).slice(0, 4).map((ebook) => (
              <EbookCard key={ebook.id} ebook={ebook} />
            ))}
            {featured.data
              ? null
              : [0, 1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse rounded-2xl bg-card">
                    <div className="aspect-[2/3] rounded-t-2xl bg-stone-200" />
                    <div className="space-y-2 p-4">
                      <div className="h-3 w-1/3 rounded bg-stone-200" />
                      <div className="h-4 w-3/4 rounded bg-stone-200" />
                    </div>
                  </div>
                ))}
          </div>
        </div>
      </section>

      {/* Assistente */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20">
        <motion.div
          {...fadeUp}
          className="flex flex-col items-start gap-6 rounded-3xl border border-stone-200/80 bg-card p-8 md:flex-row md:items-center md:p-10"
        >
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="size-7" aria-hidden />
          </span>
          <div className="flex-1 space-y-2">
            <h2 className="font-heading text-2xl md:text-3xl">Não sabe por onde começar?</h2>
            <p className="max-w-2xl text-muted-foreground">
              Converse com o Assistente de Leitura Familiar: ele pergunta a idade, o momento e os gostos da sua
              criança, e recomenda o e-book perfeito em segundos.
            </p>
          </div>
          <Button size="lg" onClick={openAssistant} data-testid="home-assistant-cta" className="gap-2">
            <Sparkles className="size-4" aria-hidden />
            Conhecer o Assistente
          </Button>
        </motion.div>
      </section>

      {/* Depoimentos */}
      <section className="bg-secondary/60 py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div {...fadeUp} className="space-y-2">
            <h2 className="font-heading text-3xl">Famílias que já leem juntos</h2>
            <p className="text-muted-foreground">Histórias reais de quem transformou a rotina com um e-book.</p>
          </motion.div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {(testimonials.data ?? []).slice(0, 3).map((t) => (
              <TestimonialCard key={t.id} testimonial={t} />
            ))}
          </div>
          <div className="mt-8">
            <Link to="/depoimentos" data-testid="home-testimonials-link" className="text-sm font-medium text-primary hover:underline">
              Ler todos os depoimentos →
            </Link>
          </div>
        </div>
      </section>

      {/* Novidades (publicadas no Notion) */}
      {novidades.data && novidades.data.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20" data-testid="home-novidades">
          <motion.div {...fadeUp} className="space-y-2">
            <h2 className="font-heading text-3xl">Novidades da estante</h2>
            <p className="text-muted-foreground">Lançamentos e promoções da loja.</p>
          </motion.div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {novidades.data.slice(0, 3).map((n) => (
              <article
                key={n.id}
                data-testid={`novidade-card-${n.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-card p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  {n.tipo ? <Badge variant="secondary">{n.tipo}</Badge> : <span />}
                  {n.date ? <span className="text-xs text-muted-foreground">{formatDate(n.date)}</span> : null}
                </div>
                <h3 className="font-heading text-xl leading-snug">{n.title}</h3>
                {n.resumo ? <p className="text-sm leading-relaxed text-muted-foreground">{n.resumo}</p> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* CTA final */}
      <section className="bg-primary">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between md:py-20">
          <div className="space-y-2 text-primary-foreground">
            <h2 className="font-heading text-3xl md:text-4xl">Comece hoje a nova tradição da sua família.</h2>
            <p className="max-w-xl text-primary-foreground/85">
              Escolha o primeiro e-book, receba em segundos no seu e-mail e leia hoje mesmo — com garantia de 7 dias.
            </p>
          </div>
          <Link
            to="/loja"
            data-testid="home-final-cta"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white px-8 text-sm font-medium text-primary transition-colors hover:bg-white/90 active:scale-[0.98]"
          >
            Escolher meu primeiro e-book
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
