import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { Ebook } from "@/lib/types";

interface CheckoutButtonProps {
  ebook: Ebook;
  label?: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}

// Fire-and-forget click tracking for the Painel's metrics.
export function trackCheckoutClick(ebookId: string): void {
  apiPost(`/ebooks/${ebookId}/click`).catch(() => {
    // tracking must never block the purchase flow
  });
}

// Hotmart checkout trigger. The destination URL is editable in the Painel — while it
// is empty, the button explains itself instead of leading to a broken page.
export default function CheckoutButton({ ebook, label = "Comprar no Hotmart", size = "default", className }: CheckoutButtonProps) {
  const handleClick = () => {
    if (!ebook.hotmart_url) {
      toast.info("Link de pagamento em breve", {
        description: "O responsável da loja pode conectar o checkout da Hotmart a este e-book no Painel.",
      });
      return;
    }
    trackCheckoutClick(ebook.id);
    window.open(ebook.hotmart_url, "_blank", "noopener,noreferrer");
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      data-testid={`checkout-button-${ebook.id}`}
      className={cn(buttonVariants({ size }), "gap-2", className)}
    >
      <ShoppingBag className="size-4" aria-hidden />
      {label}
    </button>
  );
}
