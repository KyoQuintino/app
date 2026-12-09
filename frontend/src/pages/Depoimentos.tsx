import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, Quote } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import PageMeta from "@/components/PageMeta";
import TestimonialCard from "@/components/TestimonialCard";
import { apiGet } from "@/lib/api";
import type { Testimonial } from "@/lib/types";

export default function Depoimentos() {
  const { data, isError } = useQuery({
    queryKey: ["testimonials"],
    queryFn: () => apiGet<Testimonial[]>("/testimonials"),
    retry: false,
  });

  return (
    <div>
      <PageMeta
        title="Depoimentos"
        description="O que as famílias leitoras dizem sobre os e-books da E-book para toda família: histórias reais de leitura em conjunto."
      />

      <section className="bg-secondary/60 py-16 md:py-20">
        <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Depoimentos</p>
          <h1 className="font-heading text-4xl md:text-5xl">Quem leu, recomenda.</h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Pais, mães, avós e professores que transformaram a rotina com uma história por dia.
          </p>
          <div className="flex flex-wrap gap-8 pt-4">
            {[
              { n: "4,9★", l: "média das avaliações" },
              { n: "+2.500", l: "famílias leitoras" },
              { n: "98%", l: "recomendam aos amigos" },
            ].map((s) => (
              <div key={s.l}>
                <p className="font-heading text-3xl text-primary">{s.n}</p>
                <p className="text-sm text-muted-foreground">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        {isError ? (
          <p className="rounded-2xl border border-stone-200 bg-card p-6 text-sm text-muted-foreground" data-testid="depoimentos-error">
            Não foi possível carregar os depoimentos agora — tente novamente em instantes.
          </p>
        ) : (data ?? []).length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 p-12 text-center" data-testid="depoimentos-empty">
            <Quote className="size-8 text-muted-foreground" aria-hidden />
            <p className="font-heading text-lg font-semibold">As histórias dos nossos leitores chegam em breve.</p>
            <p className="text-sm text-muted-foreground">Já leu com a gente? Sua experiência pode inspirar outra família.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(data ?? []).map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: (i % 3) * 0.05 }}>
                <TestimonialCard testimonial={t} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:justify-between md:p-12">
          <div className="space-y-2">
            <h2 className="font-heading text-3xl md:text-4xl">A próxima história em família pode ser a sua.</h2>
            <p className="max-w-xl text-primary-foreground/85">
              Escolha um e-book, receba em segundos e comece hoje o seu ritual de leitura.
            </p>
          </div>
          <Link to="/loja" data-testid="depoimentos-cta" className={buttonVariants({ size: "lg" }) + " gap-2 bg-white text-primary hover:bg-white/90"}>
            Escolher na loja
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
