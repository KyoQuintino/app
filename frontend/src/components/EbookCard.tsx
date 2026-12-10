import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { brl } from "@/lib/format";
import type { Ebook } from "@/lib/types";
import { getEbookCover } from "@/lib/ebookCovers";

// Catalog card: cover, category, title, price — links to the product detail page.
export default function EbookCard({ ebook }: { ebook: Ebook }) {
  const cover = getEbookCover(ebook.title, ebook.cover_url);

  return (
    <Link
      to={`/livro/${ebook.id}`}
      data-testid={`ebook-card-${ebook.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-card shadow-sm transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-secondary">
        {cover ? (
          <img
            src={cover}
            alt={`Capa do e-book ${ebook.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-heading text-lg text-muted-foreground">
            {ebook.title}
          </div>
        )}
        {ebook.featured ? (
          <Badge className="absolute left-3 top-3 shadow" variant="default">
            Destaque
          </Badge>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{ebook.category}</p>
        <h3 className="font-heading text-lg leading-snug">{ebook.title}</h3>
        <p className="text-sm text-muted-foreground">{ebook.author}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-lg font-semibold">{brl(ebook.price)}</span>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            Ver detalhes
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
