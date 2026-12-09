import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { apiGet } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import type { SiteSettings } from "@/lib/types";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AssistantWidget from "@/components/AssistantWidget";

// Clears the react-query cache when a user signs out, so one account's admin
// data never renders for the next person on this browser.
function SessionCacheGuard() {
  const { isSignedIn } = useAuth();
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (isSignedIn) {
      wasSignedIn.current = true;
    } else if (wasSignedIn.current) {
      queryClient.clear();
      wasSignedIn.current = false;
    }
  }, [isSignedIn]);
  return null;
}

function AnnouncementBanner() {
  const { data } = useQuery({
    queryKey: ["settings"],
    queryFn: () => apiGet<SiteSettings>("/settings"),
    retry: false,
    staleTime: 60_000,
  });
  if (!data?.banner_enabled || !data.banner_text) return null;
  return (
    <div data-testid="announcement-banner" className="bg-primary px-4 py-2 text-center text-xs text-primary-foreground sm:text-sm">
      <Sparkles className="mr-1.5 inline size-4" aria-hidden />
      {data.banner_text}
    </div>
  );
}

export default function SiteLayout() {
  const { pathname } = useLocation();
  const hideAssistant = pathname.startsWith("/painel");

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <SessionCacheGuard />
      <AnnouncementBanner />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {hideAssistant ? null : <AssistantWidget />}
    </div>
  );
}
