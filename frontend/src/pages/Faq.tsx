import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ChevronDown, HeartHandshake } from "lucide-react";
import PageMeta from "@/components/PageMeta";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Como recebo meu e-book após a compra?",
    a: "Assim que o pagamento é confirmado, o link de download é enviado automaticamente para o seu e-mail. Todo o processo leva segundos e você pode começar a ler imediatamente.",
  },
  {
    q: "Em quais formatos os e-books estão disponíveis?",
    a: "Todos os títulos vêm em PDF e ePub. Isso significa que funcionam em celular, tablet, computador, Kindle e nos principais leitores digitais — escolha o formato que preferir no download.",
  },
  {
    q: "O pagamento é seguro?",
    a: "Sim. Todo o pagamento é processado pela Hotmart, uma das maiores plataformas de produtos digitais do mundo, com criptografia de ponta a ponta. Seus dados de cartão nunca passam pela nossa loja.",
  },
  {
    q: "E se eu não gostar do e-book?",
    a: "Você tem 7 dias de garantia incondicional. Se o título não for o que esperava, basta solicitar o reembolso diretamente na plataforma Hotmart e devolvemos 100% do valor.",
  },
  {
    q: "Posso baixar em mais de um dispositivo?",
    a: "Sim! O e-book é seu: baixe no celular, no tablet e no computador da família. Recomendamos salvar uma cópia de segurança na nuvem para não perder nenhum título.",
  },
  {
    q: "Os e-books servem para presentear?",
    a: "Servem e muito! Você pode presentear baixando o arquivo e enviando para quem você ama — ou presenteando com uma indicação: nosso assistente ajuda a escolher o título perfeito para cada idade.",
  },
  {
    q: "Vocês oferecem descontos para escolas ou entidades?",
    a: "Sim, temos condições especiais para escolas, bibliotecas comunitárias e ONGs. Fale conosco pela página de Contato descrevendo sua necessidade e retornaremos em até 1 dia útil.",
  },
  {
    q: "Não encontrei a resposta que procurava. E agora?",
    a: "Estamos à disposição! Acesse a página de Contato e envie sua pergunta — respondemos rapidamente, com prazer de virar conversa.",
  },
];

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
      <PageMeta
        title="Perguntas Frequentes"
        description="Dúvidas sobre entrega, formatos PDF e ePub, segurança do pagamento via Hotmart e garantia de 7 dias."
      />
      <div className="space-y-3 text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Perguntas Frequentes</p>
        <h1 className="font-heading text-4xl md:text-5xl">Tudo o que as famílias costumam perguntar.</h1>
        <p className="text-lg text-muted-foreground">Não achou sua dúvida? Fale conosco pelo fim desta página.</p>
      </div>

      <div className="mt-12 space-y-3">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: i * 0.03 }}
              className="overflow-hidden rounded-2xl border border-stone-200/80 bg-card"
            >
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                data-testid={`faq-item-${i}`}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
              >
                <span className="font-heading text-base font-semibold md:text-lg">{f.q}</span>
                <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-300", isOpen && "rotate-180")} aria-hidden />
              </button>
              {isOpen ? (
                <p className="px-6 pb-6 text-sm leading-relaxed text-muted-foreground md:text-[15px]">{f.a}</p>
              ) : null}
            </motion.div>
          );
        })}
      </div>

      <div className="mt-12 flex flex-col items-center gap-4 rounded-3xl bg-secondary p-8 text-center" data-testid="faq-contact-cta">
        <HeartHandshake className="size-8 text-primary" aria-hidden />
        <h2 className="font-heading text-2xl">Ainda tem dúvida?</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Escreva para a gente — adoramos conversar sobre leitura em família, presentes e parcerias.
        </p>
        <Link to="/contato" data-testid="faq-contact-link" className="text-sm font-medium text-primary hover:underline">
          Ir para a página de Contato →
        </Link>
      </div>
    </div>
  );
}
