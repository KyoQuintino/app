import { motion } from "motion/react";
import { Quote } from "lucide-react";
import PageMeta from "@/components/PageMeta";
import { cn } from "@/lib/utils";

const U = (id: string) => `https://images.unsplash.com/${id}?crop=entropy&cs=srgb&fm=jpg&q=85`;

const TILES = [
  { src: U("photo-1543556153-663aaf154a81"), alt: "Família lendo junta na cama", span: "md:col-span-2 md:row-span-2", caption: "A história de antes de dormir" },
  { src: U("photo-1631977807492-75bf1dd900b2"), alt: "Criança folheando um livro ilustrado", span: "", caption: "Primeiras páginas" },
  { src: U("photo-1676107779674-f77343861e81"), alt: "Tablet com e-book ao lado de uma xícara de café", span: "md:row-span-2", caption: "Leitura adulta, momento seu" },
  { src: U("photo-1714646793075-6dbfc604e664"), alt: "Pais lendo com a criança no colo", span: "", caption: "Colo, livro e calma" },
  {
    quote: "Ler junto é abraçar sem pressa.",
    span: "",
  },
  { src: U("photo-1580713863942-bea7b600d515"), alt: "Ilustração de leitura em família", span: "md:col-span-2", caption: "Da tela para a imaginação" },
  { src: "https://images.pexels.com/photos/8546475/pexels-photo-8546475.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", alt: "Leitor digital mostrando um e-book", span: "", caption: "Sua biblioteca, em qualquer tela" },
  { src: "https://images.pexels.com/photos/31145644/pexels-photo-31145644.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940", alt: "Cantinho aconchegante de leitura", span: "md:col-span-2", caption: "Cantinhos que convidam" },
  {
    quote: "Quinze minutos por dia bastam para virar memória de infância.",
    span: "",
  },
];

export default function Galeria() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <PageMeta
        title="Galeria"
        description="Momentos de leitura em família: imagens e cenas dos nossos e-books para inspirar o seu próximo ritual de história."
      />
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Galeria</p>
        <h1 className="font-heading text-4xl md:text-5xl">A vida que mora nas nossas páginas.</h1>
        <p className="text-lg text-muted-foreground">
          Cenas de leitura, cantinhos aconchegantes e detalhes das ilustrações dos nossos e-books.
        </p>
      </div>

      <div className="mt-12 grid auto-rows-[200px] grid-cols-2 gap-4 md:auto-rows-[240px] md:grid-cols-4 md:gap-6">
        {TILES.map((tile, i) => (
          <motion.figure
            key={i}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.4, delay: (i % 4) * 0.05 }}
            className={cn(
              "group relative overflow-hidden rounded-2xl",
              "bg-secondary",
              tile.span,
            )}
            data-testid={`galeria-tile-${i}`}
          >
            {tile.src ? (
              <>
                <img
                  src={tile.src}
                  alt={tile.alt ?? "Momento de leitura"}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent_0%,rgba(28,25,23,0.7)_100%)] p-4 text-sm text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  {tile.caption}
                </figcaption>
              </>
            ) : (
              <div className="flex h-full flex-col justify-between gap-4 bg-primary p-6 text-primary-foreground">
                <Quote className="size-6 opacity-60" aria-hidden />
                <p className="font-heading text-xl leading-snug md:text-2xl">{tile.quote}</p>
              </div>
            )}
          </motion.figure>
        ))}
      </div>
    </div>
  );
}
