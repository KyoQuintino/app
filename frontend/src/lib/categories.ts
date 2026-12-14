import { BookOpen, BriefcaseBusiness, Brain, Heart, MessageCircle, Users, type LucideIcon } from "lucide-react";

// Grupos editoriais alinhados às categorias reais do catálogo público.
export const CATEGORIES: { name: string; icon: LucideIcon; blurb: string }[] = [
  { name: "Família e Educação", icon: Users, blurb: "Leituras para aproximar gerações e apoiar a família" },
  { name: "Fé e Espiritualidade", icon: Heart, blurb: "Reflexões, estudos bíblicos e devocionais" },
  { name: "Desenvolvimento Pessoal", icon: Brain, blurb: "Autoconhecimento, foco, coragem e propósito" },
  { name: "Bem-estar e Hábitos", icon: BookOpen, blurb: "Ideias práticas para uma rotina mais consciente" },
  { name: "Comunicação e Liderança", icon: MessageCircle, blurb: "Relações humanas, estratégia e liderança" },
  { name: "Trabalho e Empreendedorismo", icon: BriefcaseBusiness, blurb: "Organização, trabalho e novas oportunidades" },
];

export function getCategoryGroup(category: string): string {
  const value = category.toLocaleLowerCase("pt-BR");

  if (/família|infância|pais|crianç|casamento|educação/.test(value)) return "Família e Educação";
  if (/fé|crist|bíbl|devocional|espiritual|oração|sabedoria/.test(value)) return "Fé e Espiritualidade";
  if (/bem-estar|hábitos naturais|saúde|detox|sucos/.test(value)) return "Bem-estar e Hábitos";
  if (/comunicação|linguagem corporal|relações humanas|liderança|estratégia|filosofia|história das ideias|networking/.test(value)) return "Comunicação e Liderança";
  if (/renda extra|empreendedorismo|trabalho|prosperidade|organização pessoal/.test(value)) return "Trabalho e Empreendedorismo";

  return "Desenvolvimento Pessoal";
}
