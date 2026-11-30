import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AdminUser,
  CartItem,
  Category,
  CustomerReview,
  Language,
  PlatformStats,
  PortfolioProject,
  Product,
  ServiceItem,
  SiteSettings,
} from '../types';
import { translations, type TranslationKeys } from '../translations';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: TranslationKeys;
  settings: SiteSettings;
  categories: Category[];
  services: ServiceItem[];
  featuredProducts: Product[];
  featuredProjects: PortfolioProject[];
  reviews: CustomerReview[];
  stats: PlatformStats;
  loadingBootstrap: boolean;
  refreshBootstrap: () => Promise<void>;
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQty: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  adminToken: string | null;
  adminUser: AdminUser | null;
  setAdminSession: (token: string | null, user: AdminUser | null) => void;
  toasts: ToastState[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const defaultSettings: SiteSettings = {
  business_name: 'ISLOMJON TECH',
  slogan_uz: 'Texnologiya va ishonch — bitta manzilda.',
  slogan_ru: 'Технологии и доверие — всё в одном месте.',
  slogan_en: 'Technology and Trust — All in One Place.',
  hero_headline_uz: 'ISLOMJON TECH — Aqlli Texnologiya. Ishonli Yechimlar.',
  hero_headline_ru: 'ISLOMJON TECH — Умные технологии. Надёжные решения.',
  hero_headline_en: 'ISLOMJON TECH — Smart Technology. Reliable Solutions.',
  phone_number: '',
  telegram_url: '',
  instagram_url: '',
  working_hours_uz: '',
  working_hours_ru: '',
  working_hours_en: '',
  location_uz: '',
  location_ru: '',
  location_en: '',
  default_language: 'uz',
};

const defaultStats: PlatformStats = {
  activeServices: 0,
  catalogProducts: 0,
  portfolioProjects: 0,
  completedOrders: 0,
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('uz');
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [featuredProjects, setFeaturedProjects] = useState<PortfolioProject[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [stats, setStats] = useState<PlatformStats>(defaultStats);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Security: Admin token strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  const [toasts, setToasts] = useState<ToastState[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    document.documentElement.lang = nextLang;
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) throw new Error('Failed to load platform data');
      const data = await res.json();
      if (data.settings) {
        setSettings((prev) => ({ ...prev, ...data.settings }));
        if (
          data.settings.default_language &&
          ['uz', 'ru', 'en'].includes(data.settings.default_language)
        ) {
          // Only apply server default on initial boot if user hasn't manually changed
          setLangState((current) => current || (data.settings.default_language as Language));
        }
      }
      setCategories(data.categories || []);
      setServices(data.services || []);
      setFeaturedProducts(data.featuredProducts || []);
      setFeaturedProjects(data.featuredProjects || []);
      setReviews(data.reviews || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      console.error('Bootstrap error:', err);
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (product.stock_quantity <= 0) return;
      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock_quantity, existing.quantity + quantity);
          return prev.map((item) =>
            item.product.id === product.id ? { ...item, quantity: nextQty } : item
          );
        }
        return [...prev, { product, quantity: Math.min(product.stock_quantity, quantity) }];
      });
      showToast(translations[lang].market.addedToast, 'success');
    },
    [lang, showToast]
  );

  const updateCartQty = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stock_quantity, quantity) }
          : item
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const setAdminSession = useCallback((token: string | null, user: AdminUser | null) => {
    setAdminToken(token);
    setAdminUser(user);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: translations[lang],
        settings,
        categories,
        services,
        featuredProducts,
        featuredProjects,
        reviews,
        stats,
        loadingBootstrap,
        refreshBootstrap,
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        adminToken,
        adminUser,
        setAdminSession,
        toasts,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
