export type Language = 'uz' | 'ru' | 'en';

export interface Category {
  id: number;
  slug: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  sort_order: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_slug?: string;
  category_uz?: string;
  category_ru?: string;
  category_en?: string;
  slug: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  price: number;
  stock_quantity: number;
  is_featured: number;
  is_active: number;
  image_url: string;
}

export interface ServiceItem {
  id: number;
  service_type: 'phone_service' | 'web_studio';
  slug: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  features_uz: string;
  features_ru: string;
  features_en: string;
  starting_price: number;
  estimated_time_uz: string;
  estimated_time_ru: string;
  estimated_time_en: string;
  image_url: string;
  is_active: number;
  sort_order: number;
}

export interface PortfolioProject {
  id: number;
  title_uz: string;
  title_ru: string;
  title_en: string;
  category: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  technologies: string;
  live_url: string;
  image_url: string;
  status: 'Live' | 'In Development' | 'Case Study';
  is_featured: number;
}

export interface CustomerReview {
  id: number;
  author_name: string;
  service_area: string;
  order_code?: string;
  comment: string;
  is_approved?: number;
  created_at: string;
}

export interface SiteSettings {
  business_name: string;
  slogan_uz: string;
  slogan_ru: string;
  slogan_en: string;
  hero_headline_uz: string;
  hero_headline_ru: string;
  hero_headline_en: string;
  phone_number: string;
  telegram_url: string;
  instagram_url: string;
  working_hours_uz: string;
  working_hours_ru: string;
  working_hours_en: string;
  location_uz: string;
  location_ru: string;
  location_en: string;
  telegram_chat_id?: string;
  default_language: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface PlatformStats {
  activeServices: number;
  catalogProducts: number;
  portfolioProjects: number;
  completedOrders: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}
