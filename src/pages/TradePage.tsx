import React, { useState } from 'react';
import { ShieldAlert, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OrderConfirmationModal } from '../components/OrderConfirmationModal';

export function TradePage() {
  const { t, showToast } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredContact, setPreferredContact] = useState('telegram');
  const [deviceModel, setDeviceModel] = useState('');
  const [storageCapacity, setStorageCapacity] = useState('128GB');
  const [conditionGrade, setConditionGrade] = useState('good');
  const [askingPrice, setAskingPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imeiAcknowledged, setImeiAcknowledged] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    orderCode: string;
    telegramNotified: boolean;
  } | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []).slice(0, 4);
    setFiles(selected);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      customerName.trim().length < 2 ||
      phone.replace(/\D/g, '').length < 7 ||
      !deviceModel.trim() ||
      !askingPrice
    ) {
      showToast(t.common.requiredFields, 'error');
      return;
    }
    if (!imeiAcknowledged) {
      showToast(t.trade.disclaimerText, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('customerName', customerName.trim());
      formData.append('phone', phone.trim());
      formData.append('preferredContact', preferredContact);
      formData.append('deviceModel', deviceModel.trim());
      formData.append('storageCapacity', storageCapacity);
      formData.append('conditionGrade', conditionGrade);
      formData.append('askingPrice', String(Number(askingPrice)));
      formData.append('description', description.trim());
      formData.append('imeiAcknowledged', 'true');
      files.forEach((file) => formData.append('photos', file));

      const res = await fetch('/api/trade', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Submission failed', 'error');
        return;
      }

      setConfirmed({
        orderCode: data.submissionCode,
        telegramNotified: Boolean(data.telegramNotified),
      });
      setCustomerName('');
      setPhone('');
      setDeviceModel('');
      setAskingPrice('');
      setDescription('');
      setFiles([]);
      setImeiAcknowledged(false);
    } catch {
      showToast('Network error submitting trade listing', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
        {t.trade.title}
      </h1>
      <p className="mt-3 text-base text-[#9AAEC3]">{t.trade.subtitle}</p>

      {/* IMEI Verification Disclaimer */}
      <div className="mt-6 rounded-xl bg-[#10243D] border border-amber-400/35 p-5 flex items-start gap-3.5">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-bold text-white">{t.trade.disclaimerTitle}</h2>
          <p className="mt-1 text-sm text-[#E8EEF5]/90 leading-relaxed">
            {t.trade.disclaimerText}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-2xl bg-[#10243D] border border-white/15 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-5"
      >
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
            {t.trade.modelLabel} *
          </label>
          <input
            type="text"
            required
            value={deviceModel}
            onChange={(e) => setDeviceModel(e.target.value)}
            placeholder="iPhone 14 Pro / Samsung S23 Ultra..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
            {t.trade.storageLabel} *
          </label>
          <select
            value={storageCapacity}
            onChange={(e) => setStorageCapacity(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
          >
            <option value="64GB">64GB</option>
            <option value="128GB">128GB</option>
            <option value="256GB">256GB</option>
            <option value="512GB">512GB</option>
            <option value="1TB">1TB</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
            {t.trade.conditionLabel} *
          </label>
          <select
            value={conditionGrade}
            onChange={(e) => setConditionGrade(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
          >
            <option value="mint">{t.trade.condMint}</option>
            <option value="good">{t.trade.condGood}</option>
            <option value="fair">{t.trade.condFair}</option>
            <option value="needs_service">{t.trade.condService}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
            {t.trade.askingPriceLabel} *
          </label>
          <input
            type="number"
            min="0"
            step="1"
            required
            value={askingPrice}
            onChange={(e) => setAskingPrice(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white font-mono-tabular focus:border-[#35C9FF] focus:outline-none"
          />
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

        <div>
          <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
            {t.trade.photosLabel}
          </label>
          <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#071426] border border-dashed border-white/20 text-sm text-[#9AAEC3] hover:border-[#35C9FF] cursor-pointer">
            <Upload className="w-4 h-4 text-[#35C9FF] shrink-0" />
            <span className="truncate">
              {files.length > 0 ? `${files.length} file(s) selected` : 'JPG / PNG / WebP'}
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
            {t.trade.descLabel}
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex items-start gap-3 text-sm text-[#E8EEF5] cursor-pointer">
            <input
              type="checkbox"
              checked={imeiAcknowledged}
              onChange={(e) => setImeiAcknowledged(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#35C9FF]"
            />
            <span>{t.trade.imeiCheckbox}</span>
          </label>
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t.phoneService.submitting : t.trade.submitTradeBtn}
          </button>
        </div>
      </form>

      <OrderConfirmationModal
        orderCode={confirmed?.orderCode || null}
        telegramNotified={confirmed?.telegramNotified || false}
        onClose={() => setConfirmed(null)}
      />
    </div>
  );
}
