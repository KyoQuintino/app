import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, FileText, Shapes, Users } from "lucide-react";
import PageMeta from "@/components/PageMeta";
import EbookCard from "@/components/EbookCard";
import CheckoutButton, { trackCheckoutClick } from "@/components/CheckoutButton";
import TrustBadges from "@/components/TrustBadges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { brl } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { Ebook } from "@/lib/types";
import { mergePublicCatalog, PUBLIC_EBOOKS } from "@/lib/publicCatalog";

export default function Livro() {
  const { id } = useParams<{ id: string }>();

  const localEbook = PUBLIC_EBOOKS.find((book) => book.id === id);
  const { data: ebook, isError, error } = useQuery({
    queryKey: ["ebook", id],
    // Mostra imediatamente o cadastro local; não deixa a página presa no skeleton
    // enquanto a API tenta responder.
    initialData: localEbook,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        return await apiGet<Ebook>(`/ebooks/${id}`);
      } catch {
        if (localEbook) return localEbook;
        throw new Error("E-book não encontrado");
      }
    },
    retry: false,
  });

  const { data: all } = useQuery({
    queryKey: ["ebooks"],
    initialData: PUBLIC_EBOOKS,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        const items = await apiGet<Ebook[]>("/ebooks");
        return items.length ? mergePublicCatalog(items) : PUBLIC_EBOOKS;
      } catch {
        return PUBLIC_EBOOKS;
      }
    },
  });

  if (isError && error instanceof ApiError && error.status === 404) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
        <PageMeta title="E-book não encontrado" />
        <BookOpen className="size-10 text-muted-foreground" aria-hidden />
        <h1 className="font-heading text-3xl">E-book não encontrado</h1>
        <p className="text-muted-foreground">Talvez este título tenha saído da estante — mas temos muitas outras histórias.</p>
        <Link to="/loja" data-testid="livro-not-found-back" className="mt-2">
          <Button>Voltar para a loja</Button>
        </Link>
      </div>
    );
  }

  if (!ebook) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[2/3] max-w-md animate-pulse rounded-2xl bg-stone-200" />
          <div className="space-y-4">
            <div className="h-4 w-24 animate-pulse rounded bg-stone-200" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-stone-200" />
            <div className="h-24 w-full animate-pulse rounded bg-stone-200" />
          </div>
        </div>
      </div>
    );
  }

  const related = (all ?? []).filter((e) => e.category === ebook.category && e.id !== ebook.id).slice(0, 3);
  const meta = [
    { icon: FileText, label: "Formato", value: ebook.file_format },
    { icon: BookOpen, label: "Páginas", value: `${ebook.pages} páginas` },
    { icon: Users, label: "Para quem", value: ebook.age_range || "Todas as idades" },
    { icon: Shapes, label: "Categoria", value: ebook.category },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <PageMeta title={ebook.title} description={ebook.synopsis} />

      <Link
        to="/loja"
        data-testid="livro-back-link"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar para a loja
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-3xl border border-stone-200/80 bg-card shadow-lg">
            {ebook.cover_url ? (
              <img src={ebook.cover_url} alt={`Capa do e-book ${ebook.title}`} className="aspect-[2/3] w-full object-cover" />
            ) : (
              <div className="flex aspect-[2/3] items-center justify-center bg-secondary p-8 text-center font-heading text-xl text-muted-foreground">
                {ebook.title}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <Badge variant="secondary">{ebook.category}</Badge>
            <h1 className="font-heading text-4xl leading-tight md:text-5xl">{ebook.title}</h1>
            <p className="text-lg text-muted-foreground">por {ebook.author}</p>
          </div>

          <p className="text-lg leading-relaxed">{ebook.synopsis}</p>
          {ebook.description ? (
            <p className="leading-relaxed text-muted-foreground">{ebook.description}</p>
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {meta.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-stone-200/80 bg-card p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  <Icon className="size-3.5" aria-hidden />
                  {label}
                </p>
                <p className="mt-1 text-sm font-medium">{value}</p>
              </div>
            ))}
          </div>

          <div className="space-y-4 rounded-2xl border border-stone-200/80 bg-card p-6" data-testid="livro-checkout-area">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">E-book em {ebook.file_format}</p>
                <p className="font-heading text-4xl" data-testid="livro-price">
                  {ebook.on_sale && ebook.sale_price != null && ebook.sale_price < ebook.price ? <><span className="mr-2 text-xl text-muted-foreground line-through">{brl(ebook.price)}</span>{brl(ebook.sale_price)}</> : brl(ebook.price)}
                </p>
              </div>
              {ebook.on_sale && ebook.sale_price != null && ebook.sale_price < ebook.price ? <Badge variant="destructive">Em promoção</Badge> : ebook.featured ? <Badge>Mais desejado</Badge> : null}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <CheckoutButton
                ebook={ebook}
                label="Garantir Meu E-book"
                size="lg"
                className="flex-1 sm:flex-none"
              />
              <button
                type="button"
                onClick={() => trackCheckoutClick(ebook.id)}
                className="text-sm text-muted-foreground underline-offset-2 hover:underline"
                data-testid="livro-hotmart-note"
              >
                Pagamento processado pela Hotmart
              </button>
            </div>
            <TrustBadges />
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-20">
          <h2 className="font-heading text-3xl">Você também pode gostar</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((e) => (
              <EbookCard key={e.id} ebook={e} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
