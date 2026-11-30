import React, { useEffect, useRef, useState } from 'react';
import { Check, Clock, Code2, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickLocalized } from '../translations';
import type { PortfolioProject, ServiceItem } from '../types';
import { MediaImage } from '../components/MediaImage';
import { OrderConfirmationModal } from '../components/OrderConfirmationModal';

export function WebStudioPage() {
  const { t, lang, showToast, refreshBootstrap } = useApp();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [preferredContact, setPreferredContact] = useState('telegram');
  const [brief, setBrief] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    orderCode: string;
    telegramNotified: boolean;
  } | null>(null);

  const quoteRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/services?type=web_studio').then((r) => r.json()),
      fetch('/api/portfolio').then((r) => r.json()),
    ])
      .then(([svcRows, portRows]) => {
        setServices(svcRows);
        setProjects(portRows);
        if (svcRows.length > 0) setSelectedServiceId(String(svcRows[0].id));
      })
      .catch(() => showToast('Failed to load web studio data', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  function handleSelectQuote(id: number) {
    setSelectedServiceId(String(id));
    quoteRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleQuoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (customerName.trim().length < 2 || phone.replace(/\D/g, '').length < 7) {
      showToast(t.common.requiredFields, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          orderCategory: 'web_studio',
          serviceId: selectedServiceId ? Number(selectedServiceId) : null,
          problemDescription: brief.trim(),
          preferredContact,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to submit quote request', 'error');
        return;
      }
      setConfirmed({
        orderCode: data.orderCode,
        telegramNotified: Boolean(data.telegramNotified),
      });
      setCustomerName('');
      setPhone('');
      setBrief('');
      refreshBootstrap();
    } catch {
      showToast('Network error submitting request', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {t.webStudio.title}
        </h1>
        <p className="mt-3 text-base text-[#9AAEC3]">{t.webStudio.subtitle}</p>
      </div>

      {/* Web Services Grid */}
      {loading ? (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-96 rounded-2xl bg-[#10243D]/60 border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((svc) => {
            const title = pickLocalized(svc as unknown as Record<string, unknown>, 'title', lang);
            const desc = pickLocalized(
              svc as unknown as Record<string, unknown>,
              'description',
              lang
            );
            const delivery = pickLocalized(
              svc as unknown as Record<string, unknown>,
              'estimated_time',
              lang
            );
            let features: string[] = [];
            try {
              const rawFeatures = pickLocalized(
                svc as unknown as Record<string, unknown>,
                'features',
                lang
              );
              features = JSON.parse(rawFeatures || '[]');
            } catch {
              features = [];
            }

            return (
              <div
                key={svc.id}
                className="rounded-2xl bg-[#10243D] border border-white/10 overflow-hidden flex flex-col hover:border-[#35C9FF]/45 transition-all"
              >
                <div className="aspect-[4/3] bg-[#071426] overflow-hidden">
                  <MediaImage
                    src={svc.image_url}
                    alt={title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h2 className="font-display text-lg font-bold text-white">{title}</h2>
                  <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">{desc}</p>

                  {features.length > 0 && (
                    <ul className="mt-4 space-y-1.5 text-xs text-[#E8EEF5] flex-1">
                      {features.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#35C9FF] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#9AAEC3]">{t.webStudio.startingFrom}</span>
                      <span className="font-mono-tabular text-sm font-bold text-[#35C9FF]">
                        ${svc.starting_price.toFixed(0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#E8EEF5]">
                      <span className="text-[#9AAEC3] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {t.webStudio.deliveryTime}
                      </span>
                      <span>{delivery}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectQuote(svc.id)}
                    className="mt-4 w-full py-2.5 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors cursor-pointer"
                  >
                    {t.webStudio.requestQuoteBtn}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quote Request Form */}
      <div
        ref={quoteRef}
        className="mt-16 rounded-2xl bg-[#10243D] border border-white/15 p-6 sm:p-8 max-w-3xl"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#35C9FF]/15 border border-[#35C9FF]/30 flex items-center justify-center text-[#35C9FF]">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {t.webStudio.quoteFormTitle}
            </h2>
            <p className="text-sm text-[#9AAEC3]">{t.webStudio.quoteFormSub}</p>
          </div>
        </div>

        <form onSubmit={handleQuoteSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
              {t.phoneService.customerName} *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
              {t.phoneService.phone} *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998 ..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
              {t.webStudio.projectType}
            </label>
            <select
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            >
              {services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {pickLocalized(svc as unknown as Record<string, unknown>, 'title', lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
              {t.phoneService.preferredContact}
            </label>
            <select
              value={preferredContact}
              onChange={(e) => setPreferredContact(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            >
              <option value="telegram">{t.common.contactMethods.telegram}</option>
              <option value="phone">{t.common.contactMethods.phone}</option>
              <option value="whatsapp">{t.common.contactMethods.whatsapp}</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
              {t.webStudio.projectBrief}
            </label>
            <textarea
              rows={4}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? t.phoneService.submitting : t.webStudio.requestQuoteBtn}
            </button>
          </div>
        </form>
      </div>

      {/* Studio Portfolio Showcase */}
      <div className="mt-16 pt-12 border-t border-white/10">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          {t.webStudio.portfolioTitle}
        </h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {projects.map((project) => {
            const title = pickLocalized(project as unknown as Record<string, unknown>, 'title', lang);
            const desc = pickLocalized(
              project as unknown as Record<string, unknown>,
              'description',
              lang
            );
            let techs: string[] = [];
            try {
              techs = JSON.parse(project.technologies || '[]');
            } catch {
              techs = [];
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
                  <p className="mt-2 text-sm text-[#9AAEC3] flex-1">{desc}</p>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#67D9FF] truncate">{techs.join(' · ')}</span>
                    {project.live_url && (
                      <a
                        href={project.live_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-white hover:text-[#35C9FF] shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {t.portfolio.visitLive}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <OrderConfirmationModal
        orderCode={confirmed?.orderCode || null}
        telegramNotified={confirmed?.telegramNotified || false}
        onClose={() => setConfirmed(null)}
      />
    </div>
  );
}
