import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, BookOpen, Heart, ShieldCheck, Sparkles, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import PageMeta from "@/components/PageMeta";
import { PUBLIC_EBOOKS } from "@/lib/publicCatalog";

const MISSION_IMG =
  "https://images.unsplash.com/photo-1543556153-663aaf154a81?crop=entropy&cs=srgb&fm=jpg&q=85";
const READING_IMG =
  "https://images.unsplash.com/photo-1580713863942-bea7b600d515?crop=entropy&cs=srgb&fm=jpg&q=85";

const VALUES = [
  { icon: Heart, title: "Afeto em primeiro lugar", text: "Selecionamos histórias que geram conversa, abraço e memória — não só entretenimento." },
  { icon: BookOpen, title: "Curadoria cuidadosa", text: "Cada título passa por leitura crítica: linguagem adequada à idade e temas que respeitam a infância." },
  { icon: ShieldCheck, title: "Compra tranquila", text: "Pagamento processado pela Hotmart, com garantia incondicional de 7 dias em todos os títulos." },
  { icon: Sparkles, title: "Para todas as idades", text: "Do bebê ao adulto: catálogo organizado por faixa etária e momento de leitura." },
];

const STEPS = [
  { n: "1", title: "Escolha seus títulos", text: "Explore a loja por idade, categoria ou peça uma recomendação ao nosso assistente." },
  { n: "2", title: "Pague com segurança", text: "O checkout é processado pela Hotmart, a maior plataforma de produtos digitais do Brasil." },
  { n: "3", title: "Receba e leia juntos", text: "Em segundos o e-book chega por e-mail em PDF e ePub — pronto para celular, tablet, computador ou Kindle." },
];

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.4 },
};

export default function Sobre() {
  return (
    <div>
      <PageMeta
        title="Sobre"
        description="Conheça a missão da E-book para toda família: aproximar gerações por meio de histórias digitais com curadoria afetiva."
      />

      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 md:pt-20">
        <motion.div {...fadeUp} className="max-w-3xl space-y-4">
          <p className="text-sm font-medium uppercase tracking-widest text-primary">Sobre nós</p>
          <h1 className="font-heading text-4xl leading-tight md:text-5xl">
            Acreditamos que uma boa história é um lugar de encontro.
          </h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            A <strong>E-book para toda família</strong> nasceu de uma pergunta simples: como encaixar momentos de
            leitura na rotina de famílias brasileiras cada vez mais corridas? Nossa resposta é uma estante digital
            com curadoria afetiva — histórias curtas o bastante para caber na noite, e bonitas o bastante para
            ficarem na memória.
          </p>
        </motion.div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <motion.div {...fadeUp} className="overflow-hidden rounded-3xl">
            <img src={MISSION_IMG} alt="Família lendo junta na cama" className="aspect-[4/3] w-full object-cover" />
          </motion.div>
          <motion.div {...fadeUp} className="space-y-4">
            <h2 className="font-heading text-3xl">Nossa missão</h2>
            <p className="leading-relaxed text-muted-foreground">
              Queremos que nenhuma noite termine sem história. Por isso, cada e-book da nossa coleção vem com guias
              de conversa, sugestões de rituais de leitura e materiais que ajudam pais, mães, avós e tias a
              transformarem quinze minutos por dia em laço para a vida.
            </p>
            <p className="leading-relaxed text-muted-foreground">
              Trabalhamos com autores e educadores brasileiros, priorizando histórias que respeitam a infância,
              celebram a diversidade das famílias e cabem no orçamento de uma livraria de bolso digital.
            </p>
            <div className="grid grid-cols-3 gap-4 border-t border-stone-200 pt-5">
              <div>
                <p className="font-heading text-3xl text-primary">{PUBLIC_EBOOKS.length}</p>
                <p className="text-sm text-muted-foreground">e-books no catálogo</p>
              </div>
              <div>
                <p className="font-heading text-3xl text-primary">{new Set(PUBLIC_EBOOKS.map((book) => book.category)).size}</p>
                <p className="text-sm text-muted-foreground">temas para explorar</p>
              </div>
              <div>
                <p className="font-heading text-3xl text-primary">{[...new Set(PUBLIC_EBOOKS.map((book) => book.file_format))].join(" · ")}</p>
                <p className="text-sm text-muted-foreground">formato disponível</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-secondary/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.h2 {...fadeUp} className="font-heading text-3xl">
            O que nos guia
          </motion.h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }, i) => (
              <motion.div
                key={title}
                {...fadeUp}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="rounded-2xl border border-stone-200/80 bg-card p-6"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-heading text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.h2 {...fadeUp} className="font-heading text-3xl">
          Como funciona
        </motion.h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.n}
              {...fadeUp}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="relative rounded-2xl border border-stone-200/80 bg-card p-6"
            >
              <span className="font-heading text-4xl text-primary/25">{s.n}</span>
              <h3 className="mt-2 font-heading text-lg font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <motion.div
          {...fadeUp}
          className="grid items-center gap-10 rounded-3xl bg-[#1C1917] p-8 text-[#FAF7F2] md:p-12 lg:grid-cols-2"
        >
          <div className="space-y-4">
            <Users className="size-8 text-primary" aria-hidden />
            <blockquote className="font-heading text-2xl leading-snug md:text-3xl">
              “Quinze minutos por dia. É tudo o que uma história boa precisa para virar memória de infância.”
            </blockquote>
            <p className="text-sm text-white/70">— Equipe E-book para toda família</p>
            <Link to="/loja" data-testid="sobre-cta" className={buttonVariants({ size: "lg" }) + " mt-2 gap-2"}>
              Explorar a coleção
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <img
            src={READING_IMG}
            alt="Ilustração de leitura em família"
            className="aspect-[4/3] w-full rounded-2xl object-cover"
          />
        </motion.div>
      </section>
    </div>
  );
}
