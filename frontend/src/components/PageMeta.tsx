import { useEffect } from "react";

// Per-page <title> + meta description in pt-BR (basic SEO without a helmet library).
export default function PageMeta({ title, description }: { title: string; description?: string }) {
  useEffect(() => {
    document.title = `${title} — E-book para toda família`;
    if (description) {
      const tag = document.querySelector('meta[name="description"]');
      if (tag) tag.setAttribute("content", description);
    }
  }, [title, description]);
  return null;
}
