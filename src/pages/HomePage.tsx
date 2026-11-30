import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Code2,
  MessageSquarePlus,
  RefreshCw,
  ShoppingBag,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickLocalized } from '../translations';
import { MediaImage } from '../components/MediaImage';

export function HomePage() {
  const {
    t,
    lang,
    settings,
    stats,
    featuredProducts,
    featuredProjects,
    reviews,
    addToCart,
    setIsCartOpen,
    showToast,
  } = useApp();

  const [reviewOpen, setReviewOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [serviceArea, setServiceArea] = useState('Phone Service');
  const [orderCode, setOrderCode] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const heroHeadline =
    lang === 'uz'
      ? settings.hero_headline_uz || t.hero.headlineEn
      : lang === 'ru'
        ? settings.hero_headline_ru || t.hero.headlineEn
        : settings.hero_headline_en || t.hero.headlineEn;

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (authorName.trim().length < 2 || comment.trim().length < 8) {
      showToast(t.common.requiredFields, 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim(),
          serviceArea,
          orderCode: orderCode.trim(),
          comment: comment.trim(),
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        showToast(d.error || 'Error', 'error');
        return;
      }
      showToast(t.home.reviewSuccess, 'success');
      setAuthorName('');
      setOrderCode('');
      setComment('');
      setReviewOpen(false);
    } catch {
      showToast('Network error', 'error');
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-tech-grid border-b border-white/10">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 75% 25%, rgba(53, 201, 255, 0.14), transparent 55%)',
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-medium text-[#67D9FF] mb-4 tracking-wide">
                {t.hero.kicker}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
                {heroHeadline}
              </h1>
              <p className="mt-3 font-display text-lg sm:text-xl font-semibold text-[#35C9FF]">
                {t.hero.headlineLocal}
              </p>
              <p className="mt-5 text-base text-[#E8EEF5]/85 leading-relaxed max-w-xl">
                {t.hero.intro}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/services"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.hero.ctaServices}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/market"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#10243D] border border-white/15 text-white font-semibold text-sm hover:border-[#35C9FF]/60 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.hero.ctaOrder}
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg text-[#E8EEF5] hover:text-[#35C9FF] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  {t.hero.ctaContact}
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-white/15 bg-[#10243D] shadow-2xl">
                <MediaImage
                  src="/src/assets/images/hero_islomjon_tech_1796059510847.jpg"
                  alt="ISLOMJON TECH studio and smartphone workstation"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>

          {/* 4-Column Live Platform KPI Strip below Hero Split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#10243D]/80 border border-white/10 px-5 py-4">
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
                {stats.activeServices}
              </div>
              <div className="mt-1 text-xs text-[#9AAEC3]">{t.stats.services}</div>
            </div>
            <div className="rounded-xl bg-[#10243D]/80 border border-white/10 px-5 py-4">
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
                {stats.catalogProducts}
              </div>
              <div className="mt-1 text-xs text-[#9AAEC3]">{t.stats.products}</div>
            </div>
            <div className="rounded-xl bg-[#10243D]/80 border border-white/10 px-5 py-4">
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
                {stats.portfolioProjects}
              </div>
              <div className="mt-1 text-xs text-[#9AAEC3]">{t.stats.projects}</div>
            </div>
            <div className="rounded-xl bg-[#10243D]/80 border border-white/10 px-5 py-4">
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#35C9FF]">
                {stats.completedOrders}
              </div>
              <div className="mt-1 text-xs text-[#9AAEC3]">{t.stats.completed}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Business Divisions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.home.pillarsTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#9AAEC3]">{t.home.pillarsSubtitle}</p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            to="/services"
            className="group rounded-2xl bg-[#10243D] border border-white/10 p-6 hover:border-[#35C9FF]/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular text-[#67D9FF]">01.</span>
              <Smartphone className="w-5 h-5 text-[#35C9FF]" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-white group-hover:text-[#67D9FF] transition-colors">
              {t.home.pillarPhoneTitle}
            </h3>
            <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">
              {t.home.pillarPhoneDesc}
            </p>
          </Link>

          <Link
            to="/web-studio"
            className="group rounded-2xl bg-[#10243D] border border-white/10 p-6 hover:border-[#35C9FF]/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular text-[#67D9FF]">02.</span>
              <Code2 className="w-5 h-5 text-[#35C9FF]" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-white group-hover:text-[#67D9FF] transition-colors">
              {t.home.pillarWebTitle}
            </h3>
            <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">
              {t.home.pillarWebDesc}
            </p>
          </Link>

          <Link
            to="/market"
            className="group rounded-2xl bg-[#10243D] border border-white/10 p-6 hover:border-[#35C9FF]/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular text-[#67D9FF]">03.</span>
              <ShoppingBag className="w-5 h-5 text-[#35C9FF]" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-white group-hover:text-[#67D9FF] transition-colors">
              {t.home.pillarMarketTitle}
            </h3>
            <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">
              {t.home.pillarMarketDesc}
            </p>
          </Link>

          <Link
            to="/trade"
            className="group rounded-2xl bg-[#10243D] border border-white/10 p-6 hover:border-[#35C9FF]/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular text-[#67D9FF]">04.</span>
              <RefreshCw className="w-5 h-5 text-[#35C9FF]" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-white group-hover:text-[#67D9FF] transition-colors">
              {t.home.pillarTradeTitle}
            </h3>
            <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">
              {t.home.pillarTradeDesc}
            </p>
          </Link>
        </div>
      </section>

      {/* Featured Products */}
      <section className="border-t border-white/10 bg-[#091930]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {t.home.featuredProductsTitle}
              </h2>
              <p className="mt-2 text-sm text-[#9AAEC3]">{t.home.featuredProductsSub}</p>
            </div>
            <Link
              to="/market"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#35C9FF] hover:text-[#67D9FF] whitespace-nowrap shrink-0"
            >
              {t.home.viewAllMarket}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredProducts.map((product) => {
              const name = pickLocalized(product as unknown as Record<string, unknown>, 'name', lang);
              const desc = pickLocalized(
                product as unknown as Record<string, unknown>,
                'description',
                lang
              );
              const cat = pickLocalized(product as unknown as Record<string, unknown>, 'category', lang);
              return (
                <div
                  key={product.id}
                  className="rounded-2xl bg-[#10243D] border border-white/10 overflow-hidden flex flex-col hover:border-[#35C9FF]/40 transition-all"
                >
                  <div className="aspect-[4/3] bg-[#071426] overflow-hidden">
                    <MediaImage
                      src={product.image_url}
                      alt={name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#9AAEC3]">
                      <span>{cat}</span>
                      <span aria-hidden="true">·</span>
                      <span className={product.stock_quantity > 0 ? 'text-[#67D9FF]' : 'text-rose-400'}>
                        {product.stock_quantity > 0
                          ? `${t.market.inStock} (${product.stock_quantity})`
                          : t.market.outOfStock}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">{name}</h3>
                    <p className="mt-2 text-sm text-[#9AAEC3] line-clamp-2 flex-1">{desc}</p>
                    <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                      <span className="font-mono-tabular text-lg font-bold text-white">
                        ${product.price.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        disabled={product.stock_quantity <= 0}
                        onClick={() => {
                          addToCart(product, 1);
                          setIsCartOpen(true);
                        }}
                        className="px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {t.market.addToCart}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Web Studio Projects */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {t.home.featuredProjectsTitle}
            </h2>
            <p className="mt-2 text-sm text-[#9AAEC3]">{t.home.featuredProjectsSub}</p>
          </div>
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#35C9FF] hover:text-[#67D9FF] whitespace-nowrap shrink-0"
          >
            {t.home.viewAllPortfolio}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredProjects.map((project) => {
            const title = pickLocalized(project as unknown as Record<string, unknown>, 'title', lang);
            const desc = pickLocalized(
              project as unknown as Record<string, unknown>,
              'description',
              lang
            );
            let techList: string[] = [];
            try {
              techList = JSON.parse(project.technologies || '[]');
            } catch {
              techList = [];
            }

            return (
              <div
                key={project.id}
                className="rounded-2xl bg-[#10243D] border border-white/10 overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#071426] overflow-hidden">
                  <MediaImage
                    src={project.image_url}
                    alt={title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-[#9AAEC3]">
                    {project.category} · {project.status}
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-white">{title}</h3>
                  <p className="mt-2 text-sm text-[#9AAEC3] line-clamp-3 flex-1">{desc}</p>
                  {techList.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-white/10 text-xs text-[#67D9FF]">
                      {techList.join(' · ')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Verified Customer Feedback */}
      <section className="border-t border-white/10 bg-[#091930]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {t.home.reviewsTitle}
              </h2>
              <p className="mt-2 text-sm text-[#9AAEC3]">{t.home.reviewsSub}</p>
            </div>
            <button
              type="button"
              onClick={() => setReviewOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#10243D] border border-white/15 text-sm font-semibold text-white hover:border-[#35C9FF]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <MessageSquarePlus className="w-4 h-4 text-[#35C9FF]" />
              {t.home.leaveReviewBtn}
            </button>
          </div>

          {reviewOpen && (
            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 rounded-2xl bg-[#10243D] border border-white/15 p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={t.phoneService.customerName}
                className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
              />
              <select
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              >
                <option value="Phone Service">{t.nav.services}</option>
                <option value="Web Studio">{t.nav.webStudio}</option>
                <option value="Phone Market">{t.nav.market}</option>
                <option value="Phone Trade">{t.nav.trade}</option>
              </select>
              <input
                type="text"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder={`${t.common.orderCodeLabel} (ORD-...)`}
                className="px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
              />
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t.contact.messageLabel}
                className="md:col-span-3 px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
              />
              <div className="md:col-span-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm text-[#9AAEC3] hover:text-white cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] cursor-pointer"
                >
                  {submittingReview ? t.phoneService.submitting : t.contact.sendBtn}
                </button>
              </div>
            </form>
          )}

          {reviews.length === 0 ? (
            <div className="mt-8 rounded-2xl bg-[#10243D]/70 border border-white/10 p-8 text-center text-sm text-[#9AAEC3]">
              {t.home.noReviewsYet}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-[#10243D] border border-white/10 p-6 flex flex-col justify-between"
                >
                  <p className="text-sm text-[#E8EEF5] leading-relaxed">"{rev.comment}"</p>
                  <div className="mt-4 pt-3 border-t border-white/10 text-xs text-[#9AAEC3]">
                    <span className="font-semibold text-white">{rev.author_name}</span>
                    <span> · </span>
                    <span>{rev.service_area}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Contact Call-To-Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-2xl glass-surface p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {t.home.ctaBannerTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#9AAEC3]">{t.home.ctaBannerDesc}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/services"
              className="px-5 py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors whitespace-nowrap"
            >
              {t.hero.ctaOrder}
            </Link>
            <Link
              to="/contact"
              className="px-5 py-3 rounded-lg bg-[#071426] border border-white/15 text-white font-semibold text-sm hover:border-[#35C9FF]/60 transition-colors whitespace-nowrap"
            >
              {t.hero.ctaContact}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
