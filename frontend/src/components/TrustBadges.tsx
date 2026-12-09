import { HeartHandshake, ShieldCheck, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

// Trust seals required by the design guidelines, next to every checkout area.
export default function TrustBadges({ tone = "light", className }: { tone?: "light" | "inverse"; className?: string }) {
  const toneClass = tone === "inverse" ? "text-white/80" : "text-muted-foreground";
  const items = [
    { icon: ShieldCheck, label: "Compra segura via Hotmart" },
    { icon: Zap, label: "Acesso imediato por e-mail" },
    { icon: HeartHandshake, label: "Garantia de 7 dias" },
  ];
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-5 gap-y-2", className)}>
      {items.map(({ icon: Icon, label }) => (
        <li key={label} className={cn("inline-flex items-center gap-1.5 text-xs", toneClass)}>
          <Icon className="size-4 text-green-700" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}
