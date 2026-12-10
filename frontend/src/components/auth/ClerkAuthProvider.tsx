import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";

const appearance = {
  variables: {
    colorPrimary: "#C2410C",
    colorBackground: "#FFFFFF",
    colorText: "#1C1917",
    colorTextSecondary: "#57534E",
    colorInput: "#FFFFFF",
    colorInputText: "#1C1917",
    colorBorder: "#E7E0D3",
    borderRadius: "0.75rem",
    fontFamily: "'DM Sans Variable', ui-sans-serif, sans-serif",
  },
};

const BACKEND_URL = (import.meta.env as { VITE_BACKEND_URL?: string }).VITE_BACKEND_URL ?? "";

// Authentication is optional for the public storefront. If Clerk is not configured,
// render the site normally instead of blocking the entire application.
export default function ClerkAuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState<{ publishable_key: string; proxy_url: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/clerk/config`);
        if (!response.ok) return;
        const cfg = await response.json();
        if (!cancelled && cfg.enabled && cfg.publishable_key) setConfig(cfg);
      } catch {
        // Public pages do not depend on the authentication service.
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  if (!config) return <>{children}</>;

  return (
    <ClerkProvider
      publishableKey={config.publishable_key}
      proxyUrl={config.proxy_url || undefined}
      appearance={appearance}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}
