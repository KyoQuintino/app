import { useEffect } from "react";
import { useLocation, Outlet } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { SiteSettings } from "@/lib/types";
import { PublicSiteContent } from "@/components/painel/SiteEditor";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AssistantWidget from "@/components/AssistantWidget";

function AnnouncementBanner() {
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => apiGet<SiteSettings>("/settings"), retry: false, staleTime: 60_000 });
  if (!data?.banner_enabled || !data.banner_text) return null;
  return <div data-testid="announcement-banner" className="bg-primary px-4 py-2 text-center text-xs text-primary-foreground sm:text-sm"><Sparkles className="mr-1.5 inline size-4" aria-hidden />{data.banner_text}</div>;
}

export default function SiteLayout() {
  const { pathname } = useLocation();
  const hideAssistant = pathname.startsWith("/painel");
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => apiGet<SiteSettings>("/settings"), retry: false, staleTime: 60_000 });
  useEffect(() => {
    const root = document.documentElement;
    const theme = data?.site_theme ?? {};
    const vars: Record<string, string> = { primary: "--primary", background: "--background", foreground: "--foreground", secondary: "--secondary" };
    for (const [key, cssVar] of Object.entries(vars)) {
      const value = theme[key];
      if (value && /^#[0-9a-fA-F]{6}$/.test(value)) root.style.setProperty(cssVar, value);
      else root.style.removeProperty(cssVar);
    }
  }, [data?.site_theme]);
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <AnnouncementBanner />
      <Header />
      <main className="flex-1"><Outlet /><PublicSiteContent /></main>
      <Footer />
      {hideAssistant ? null : <AssistantWidget />}
    </div>
  );
}
