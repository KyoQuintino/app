import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, SearchX } from "lucide-react";
import PageMeta from "@/components/PageMeta";
import EbookCard from "@/components/EbookCard";
import { apiGet } from "@/lib/api";
import { CATEGORIES, getCategoryGroup } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Ebook } from "@/lib/types";
import { PUBLIC_EBOOKS } from "@/lib/publicCatalog";

type Sort = "relevancia" | "preco-asc" | "preco-desc" | "titulo";

export default function Loja() {
  const [params] = useSearchParams();
  const [categoria, setCategoria] = useState(params.get("categoria") ?? "todos");

  useEffect(() => {
    setCategoria(params.get("categoria") ?? "todos");
  }, [params]);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("titulo");

  const { data } = useQuery({
    queryKey: ["ebooks"],
    // Mostra o catálogo local imediatamente; a API atualiza em segundo plano.
    // Assim a vitrine não fica presa nos skeletons quando a API demora.
    initialData: PUBLIC_EBOOKS,
    placeholderData: PUBLIC_EBOOKS,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        const items = await apiGet<Ebook[]>("/ebooks");
        return items.length ? items : PUBLIC_EBOOKS;
      } catch {
        return PUBLIC_EBOOKS;
      }
    },
  });

  const catalog = data?.length ? data : PUBLIC_EBOOKS;

  const filtered = (() => {
    let list = [...catalog];
    if (categoria !== "todos") list = list.filter((e) => getCategoryGroup(e.category) === categoria);
    const term = q.trim().toLowerCase();
    if (term) {
      list = list.filter((e) =>
        [e.title, e.author, e.synopsis].some((field) => field.toLowerCase().includes(term)),
      );
    }
    switch (sort) {
      case "preco-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "preco-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "titulo":
        list.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return list;
  })();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 md:py-20">
      <PageMeta
        title="Loja"
        description="Catálogo completo de e-books para toda a família: infantil, contos, valores, guias para pais e aventuras juvenis."
      />

      <div className="max-w-2xl space-y-3">
        <h1 className="font-heading text-4xl md:text-5xl">A Estante</h1>
        <p className="text-lg text-muted-foreground">
          Todos os e-books em PDF e ePub, com entrega imediata por e-mail e garantia de 7 dias.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:mt-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por título, autor ou tema…"
              data-testid="store-search-input"
              className="pl-9"
              aria-label="Buscar e-books"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger className="sm:w-52" data-testid="store-sort-select" aria-label="Ordenar catálogo">
              <SelectValue>{sort === "relevancia" ? "Relevância" : sort === "preco-asc" ? "Menor preço" : sort === "preco-desc" ? "Maior preço" : "Título (A–Z)"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevancia">Relevância</SelectItem>
              <SelectItem value="preco-asc">Menor preço</SelectItem>
              <SelectItem value="preco-desc">Maior preço</SelectItem>
              <SelectItem value="titulo">Título (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoria">
          {["todos", ...CATEGORIES.map((c) => c.name)].map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategoria(name)}
              data-testid={`store-category-${name === "todos" ? "todos" : name}`}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors duration-200",
                categoria === name
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-stone-200 bg-card text-foreground/70 hover:border-primary/50 hover:text-foreground",
              )}
            >
              {name === "todos" ? "Todos" : name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 p-12 text-center" data-testid="store-empty">
          <SearchX className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-heading text-lg font-semibold">Nenhum e-book encontrado</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Tente outro termo de busca ou remova os filtros para ver toda a coleção.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6" data-testid="store-grid">
          {data
            ? filtered.map((ebook) => <EbookCard key={ebook.id} ebook={ebook} />)
            : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div key={i} className="animate-pulse overflow-hidden rounded-xl bg-card sm:rounded-2xl">
                  <div className="aspect-[2/3] bg-stone-200" />
                  <div className="space-y-2 p-3 sm:p-4">
                    <div className="h-3 w-1/3 rounded bg-stone-200" />
                    <div className="h-4 w-3/4 rounded bg-stone-200" />
                  </div>
                </div>
              ))}
        </div>
      )}
    </div>
  );
}
