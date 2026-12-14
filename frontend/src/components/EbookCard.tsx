import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { brl } from "@/lib/format";
import type { Ebook } from "@/lib/types";
import { getEbookCover } from "@/lib/ebookCovers";

// Catalog card: compact and readable in a two-column grid on every screen size.
export default function EbookCard({ ebook }: { ebook: Ebook }) {
  const cover = getEbookCover(ebook.title, ebook.cover_url);
  const [coverFailed, setCoverFailed] = useState(false);

  return (
    <Link
      to={`/livro/${ebook.id}`}
      data-testid={`ebook-card-${ebook.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-stone-200/80 bg-card shadow-sm transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-lg sm:rounded-2xl"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-secondary">
        {cover && !coverFailed ? (
          <img
            src={cover}
            alt={`Capa do e-book ${ebook.title}`}
            loading="lazy"
            decoding="async"
            onError={() => setCoverFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-3 text-center font-heading text-sm text-muted-foreground sm:text-lg">
            {ebook.title}
          </div>
        )}
        {ebook.on_sale && ebook.sale_price != null && ebook.sale_price < ebook.price ? <Badge className="absolute right-2 top-2 px-2 py-0.5 text-[10px] shadow sm:right-3 sm:top-3 sm:text-xs" variant="destructive">Oferta</Badge> : null}
        {ebook.featured ? (
          <Badge className="absolute left-2 top-2 px-2 py-0.5 text-[10px] shadow sm:left-3 sm:top-3 sm:text-xs" variant="default">
            Destaque
          </Badge>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:gap-1.5 sm:p-4">
        <p className="truncate text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:text-[11px]">
          {ebook.category}
        </p>
        <h3 className="line-clamp-2 min-h-[2.5rem] break-words font-heading text-sm leading-snug sm:min-h-[3.25rem] sm:text-lg">
          {ebook.title}
        </h3>
        <p className="truncate text-xs text-muted-foreground sm:text-sm">{ebook.author}</p>
        <div className="mt-auto flex min-w-0 items-center justify-between gap-1 pt-2 sm:pt-3">
          <span className="flex flex-col whitespace-nowrap">
            {ebook.on_sale && ebook.sale_price != null && ebook.sale_price < ebook.price ? (
              <>
                <span className="text-[10px] text-muted-foreground line-through sm:text-xs">{brl(ebook.price)}</span>
                <span className="text-sm font-bold text-primary sm:text-lg">{brl(ebook.sale_price)}</span>
              </>
            ) : <span className="text-sm font-semibold sm:text-lg">{brl(ebook.price)}</span>}
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium text-primary sm:gap-1 sm:text-sm">
            Ver detalhes
            <ArrowRight className="size-3 transition-transform duration-300 group-hover:translate-x-0.5 sm:size-4" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
