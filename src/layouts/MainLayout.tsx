import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types';
import { CartDrawer } from '../components/CartDrawer';

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { lang, setLang, t, settings, cartCount, setIsCartOpen, toasts } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const navLinks = [
    { to: '/services', label: t.nav.services },
    { to: '/web-studio', label: t.nav.webStudio },
    { to: '/market', label: t.nav.market },
    { to: '/trade', label: t.nav.trade },
    { to: '/portfolio', label: t.nav.portfolio },
    { to: '/about', label: t.nav.about },
  ];

  const slogan =
    lang === 'uz'
      ? settings.slogan_uz
      : lang === 'ru'
        ? settings.slogan_ru
        : settings.slogan_en;

  return (
    <div className="min-h-screen flex flex-col bg-[#071426] text-white">
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 Concise Nav Links — Zone 3 Actions */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#071426]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Mark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="2"
                y="2"
                width="28"
                height="28"
                rx="7"
                fill="#10243D"
                stroke="#35C9FF"
                strokeWidth="1.75"
              />
              <path
                d="M11 10V22M16 10H22M19 10V22"
                stroke="#35C9FF"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white group-hover:text-[#67D9FF] transition-colors">
              {settings.business_name || 'ISLOMJON TECH'}
            </span>
          </Link>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden xl:flex items-center gap-6" aria-label="Main navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-[#35C9FF] border-[#35C9FF]'
                      : 'text-[#E8EEF5]/85 border-transparent hover:text-white hover:border-white/30'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Language Switcher, Cart, Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="inline-flex items-center rounded-lg bg-[#10243D] border border-white/10 p-0.5"
              role="group"
              aria-label="Language selector"
            >
              {(['uz', 'ru', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 text-xs font-semibold rounded-md uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === code
                      ? 'bg-[#35C9FF] text-[#071426]'
                      : 'text-[#9AAEC3] hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-lg bg-[#10243D] border border-white/10 text-[#E8EEF5] hover:border-[#35C9FF]/60 hover:text-white transition-colors cursor-pointer"
              aria-label={t.nav.cart}
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#35C9FF] text-[#071426] text-[11px] font-bold font-mono-tabular flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            <Link
              to="/contact"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.contact}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden p-2 rounded-lg bg-[#10243D] border border-white/10 text-[#E8EEF5] hover:text-white cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-white/10 bg-[#071426] px-4 py-4 space-y-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#E8EEF5] hover:bg-[#10243D]"
            >
              {t.nav.home}
            </Link>
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#E8EEF5] hover:bg-[#10243D]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#35C9FF] hover:bg-[#10243D]"
            >
              {t.nav.contact}
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#9AAEC3] hover:bg-[#10243D]"
            >
              {t.nav.admin}
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {!isAdminRoute && (
        <footer className="border-t border-white/10 bg-[#050E1B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="md:col-span-2">
                <div className="font-display text-lg font-bold text-white">
                  {settings.business_name || 'ISLOMJON TECH'}
                </div>
                <p className="mt-2 text-sm text-[#9AAEC3] max-w-md leading-relaxed">
                  {slogan}
                </p>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#E8EEF5] mb-3">
                  {t.home.pillarsTitle}
                </div>
                <ul className="space-y-2 text-sm text-[#9AAEC3]">
                  <li>
                    <Link to="/services" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.services}
                    </Link>
                  </li>
                  <li>
                    <Link to="/web-studio" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.webStudio}
                    </Link>
                  </li>
                  <li>
                    <Link to="/market" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.market}
                    </Link>
                  </li>
                  <li>
                    <Link to="/trade" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.trade}
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#E8EEF5] mb-3">
                  {t.nav.about}
                </div>
                <ul className="space-y-2 text-sm text-[#9AAEC3]">
                  <li>
                    <Link to="/portfolio" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.portfolio}
                    </Link>
                  </li>
                  <li>
                    <Link to="/about" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.about}
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.contact}
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin" className="hover:text-[#35C9FF] transition-colors">
                      {t.nav.admin}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9AAEC3]">
              <span>
                © {new Date().getFullYear()} {settings.business_name || 'ISLOMJON TECH'}. Ne'matov Islomjon.
              </span>
              <div className="flex items-center gap-4">
                {settings.phone_number && <span>{settings.phone_number}</span>}
                {settings.telegram_url && (
                  <a
                    href={settings.telegram_url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#35C9FF]"
                  >
                    Telegram
                  </a>
                )}
                {settings.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#35C9FF]"
                  >
                    Instagram
                  </a>
                )}
              </div>
            </div>
          </div>
        </footer>
      )}

      <CartDrawer />

      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-xl text-sm font-medium border shadow-lg backdrop-blur-md ${
              toast.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
                : toast.type === 'success'
                  ? 'bg-[#10243D]/95 border-[#35C9FF]/40 text-white'
                  : 'bg-[#10243D]/95 border-white/15 text-[#E8EEF5]'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}
