import React, { useEffect, useRef, useState } from 'react';
import { Clock, Info, Wrench } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickLocalized } from '../translations';
import type { ServiceItem } from '../types';
import { MediaImage } from '../components/MediaImage';
import { OrderConfirmationModal } from '../components/OrderConfirmationModal';

export function PhoneServicePage() {
  const { t, lang, showToast, refreshBootstrap } = useApp();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deviceBrand, setDeviceBrand] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [problemDescription, setProblemDescription] = useState('');
  const [preferredContact, setPreferredContact] = useState('telegram');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    orderCode: string;
    telegramNotified: boolean;
  } | null>(null);

  const formRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/api/services?type=phone_service')
      .then((r) => r.json())
      .then((rows) => {
        setServices(rows);
        if (rows.length > 0) setSelectedServiceId(String(rows[0].id));
      })
      .catch(() => showToast('Failed to load services', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  function handleSelectService(id: number) {
    setSelectedServiceId(String(id));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleSubmit(e: React.FormEvent) {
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
          orderCategory: 'phone_service',
          serviceId: selectedServiceId ? Number(selectedServiceId) : null,
          deviceBrand: deviceBrand.trim(),
          deviceModel: deviceModel.trim(),
          problemDescription: problemDescription.trim(),
          preferredContact,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Submission failed', 'error');
        return;
      }
      setConfirmed({
        orderCode: data.orderCode,
        telegramNotified: Boolean(data.telegramNotified),
      });
      setCustomerName('');
      setPhone('');
      setDeviceBrand('');
      setDeviceModel('');
      setProblemDescription('');
      refreshBootstrap();
    } catch {
      showToast('Network error submitting booking', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {t.phoneService.title}
        </h1>
        <p className="mt-3 text-base text-[#9AAEC3]">{t.phoneService.subtitle}</p>
      </div>

      {/* Diagnostic Disclaimer */}
      <div className="mt-6 rounded-xl bg-[#10243D] border border-[#35C9FF]/25 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#35C9FF] shrink-0 mt-0.5" />
        <p className="text-sm text-[#E8EEF5] leading-relaxed">{t.phoneService.disclaimer}</p>
      </div>

      {/* Services Grid */}
      {loading ? (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-[#10243D]/60 border border-white/10 animate-pulse"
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
            const est = pickLocalized(
              svc as unknown as Record<string, unknown>,
              'estimated_time',
              lang
            );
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
                  <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed flex-1">{desc}</p>

                  <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#9AAEC3]">{t.phoneService.startingFrom}</span>
                      <span className="font-mono-tabular text-sm font-bold text-[#35C9FF]">
                        {svc.starting_price > 0
                          ? `$${svc.starting_price.toFixed(2)}`
                          : t.common.freeConsultation}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#E8EEF5]">
                      <span className="text-[#9AAEC3] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {t.phoneService.estTime}
                      </span>
                      <span>{est}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectService(svc.id)}
                    className="mt-4 w-full py-2.5 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors cursor-pointer"
                  >
                    {t.phoneService.orderServiceBtn}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Service Booking Form */}
      <div
        ref={formRef}
        className="mt-16 rounded-2xl bg-[#10243D] border border-white/15 p-6 sm:p-8 max-w-3xl"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#35C9FF]/15 border border-[#35C9FF]/30 flex items-center justify-center text-[#35C9FF]">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {t.phoneService.formTitle}
            </h2>
            <p className="text-sm text-[#9AAEC3]">{t.phoneService.formSubtitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              {t.phoneService.brand}
            </label>
            <input
              type="text"
              value={deviceBrand}
              onChange={(e) => setDeviceBrand(e.target.value)}
              placeholder="Apple / Samsung / Xiaomi..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
              {t.phoneService.model}
            </label>
            <input
              type="text"
              value={deviceModel}
              onChange={(e) => setDeviceModel(e.target.value)}
              placeholder="iPhone 15 Pro / Galaxy S24..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
              {t.phoneService.requestedService}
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
              {t.phoneService.problemDesc}
            </label>
            <textarea
              rows={4}
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? t.phoneService.submitting : t.phoneService.submitBtn}
            </button>
          </div>
        </form>
      </div>

      <OrderConfirmationModal
        orderCode={confirmed?.orderCode || null}
        telegramNotified={confirmed?.telegramNotified || false}
        onClose={() => setConfirmed(null)}
      />
    </div>
  );
}
