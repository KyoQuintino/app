import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { SiteSettings } from "@/lib/types";
import { Link, NavLink } from "react-router-dom";
import { BookOpenText, Lock, Menu, ShoppingBag } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { slug } from "@/lib/format";

export const NAV_LINKS = [
  { to: "/loja", label: "Loja" },
  { to: "/vitrine", label: "Vitrine" },
  { to: "/sobre", label: "Sobre" },
  { to: "/galeria", label: "Galeria" },
  { to: "/depoimentos", label: "Depoimentos" },
  { to: "/videos", label: "Vídeos" },
  { to: "/faq", label: "FAQ" },
  { to: "/contato", label: "Contato" },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "rounded-md px-2 py-1.5 text-sm transition-colors duration-200",
    isActive ? "font-medium text-primary" : "text-foreground/70 hover:text-foreground",
  );

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: () => apiGet<SiteSettings>("/settings"), retry: false, staleTime: 60_000 });
  const brandName = settings?.site_brand?.name || "E-book para toda família";
  const logoUrl = settings?.site_brand?.logo_url;
  const siteLinks = [...NAV_LINKS, ...Object.entries(settings?.site_content ?? {}).filter(([path]) => path.startsWith("/pagina/")).map(([to, page]) => ({ to, label: page.title || to.split("/").pop() || "Página" }))];

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" data-testid="header-brand-link" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            {logoUrl ? <img src={logoUrl} alt="" className="size-9 rounded-lg object-contain" /> : <BookOpenText className="size-5" aria-hidden />}
          </span>
          <span className="font-heading text-base font-semibold leading-tight sm:text-lg">
            {brandName}
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navegação principal">
          {siteLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass} data-testid={`nav-link-${slug(l.label)}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/painel"
            data-testid="painel-link"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden gap-1.5 md:inline-flex")}
          >
            <Lock className="size-4" aria-hidden />
            Painel
          </Link>
          <Link
            to="/loja"
            data-testid="header-cta-button"
            className={cn(buttonVariants({ size: "sm" }), "hidden gap-1.5 sm:inline-flex")}
          >
            <ShoppingBag className="size-4" aria-hidden />
            Comprar Agora
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMenuOpen(true)}
            data-testid="mobile-menu-button"
            aria-label="Abrir menu"
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="flex w-80 flex-col gap-2 overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-left font-heading">Menu</SheetTitle>
          </SheetHeader>
          <nav className="flex flex-col gap-1 px-2" aria-label="Menu móvel">
            {siteLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-3 text-base transition-colors",
                    isActive ? "bg-secondary font-medium text-primary" : "text-foreground/80 hover:bg-secondary",
                  )
                }
                data-testid={`mobile-link-${slug(l.label)}`}
              >
                {l.label === "FAQ" ? "Perguntas Frequentes" : l.label}
              </NavLink>
            ))}
            <NavLink
              to="/painel"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-3 text-base text-foreground/80 hover:bg-secondary"
              data-testid="mobile-link-painel"
            >
              Painel
            </NavLink>
          </nav>
          <div className="mt-auto p-4">
            <Link
              to="/loja"
              onClick={() => setMenuOpen(false)}
              data-testid="mobile-cta-button"
              className={cn(buttonVariants({ size: "lg" }), "w-full gap-2")}
            >
              <ShoppingBag className="size-4" aria-hidden />
              Comprar Agora
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
