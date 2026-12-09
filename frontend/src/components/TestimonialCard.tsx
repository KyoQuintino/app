import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Testimonial } from "@/lib/types";

// Star rating row — filled stars up to `rating` (1–5).
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`Avaliação: ${rating} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-4", n <= rating ? "fill-amber-400 text-amber-400" : "text-stone-300")} />
      ))}
    </span>
  );
}

export default function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <figure
      data-testid={`testimonial-card-${testimonial.id}`}
      className="flex h-full flex-col gap-4 rounded-2xl border border-stone-200/80 bg-card p-6 shadow-sm"
    >
      <Stars rating={testimonial.rating} />
      <blockquote className="flex-1 text-[15px] leading-relaxed text-foreground/90">
        “{testimonial.text}”
      </blockquote>
      <figcaption className="flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
        <div>
          <p className="font-heading text-base font-semibold">{testimonial.name}</p>
          <p className="text-xs text-muted-foreground">
            {testimonial.role}
            {testimonial.role && testimonial.city ? " · " : ""}
            {testimonial.city}
          </p>
        </div>
        {testimonial.verified ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
            Leitor verificado
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
