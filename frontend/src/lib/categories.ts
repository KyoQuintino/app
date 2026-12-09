import { Baby, BookOpen, Compass, Heart, Users, type LucideIcon } from "lucide-react";

// Espelha as categorias do catálogo (backend/models/ebook.py CATEGORIES).
export const CATEGORIES: { name: string; icon: LucideIcon; blurb: string }[] = [
  { name: "Infantil (0-5)", icon: Baby, blurb: "Primeiras histórias para ler em voz alta" },
  { name: "Contos (6-10)", icon: BookOpen, blurb: "Contos curtos para leitores em formação" },
  { name: "Valores & Família", icon: Heart, blurb: "Afeto, memória e histórias de família" },
  { name: "Guia para Pais", icon: Users, blurb: "Apoio prático para a rotina de leitura" },
  { name: "Aventuras Juvenis", icon: Compass, blurb: "Mistérios e fantasia para os maiores" },
];
