import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Category, CustomerReview, PortfolioProject, Product, ServiceItem } from '../types';
import { MediaImage } from '../components/MediaImage';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'portfolio'
  | 'services'
  | 'trades'
  | 'settings';

interface OrderRecord {
  id: number;
  order_code: string;
  order_category: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  device_brand: string;
  device_model: string;
  problem_description: string;
  preferred_contact: string;
  total_amount: number;
  internal_notes: string;
  payment_status: string;
  payment_amount: number;
  created_at: string;
  items: Array<{ id: number; item_name: string; quantity: number; unit_price: number }>;
}

interface TradeRecord {
  id: number;
  submission_code: string;
  customer_name: string;
  phone: string;
  preferred_contact: string;
  device_model: string;
  storage_capacity: string;
  condition_grade: string;
  asking_price: number;
  description: string;
  photo_urls: string;
  status: string;
  internal_notes: string;
  created_at: string;
}

interface ContactRecord {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export function AdminPage() {
  const { t, adminToken, adminUser, setAdminSession, showToast, refreshBootstrap } = useApp();

  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsSetup: boolean;
    envPasscodeConfigured: boolean;
  }>({ loading: true, needsSetup: false, envPasscodeConfigured: false });

  // Auth forms
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Data states
  const [overview, setOverview] = useState<{
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalProducts: number;
    totalPortfolio: number;
    totalTrades: number;
    unreadMessages: number;
    recordedRevenue: number;
    recentOrders: OrderRecord[];
  } | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioProject[]>([]);
  const [editingProject, setEditingProject] = useState<{
    id?: number;
    titleUz: string;
    titleRu: string;
    titleEn: string;
    category: string;
    descriptionUz: string;
    descriptionRu: string;
    descriptionEn: string;
    technologiesText: string;
    liveUrl: string;
    imageUrl: string;
    status: 'Live' | 'In Development' | 'Case Study';
    isFeatured: boolean;
  } | null>(null);

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [editingService, setEditingService] = useState<{
    id?: number;
    serviceType: 'phone_service' | 'web_studio';
    titleUz: string;
    titleRu: string;
    titleEn: string;
    descriptionUz: string;
    descriptionRu: string;
    descriptionEn: string;
    startingPrice: number;
    estimatedTimeUz: string;
    estimatedTimeRu: string;
    estimatedTimeEn: string;
    isActive: boolean;
  } | null>(null);

  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [messages, setMessages] = useState<ContactRecord[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);

  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});
  const [telegramBotConfigured, setTelegramBotConfigured] = useState(false);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    }),
    [adminToken]
  );

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) =>
        setAuthStatus({
          loading: false,
          needsSetup: Boolean(d.needsSetup),
          envPasscodeConfigured: Boolean(d.envPasscodeConfigured),
        })
      )
      .catch(() =>
        setAuthStatus({ loading: false, needsSetup: false, envPasscodeConfigured: false })
      );
  }, []);

  const loadTabData = useCallback(async () => {
    if (!adminToken) return;
    try {
      if (activeTab === 'overview') {
        const res = await fetch('/api/admin/overview', { headers: authHeaders() });
        if (res.ok) setOverview(await res.json());
      } else if (activeTab === 'orders') {
        const params = new URLSearchParams();
        if (orderSearch.trim()) params.set('search', orderSearch.trim());
        if (orderStatusFilter !== 'all') params.set('status', orderStatusFilter);
        const res = await fetch(`/api/admin/orders?${params.toString()}`, {
          headers: authHeaders(),
        });
        if (res.ok) setOrders(await res.json());
      } else if (activeTab === 'products') {
        const res = await fetch('/api/admin/products', { headers: authHeaders() });
        if (res.ok) {
          const d = await res.json();
          setProducts(d.products || []);
          setCategories(d.categories || []);
        }
      } else if (activeTab === 'portfolio') {
        const res = await fetch('/api/admin/portfolio', { headers: authHeaders() });
        if (res.ok) setPortfolio(await res.json());
      } else if (activeTab === 'services') {
        const res = await fetch('/api/admin/services', { headers: authHeaders() });
        if (res.ok) setServices(await res.json());
      } else if (activeTab === 'trades') {
        const [tr, ms, rv] = await Promise.all([
          fetch('/api/admin/trades', { headers: authHeaders() }).then((r) => r.json()),
          fetch('/api/admin/messages', { headers: authHeaders() }).then((r) => r.json()),
          fetch('/api/admin/reviews', { headers: authHeaders() }).then((r) => r.json()),
        ]);
        setTrades(Array.isArray(tr) ? tr : []);
        setMessages(Array.isArray(ms) ? ms : []);
        setReviews(Array.isArray(rv) ? rv : []);
      } else if (activeTab === 'settings') {
        const res = await fetch('/api/admin/settings', { headers: authHeaders() });
        if (res.ok) {
          const d = await res.json();
          setSettingsForm(d.settings || {});
          setTelegramBotConfigured(Boolean(d.telegramBotConfigured));
        }
      }
    } catch {
      showToast('Failed to load dashboard data', 'error');
    }
  }, [adminToken, activeTab, orderSearch, orderStatusFilter, authHeaders, showToast]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  async function handleSetupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName.trim(),
          email: authEmail.trim(),
          password: authPassword,
          setupPasscode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Setup failed', 'error');
        return;
      }
      setAdminSession(data.token, data.user);
      setAuthStatus((s) => ({ ...s, needsSetup: false }));
      setAuthPassword('');
      showToast(t.admin.savedOk, 'success');
    } catch {
      showToast('Network error', 'error');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail.trim(), password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Login failed', 'error');
        return;
      }
      setAdminSession(data.token, data.user);
      setAuthPassword('');
    } catch {
      showToast('Network error', 'error');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    if (adminToken) {
      await fetch('/api/auth/logout', { method: 'POST', headers: authHeaders() }).catch(() => {});
    }
    setAdminSession(null, null);
  }

  async function handleImageUpload(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append('image', file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Upload failed', 'error');
      return null;
    }
    return data.url;
  }

  async function updateOrder(
    orderId: number,
    payload: { status: string; internalNotes: string; paymentStatus: string; paymentAmount: number }
  ) {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      showToast('Update failed', 'error');
      return;
    }
    showToast(t.admin.savedOk, 'success');
    loadTabData();
    refreshBootstrap();
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    const isEdit = Boolean(editingProduct.id);
    const url = isEdit ? `/api/admin/products/${editingProduct.id}` : '/api/admin/products';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify({
        categoryId: Number(editingProduct.category_id || categories[0]?.id),
        nameUz: editingProduct.name_uz || '',
        nameRu: editingProduct.name_ru || editingProduct.name_uz || '',
        nameEn: editingProduct.name_en || editingProduct.name_uz || '',
        descriptionUz: editingProduct.description_uz || '',
        descriptionRu: editingProduct.description_ru || editingProduct.description_uz || '',
        descriptionEn: editingProduct.description_en || editingProduct.description_uz || '',
        price: Number(editingProduct.price || 0),
        stockQuantity: Number(editingProduct.stock_quantity || 0),
        isFeatured: Boolean(editingProduct.is_featured),
        isActive: editingProduct.is_active !== 0,
        imageUrl: editingProduct.image_url || '',
      }),
    });

    if (!res.ok) {
      const d = await res.json();
      showToast(d.error || 'Failed to save product', 'error');
      return;
    }
    showToast(t.admin.savedOk, 'success');
    setEditingProduct(null);
    loadTabData();
    refreshBootstrap();
  }

  async function deleteProduct(id: number) {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showToast(t.admin.savedOk, 'success');
      loadTabData();
      refreshBootstrap();
    }
  }

  async function saveProject(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProject) return;
    const isEdit = Boolean(editingProject.id);
    const url = isEdit ? `/api/admin/portfolio/${editingProject.id}` : '/api/admin/portfolio';
    const method = isEdit ? 'PUT' : 'POST';

    const technologies = editingProject.technologiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify({
        titleUz: editingProject.titleUz,
        titleRu: editingProject.titleRu || editingProject.titleUz,
        titleEn: editingProject.titleEn || editingProject.titleUz,
        category: editingProject.category,
        descriptionUz: editingProject.descriptionUz,
        descriptionRu: editingProject.descriptionRu || editingProject.descriptionUz,
        descriptionEn: editingProject.descriptionEn || editingProject.descriptionUz,
        technologies,
        liveUrl: editingProject.liveUrl,
        imageUrl: editingProject.imageUrl,
        status: editingProject.status,
        isFeatured: editingProject.isFeatured,
      }),
    });

    if (!res.ok) {
      const d = await res.json();
      showToast(d.error || 'Failed to save project', 'error');
      return;
    }
    showToast(t.admin.savedOk, 'success');
    setEditingProject(null);
    loadTabData();
    refreshBootstrap();
  }

  async function deleteProject(id: number) {
    const res = await fetch(`/api/admin/portfolio/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showToast(t.admin.savedOk, 'success');
      loadTabData();
      refreshBootstrap();
    }
  }

  async function saveService(e: React.FormEvent) {
    e.preventDefault();
    if (!editingService) return;
    const isEdit = Boolean(editingService.id);
    const url = isEdit ? `/api/admin/services/${editingService.id}` : '/api/admin/services';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(editingService),
    });

    if (!res.ok) {
      const d = await res.json();
      showToast(d.error || 'Failed to save service', 'error');
      return;
    }
    showToast(t.admin.savedOk, 'success');
    setEditingService(null);
    loadTabData();
    refreshBootstrap();
  }

  async function toggleServiceActive(svc: ServiceItem) {
    await fetch(`/api/admin/services/${svc.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({
        titleUz: svc.title_uz,
        titleRu: svc.title_ru,
        titleEn: svc.title_en,
        descriptionUz: svc.description_uz,
        descriptionRu: svc.description_ru,
        descriptionEn: svc.description_en,
        startingPrice: svc.starting_price,
        estimatedTimeUz: svc.estimated_time_uz,
        estimatedTimeRu: svc.estimated_time_ru,
        estimatedTimeEn: svc.estimated_time_en,
        isActive: svc.is_active !== 1,
      }),
    });
    loadTabData();
    refreshBootstrap();
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ settings: settingsForm }),
    });
    if (!res.ok) {
      const d = await res.json();
      showToast(d.error || 'Failed to save settings', 'error');
      return;
    }
    showToast(t.admin.savedOk, 'success');
    refreshBootstrap();
  }

  if (authStatus.loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#9AAEC3]">
        {t.common.loading}
      </div>
    );
  }

  // Unauthenticated Auth / First-Run Setup Gate
  if (!adminToken || !adminUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-2xl bg-[#10243D] border border-white/15 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#35C9FF]/15 border border-[#35C9FF]/30 flex items-center justify-center text-[#35C9FF]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                {authStatus.needsSetup ? t.admin.setupTitle : t.admin.loginTitle}
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-[#9AAEC3] leading-relaxed">
            {authStatus.needsSetup ? t.admin.setupSubtitle : t.admin.loginSubtitle}
          </p>

          <form
            onSubmit={authStatus.needsSetup ? handleSetupSubmit : handleLoginSubmit}
            className="mt-6 space-y-4"
          >
            {authStatus.needsSetup && (
              <div>
                <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                  {t.admin.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                {t.admin.email}
              </label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                {t.admin.password}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              />
            </div>

            {authStatus.needsSetup && authStatus.envPasscodeConfigured && (
              <div>
                <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                  {t.admin.setupPasscode}
                </label>
                <input
                  type="password"
                  required
                  value={setupPasscode}
                  onChange={(e) => setSetupPasscode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {authStatus.needsSetup ? t.admin.createAdminBtn : t.admin.signInBtn}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: t.admin.tabs.overview, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: t.admin.tabs.orders, icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'products', label: t.admin.tabs.products, icon: <Package className="w-4 h-4" /> },
    { id: 'portfolio', label: t.admin.tabs.portfolio, icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'services', label: t.admin.tabs.services, icon: <Wrench className="w-4 h-4" /> },
    { id: 'trades', label: t.admin.tabs.trades, icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'settings', label: t.admin.tabs.settings, icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#050E1B] p-4 flex flex-col justify-between">
        <div>
          <div className="px-3 py-2 mb-3 border-b border-white/10">
            <div className="text-xs text-[#9AAEC3]">{t.admin.title}</div>
            <div className="text-sm font-bold text-white truncate">{adminUser.name}</div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#35C9FF] text-[#071426]'
                    : 'text-[#E8EEF5]/85 hover:bg-[#10243D] hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 hidden lg:flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold text-rose-300 hover:bg-rose-950/50 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {t.admin.signOut}
        </button>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        {/* OVERVIEW */}
        {activeTab === 'overview' && overview && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl font-bold text-white">
                {t.admin.tabs.overview}
              </h1>
              <button
                type="button"
                onClick={handleLogout}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs text-rose-300"
              >
                <LogOut className="w-4 h-4" />
                {t.admin.signOut}
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <div className="rounded-xl bg-[#10243D] border border-white/10 p-4">
                <div className="text-xs text-[#9AAEC3]">{t.admin.kpi.totalOrders}</div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-white">
                  {overview.totalOrders}
                </div>
              </div>
              <div className="rounded-xl bg-[#10243D] border border-white/10 p-4">
                <div className="text-xs text-[#9AAEC3]">{t.admin.kpi.pendingOrders}</div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-amber-400">
                  {overview.pendingOrders}
                </div>
              </div>
              <div className="rounded-xl bg-[#10243D] border border-white/10 p-4">
                <div className="text-xs text-[#9AAEC3]">{t.admin.kpi.completedOrders}</div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-400">
                  {overview.completedOrders}
                </div>
              </div>
              <div className="rounded-xl bg-[#10243D] border border-white/10 p-4">
                <div className="text-xs text-[#9AAEC3]">{t.admin.kpi.totalProducts}</div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-white">
                  {overview.totalProducts}
                </div>
              </div>
              <div className="rounded-xl bg-[#10243D] border border-white/10 p-4">
                <div className="text-xs text-[#9AAEC3]">{t.admin.kpi.totalPortfolio}</div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-white">
                  {overview.totalPortfolio}
                </div>
              </div>
              <div className="rounded-xl bg-[#10243D] border border-[#35C9FF]/30 p-4">
                <div className="text-xs text-[#9AAEC3]">{t.admin.kpi.revenue}</div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#35C9FF]">
                  ${overview.recordedRevenue.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#10243D] border border-white/10 overflow-hidden">
              <div className="px-5 py-4 border-b border-white/10 font-display text-sm font-bold text-white">
                {t.admin.tabs.orders}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071426] text-[#9AAEC3]">
                    <tr>
                      <th className="px-4 py-3 font-medium">ID</th>
                      <th className="px-4 py-3 font-medium">{t.phoneService.customerName}</th>
                      <th className="px-4 py-3 font-medium">{t.phoneService.phone}</th>
                      <th className="px-4 py-3 font-medium">Category</th>
                      <th className="px-4 py-3 font-medium text-right">Amount</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {overview.recentOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-mono-tabular text-[#35C9FF]">
                          {ord.order_code}
                        </td>
                        <td className="px-4 py-3 text-white font-medium">{ord.customer_name}</td>
                        <td className="px-4 py-3 font-mono-tabular text-[#E8EEF5]">
                          {ord.customer_phone}
                        </td>
                        <td className="px-4 py-3 text-[#9AAEC3]">{ord.order_category}</td>
                        <td className="px-4 py-3 font-mono-tabular text-right text-white">
                          ${Number(ord.total_amount).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-[#E8EEF5]">
                          {t.admin.statuses[ord.status as keyof typeof t.admin.statuses] ||
                            ord.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold text-white">{t.admin.tabs.orders}</h1>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder={t.admin.searchOrders}
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#10243D] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              />
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-4 py-2.5 rounded-lg bg-[#10243D] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              >
                <option value="all">{t.admin.allStatuses}</option>
                <option value="new">{t.admin.statuses.new}</option>
                <option value="confirmed">{t.admin.statuses.confirmed}</option>
                <option value="in_progress">{t.admin.statuses.in_progress}</option>
                <option value="completed">{t.admin.statuses.completed}</option>
                <option value="cancelled">{t.admin.statuses.cancelled}</option>
              </select>
            </div>

            <div className="space-y-4">
              {orders.map((ord) => (
                <OrderEditorCard
                  key={ord.id}
                  order={ord}
                  onSave={(payload) => updateOrder(ord.id, payload)}
                />
              ))}
              {orders.length === 0 && (
                <div className="rounded-xl bg-[#10243D] border border-white/10 p-8 text-center text-sm text-[#9AAEC3]">
                  No orders matched your criteria.
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-2xl font-bold text-white">
                {t.admin.tabs.products}
              </h1>
              <button
                type="button"
                onClick={() =>
                  setEditingProduct({
                    category_id: categories[0]?.id || 1,
                    name_uz: '',
                    name_ru: '',
                    name_en: '',
                    description_uz: '',
                    description_ru: '',
                    description_en: '',
                    price: 0,
                    stock_quantity: 1,
                    is_featured: 0,
                    is_active: 1,
                    image_url: '',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t.common.add}
              </button>
            </div>

            {editingProduct && (
              <form
                onSubmit={saveProduct}
                className="rounded-2xl bg-[#10243D] border border-[#35C9FF]/40 p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <select
                  value={editingProduct.category_id || categories[0]?.id}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category_id: Number(e.target.value) })
                  }
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_en} / {c.name_uz}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={editingProduct.price ?? 0}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  placeholder="Price ($)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white font-mono-tabular"
                />
                <input
                  type="number"
                  min="0"
                  required
                  value={editingProduct.stock_quantity ?? 0}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      stock_quantity: Number(e.target.value),
                    })
                  }
                  placeholder="Stock Qty"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white font-mono-tabular"
                />

                <input
                  type="text"
                  required
                  value={editingProduct.name_uz || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name_uz: e.target.value })
                  }
                  placeholder="Name (UZ) *"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingProduct.name_ru || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name_ru: e.target.value })
                  }
                  placeholder="Name (RU)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingProduct.name_en || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name_en: e.target.value })
                  }
                  placeholder="Name (EN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <textarea
                  rows={2}
                  value={editingProduct.description_uz || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description_uz: e.target.value })
                  }
                  placeholder="Description (UZ)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <textarea
                  rows={2}
                  value={editingProduct.description_ru || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description_ru: e.target.value })
                  }
                  placeholder="Description (RU)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <textarea
                  rows={2}
                  value={editingProduct.description_en || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description_en: e.target.value })
                  }
                  placeholder="Description (EN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <div className="md:col-span-2 flex items-center gap-3">
                  <input
                    type="text"
                    value={editingProduct.image_url || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, image_url: e.target.value })
                    }
                    placeholder="Image URL (/uploads/...)"
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                  />
                  <label className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/15 text-xs font-semibold text-[#35C9FF] hover:border-[#35C9FF] cursor-pointer inline-flex items-center gap-1.5 shrink-0">
                    <Upload className="w-4 h-4" />
                    Upload
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const url = await handleImageUpload(f);
                          if (url) setEditingProduct({ ...editingProduct, image_url: url });
                        }
                      }}
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.is_featured)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        is_featured: e.target.checked ? 1 : 0,
                      })
                    }
                  />
                  Featured on Home
                </label>

                <div className="md:col-span-3 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-4 py-2 rounded-lg text-xs text-[#9AAEC3] hover:text-white cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] cursor-pointer"
                  >
                    {t.common.save}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="rounded-xl bg-[#10243D] border border-white/10 p-4 flex gap-4"
                >
                  <MediaImage
                    src={prod.image_url}
                    alt={prod.name_en}
                    className="w-20 h-20 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-[#9AAEC3]">{prod.category_en}</div>
                    <div className="text-sm font-bold text-white truncate">{prod.name_uz}</div>
                    <div className="mt-1 font-mono-tabular text-xs text-[#35C9FF]">
                      ${prod.price.toFixed(2)} · Stock: {prod.stock_quantity}
                    </div>
                    <div className="mt-3 flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(prod)}
                        className="text-[#E8EEF5] hover:text-[#35C9FF] font-semibold cursor-pointer"
                      >
                        {t.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(prod.id)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        {t.common.delete}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PORTFOLIO MANAGEMENT */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-2xl font-bold text-white">
                {t.admin.tabs.portfolio}
              </h1>
              <button
                type="button"
                onClick={() =>
                  setEditingProject({
                    titleUz: '',
                    titleRu: '',
                    titleEn: '',
                    category: 'Business',
                    descriptionUz: '',
                    descriptionRu: '',
                    descriptionEn: '',
                    technologiesText: 'React JS, TypeScript, Tailwind CSS',
                    liveUrl: '',
                    imageUrl: '',
                    status: 'Live',
                    isFeatured: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t.common.add}
              </button>
            </div>

            {editingProject && (
              <form
                onSubmit={saveProject}
                className="rounded-2xl bg-[#10243D] border border-[#35C9FF]/40 p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <input
                  type="text"
                  required
                  value={editingProject.titleUz}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, titleUz: e.target.value })
                  }
                  placeholder="Title (UZ) *"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingProject.titleRu}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, titleRu: e.target.value })
                  }
                  placeholder="Title (RU)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingProject.titleEn}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, titleEn: e.target.value })
                  }
                  placeholder="Title (EN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <input
                  type="text"
                  value={editingProject.category}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, category: e.target.value })
                  }
                  placeholder="Category (React, E-Commerce, Business...)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <select
                  value={editingProject.status}
                  onChange={(e) =>
                    setEditingProject({
                      ...editingProject,
                      status: e.target.value as 'Live' | 'In Development' | 'Case Study',
                    })
                  }
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                >
                  <option value="Live">Live</option>
                  <option value="In Development">In Development</option>
                  <option value="Case Study">Case Study</option>
                </select>
                <input
                  type="url"
                  value={editingProject.liveUrl}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, liveUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <textarea
                  rows={2}
                  value={editingProject.descriptionUz}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, descriptionUz: e.target.value })
                  }
                  placeholder="Description (UZ)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <textarea
                  rows={2}
                  value={editingProject.descriptionRu}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, descriptionRu: e.target.value })
                  }
                  placeholder="Description (RU)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <textarea
                  rows={2}
                  value={editingProject.descriptionEn}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, descriptionEn: e.target.value })
                  }
                  placeholder="Description (EN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <input
                  type="text"
                  value={editingProject.technologiesText}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, technologiesText: e.target.value })
                  }
                  placeholder="Technologies (comma-separated)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingProject.imageUrl}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, imageUrl: e.target.value })
                    }
                    placeholder="Screenshot URL"
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                  />
                  <label className="px-3 py-2.5 rounded-lg bg-[#071426] border border-white/15 text-xs font-semibold text-[#35C9FF] cursor-pointer shrink-0">
                    Upload
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const url = await handleImageUpload(f);
                          if (url) setEditingProject({ ...editingProject, imageUrl: url });
                        }
                      }}
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProject.isFeatured}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, isFeatured: e.target.checked })
                    }
                  />
                  Featured
                </label>

                <div className="md:col-span-3 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className="px-4 py-2 rounded-lg text-xs text-[#9AAEC3] cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold cursor-pointer"
                  >
                    {t.common.save}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {portfolio.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl bg-[#10243D] border border-white/10 overflow-hidden"
                >
                  <MediaImage
                    src={proj.image_url}
                    alt={proj.title_en}
                    className="w-full h-40 object-cover"
                  />
                  <div className="p-4">
                    <div className="text-xs text-[#9AAEC3]">
                      {proj.category} · {proj.status}
                    </div>
                    <div className="mt-1 text-sm font-bold text-white">{proj.title_uz}</div>
                    <div className="mt-3 flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProject({
                            id: proj.id,
                            titleUz: proj.title_uz,
                            titleRu: proj.title_ru,
                            titleEn: proj.title_en,
                            category: proj.category,
                            descriptionUz: proj.description_uz,
                            descriptionRu: proj.description_ru,
                            descriptionEn: proj.description_en,
                            technologiesText: (() => {
                              try {
                                return (JSON.parse(proj.technologies || '[]') as string[]).join(', ');
                              } catch {
                                return '';
                              }
                            })(),
                            liveUrl: proj.live_url,
                            imageUrl: proj.image_url,
                            status: proj.status,
                            isFeatured: proj.is_featured === 1,
                          })
                        }
                        className="text-white hover:text-[#35C9FF] font-semibold cursor-pointer"
                      >
                        {t.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProject(proj.id)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        {t.common.delete}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SERVICES MANAGEMENT */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-2xl font-bold text-white">
                {t.admin.tabs.services}
              </h1>
              <button
                type="button"
                onClick={() =>
                  setEditingService({
                    serviceType: 'phone_service',
                    titleUz: '',
                    titleRu: '',
                    titleEn: '',
                    descriptionUz: '',
                    descriptionRu: '',
                    descriptionEn: '',
                    startingPrice: 10,
                    estimatedTimeUz: '30 daqiqa',
                    estimatedTimeRu: '30 минут',
                    estimatedTimeEn: '30 minutes',
                    isActive: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t.common.add}
              </button>
            </div>

            {editingService && (
              <form
                onSubmit={saveService}
                className="rounded-2xl bg-[#10243D] border border-[#35C9FF]/40 p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                {!editingService.id && (
                  <select
                    value={editingService.serviceType}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        serviceType: e.target.value as 'phone_service' | 'web_studio',
                      })
                    }
                    className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                  >
                    <option value="phone_service">Phone Service</option>
                    <option value="web_studio">Web Studio</option>
                  </select>
                )}
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editingService.startingPrice}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      startingPrice: Number(e.target.value),
                    })
                  }
                  placeholder="Starting Price ($)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white font-mono-tabular"
                />
                <label className="flex items-center gap-2 text-xs text-white">
                  <input
                    type="checkbox"
                    checked={editingService.isActive}
                    onChange={(e) =>
                      setEditingService({ ...editingService, isActive: e.target.checked })
                    }
                  />
                  Active
                </label>

                <input
                  type="text"
                  required
                  value={editingService.titleUz}
                  onChange={(e) =>
                    setEditingService({ ...editingService, titleUz: e.target.value })
                  }
                  placeholder="Title (UZ) *"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingService.titleRu}
                  onChange={(e) =>
                    setEditingService({ ...editingService, titleRu: e.target.value })
                  }
                  placeholder="Title (RU)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingService.titleEn}
                  onChange={(e) =>
                    setEditingService({ ...editingService, titleEn: e.target.value })
                  }
                  placeholder="Title (EN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <textarea
                  rows={2}
                  value={editingService.descriptionUz}
                  onChange={(e) =>
                    setEditingService({ ...editingService, descriptionUz: e.target.value })
                  }
                  placeholder="Description (UZ)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <textarea
                  rows={2}
                  value={editingService.descriptionRu}
                  onChange={(e) =>
                    setEditingService({ ...editingService, descriptionRu: e.target.value })
                  }
                  placeholder="Description (RU)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <textarea
                  rows={2}
                  value={editingService.descriptionEn}
                  onChange={(e) =>
                    setEditingService({ ...editingService, descriptionEn: e.target.value })
                  }
                  placeholder="Description (EN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <input
                  type="text"
                  value={editingService.estimatedTimeUz}
                  onChange={(e) =>
                    setEditingService({ ...editingService, estimatedTimeUz: e.target.value })
                  }
                  placeholder="Est. Time (UZ)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingService.estimatedTimeRu}
                  onChange={(e) =>
                    setEditingService({ ...editingService, estimatedTimeRu: e.target.value })
                  }
                  placeholder="Est. Time (RU)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  value={editingService.estimatedTimeEn}
                  onChange={(e) =>
                    setEditingService({ ...editingService, estimatedTimeEn: e.target.value })
                  }
                  placeholder="Est. Time (EN)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />

                <div className="md:col-span-3 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingService(null)}
                    className="px-4 py-2 rounded-lg text-xs text-[#9AAEC3] cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold cursor-pointer"
                  >
                    {t.common.save}
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-2xl bg-[#10243D] border border-white/10 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071426] text-[#9AAEC3]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 font-medium">Title (UZ / EN)</th>
                      <th className="px-4 py-3 font-medium text-right">Starting Price</th>
                      <th className="px-4 py-3 font-medium">Active</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {services.map((svc) => (
                      <tr key={svc.id}>
                        <td className="px-4 py-3 text-[#67D9FF]">{svc.service_type}</td>
                        <td className="px-4 py-3 text-white font-medium">
                          {svc.title_uz} · {svc.title_en}
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-right text-white">
                          ${svc.starting_price.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleServiceActive(svc)}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                              svc.is_active === 1
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/10 text-[#9AAEC3]'
                            }`}
                          >
                            {svc.is_active === 1 ? 'Enabled' : 'Disabled'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingService({
                                id: svc.id,
                                serviceType: svc.service_type,
                                titleUz: svc.title_uz,
                                titleRu: svc.title_ru,
                                titleEn: svc.title_en,
                                descriptionUz: svc.description_uz,
                                descriptionRu: svc.description_ru,
                                descriptionEn: svc.description_en,
                                startingPrice: svc.starting_price,
                                estimatedTimeUz: svc.estimated_time_uz,
                                estimatedTimeRu: svc.estimated_time_ru,
                                estimatedTimeEn: svc.estimated_time_en,
                                isActive: svc.is_active === 1,
                              })
                            }
                            className="text-[#35C9FF] hover:underline font-semibold cursor-pointer"
                          >
                            {t.common.edit}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TRADE-INS, MESSAGES & REVIEWS */}
        {activeTab === 'trades' && (
          <div className="space-y-10">
            <div>
              <h1 className="font-display text-2xl font-bold text-white mb-4">
                {t.nav.trade}
              </h1>
              <div className="space-y-3">
                {trades.map((tr) => {
                  let photos: string[] = [];
                  try {
                    photos = JSON.parse(tr.photo_urls || '[]');
                  } catch {
                    photos = [];
                  }
                  return (
                    <div
                      key={tr.id}
                      className="rounded-xl bg-[#10243D] border border-white/10 p-4 flex flex-col md:flex-row justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="font-mono-tabular text-[#35C9FF]">
                          {tr.submission_code} · ${tr.asking_price}
                        </div>
                        <div className="text-sm font-bold text-white">
                          {tr.device_model} ({tr.storage_capacity} · {tr.condition_grade})
                        </div>
                        <div className="text-[#E8EEF5]">
                          {tr.customer_name} · {tr.phone} ({tr.preferred_contact})
                        </div>
                        {tr.description && <p className="text-[#9AAEC3]">{tr.description}</p>}
                        {photos.length > 0 && (
                          <div className="flex gap-2 pt-2">
                            {photos.map((url, idx) => (
                              <a key={idx} href={url} target="_blank" rel="noreferrer">
                                <MediaImage
                                  src={url}
                                  alt="Trade photo"
                                  className="w-14 h-14 rounded-lg object-cover border border-white/15"
                                />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-start gap-2 shrink-0">
                        <select
                          value={tr.status}
                          onChange={async (e) => {
                            await fetch(`/api/admin/trades/${tr.id}`, {
                              method: 'PATCH',
                              headers: authHeaders(),
                              body: JSON.stringify({
                                status: e.target.value,
                                internalNotes: tr.internal_notes,
                              }),
                            });
                            loadTabData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                        >
                          <option value="new">New</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="approved">Approved</option>
                          <option value="declined">Declined</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
                {trades.length === 0 && (
                  <p className="text-xs text-[#9AAEC3]">No trade submissions yet.</p>
                )}
              </div>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-white mb-4">
                {t.nav.contact}
              </h2>
              <div className="space-y-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#10243D] border border-white/10 p-4 flex flex-col sm:flex-row justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">
                        {m.full_name} · <span className="font-mono-tabular">{m.phone}</span>
                      </div>
                      {m.subject && <div className="text-[#67D9FF] mt-0.5">{m.subject}</div>}
                      <p className="mt-1.5 text-[#E8EEF5]">{m.message}</p>
                    </div>
                    <select
                      value={m.status}
                      onChange={async (e) => {
                        await fetch(`/api/admin/messages/${m.id}`, {
                          method: 'PATCH',
                          headers: authHeaders(),
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        loadTabData();
                      }}
                      className="self-start px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                    >
                      <option value="new">New</option>
                      <option value="replied">Replied</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                ))}
                {messages.length === 0 && (
                  <p className="text-xs text-[#9AAEC3]">No contact messages yet.</p>
                )}
              </div>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-white mb-4">
                Customer Feedback Moderation
              </h2>
              <div className="space-y-3">
                {reviews.map((rv) => (
                  <div
                    key={rv.id}
                    className="rounded-xl bg-[#10243D] border border-white/10 p-4 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {rv.author_name} · {rv.service_area}
                      </div>
                      <p className="mt-1 text-[#E8EEF5]">{rv.comment}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/reviews/${rv.id}`, {
                            method: 'PATCH',
                            headers: authHeaders(),
                            body: JSON.stringify({ isApproved: rv.is_approved !== 1 }),
                          });
                          loadTabData();
                          refreshBootstrap();
                        }}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                          rv.is_approved === 1
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[#35C9FF] text-[#071426]'
                        }`}
                      >
                        {rv.is_approved === 1 ? 'Approved' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/reviews/${rv.id}`, {
                            method: 'DELETE',
                            headers: authHeaders(),
                          });
                          loadTabData();
                          refreshBootstrap();
                        }}
                        className="p-1.5 text-rose-400 hover:text-rose-300 cursor-pointer"
                        aria-label="Delete review"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* WEBSITE SETTINGS */}
        {activeTab === 'settings' && (
          <form onSubmit={saveSettings} className="max-w-3xl space-y-6">
            <h1 className="font-display text-2xl font-bold text-white">
              {t.admin.tabs.settings}
            </h1>

            <div className="rounded-xl bg-[#10243D] border border-white/10 p-4 flex items-center gap-3 text-xs">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  telegramBotConfigured ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              <span className="text-[#E8EEF5]">
                Telegram Bot Token (server environment):{' '}
                <strong>
                  {telegramBotConfigured
                    ? 'Configured on server'
                    : 'Not set in TELEGRAM_BOT_TOKEN env variable'}
                </strong>
              </span>
            </div>

            <div className="rounded-2xl bg-[#10243D] border border-white/10 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Business Name</label>
                <input
                  type="text"
                  value={settingsForm.business_name || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, business_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Default Language</label>
                <select
                  value={settingsForm.default_language || 'uz'}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, default_language: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                >
                  <option value="uz">Oʻzbekcha (uz)</option>
                  <option value="ru">Русский (ru)</option>
                  <option value="en">English (en)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Phone Number</label>
                <input
                  type="text"
                  value={settingsForm.phone_number || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, phone_number: e.target.value })
                  }
                  placeholder="+998 ..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Telegram Chat ID</label>
                <input
                  type="text"
                  value={settingsForm.telegram_chat_id || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, telegram_chat_id: e.target.value })
                  }
                  placeholder="Numeric chat ID"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white font-mono-tabular"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Telegram Link</label>
                <input
                  type="url"
                  value={settingsForm.telegram_url || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, telegram_url: e.target.value })
                  }
                  placeholder="https://t.me/..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Instagram Link</label>
                <input
                  type="url"
                  value={settingsForm.instagram_url || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, instagram_url: e.target.value })
                  }
                  placeholder="https://instagram.com/..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Working Hours (UZ)</label>
                <input
                  type="text"
                  value={settingsForm.working_hours_uz || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, working_hours_uz: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Working Hours (EN)</label>
                <input
                  type="text"
                  value={settingsForm.working_hours_en || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, working_hours_en: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Location (UZ)</label>
                <input
                  type="text"
                  value={settingsForm.location_uz || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, location_uz: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9AAEC3] mb-1">Location (EN)</label>
                <input
                  type="text"
                  value={settingsForm.location_en || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, location_en: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-[#9AAEC3] mb-1">Hero Headline (UZ)</label>
                <input
                  type="text"
                  value={settingsForm.hero_headline_uz || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, hero_headline_uz: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] cursor-pointer"
            >
              {t.common.save}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function OrderEditorCard({
  order,
  onSave,
}: {
  order: OrderRecord;
  onSave: (payload: {
    status: string;
    internalNotes: string;
    paymentStatus: string;
    paymentAmount: number;
  }) => void;
}) {
  const { t } = useApp();
  const [status, setStatus] = useState(order.status);
  const [notes, setNotes] = useState(order.internal_notes || '');
  const [paymentStatus, setPaymentStatus] = useState(order.payment_status || 'pending');
  const [paymentAmount, setPaymentAmount] = useState(String(order.total_amount ?? 0));

  return (
    <div className="rounded-xl bg-[#10243D] border border-white/10 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="font-mono-tabular font-bold text-[#35C9FF]">{order.order_code}</span>
            <span className="text-[#9AAEC3]">· {order.order_category}</span>
            <span className="text-[#9AAEC3]">· {order.created_at}</span>
          </div>
          <div className="mt-1 text-base font-bold text-white">
            {order.customer_name} ·{' '}
            <span className="font-mono-tabular text-[#E8EEF5]">{order.customer_phone}</span>
          </div>
          {(order.device_brand || order.device_model) && (
            <div className="mt-0.5 text-xs text-[#67D9FF]">
              {[order.device_brand, order.device_model].filter(Boolean).join(' ')}
            </div>
          )}
        </div>

        <div className="font-mono-tabular text-lg font-bold text-white">
          ${Number(order.total_amount).toFixed(2)}
        </div>
      </div>

      {order.items && order.items.length > 0 && (
        <div className="text-xs text-[#E8EEF5] bg-[#071426] rounded-lg p-3 border border-white/10">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between py-0.5">
              <span>
                {item.item_name} × {item.quantity}
              </span>
              <span className="font-mono-tabular">${(item.unit_price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}

      {order.problem_description && (
        <p className="text-xs text-[#9AAEC3]">{order.problem_description}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
        >
          <option value="new">{t.admin.statuses.new}</option>
          <option value="confirmed">{t.admin.statuses.confirmed}</option>
          <option value="in_progress">{t.admin.statuses.in_progress}</option>
          <option value="completed">{t.admin.statuses.completed}</option>
          <option value="cancelled">{t.admin.statuses.cancelled}</option>
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
        >
          <option value="pending">Payment: Pending</option>
          <option value="paid">Payment: Paid</option>
          <option value="refunded">Payment: Refunded</option>
        </select>

        <input
          type="number"
          min="0"
          step="0.01"
          value={paymentAmount}
          onChange={(e) => setPaymentAmount(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono-tabular"
        />

        <button
          type="button"
          onClick={() =>
            onSave({
              status,
              internalNotes: notes,
              paymentStatus,
              paymentAmount: Number(paymentAmount) || 0,
            })
          }
          className="px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] cursor-pointer"
        >
          {t.admin.updateOrder}
        </button>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t.admin.internalNotes}
          className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
        />
      </div>
    </div>
  );
}
