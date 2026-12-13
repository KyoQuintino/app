// Hand-written mirrors of the backend's Pydantic models — nothing infers across
// the Python boundary, so keep these in sync with backend/models/* in the same edit.

export interface Ebook {
  id: string;
  title: string;
  author: string;
  category: string;
  age_range: string;
  synopsis: string;
  description: string;
  pages: number;
  file_format: string;
  price: number;
  cover_url: string;
  hotmart_url: string;
  featured: boolean;
  on_sale?: boolean;
  sale_price?: number | null;
  views: number;
  clicks: number;
  created_at: string;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  url: string;
  poster_url: string;
}

export interface SiteSettings {
  id: string;
  banner_enabled: boolean;
  banner_text: string;
  whatsapp: string;
  email: string;
  instagram: string;
  spreadsheet_url: string;
  videos: VideoItem[];
}

export interface Novidade {
  id: string;
  title: string;
  date: string | null;
  tipo: string | null;
  resumo: string;
}

export interface SheetSyncResult {
  mode: "import" | "export";
  criados?: number;
  atualizados?: number;
  rows?: number;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  city: string;
  rating: number;
  text: string;
  verified: boolean;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface AdminStats {
  ebooks: number;
  featured: number;
  views_total: number;
  clicks_total: number;
  contact_messages: number;
  unread_messages: number;
  chat_sessions: number;
}

export interface Me {
  user_id: string;
  role: string;
  email?: string;
  env?: string;
}

export interface ChatEntry {
  role: "user" | "assistant";
  content: string;
  recs?: Ebook[];
}
