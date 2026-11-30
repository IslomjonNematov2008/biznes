import { CheckCircle2, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface OrderConfirmationModalProps {
  orderCode: string | null;
  telegramNotified: boolean;
  onClose: () => void;
}

export function OrderConfirmationModal({
  orderCode,
  telegramNotified,
  onClose,
}: OrderConfirmationModalProps) {
  const { t } = useApp();

  if (!orderCode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#10243D] border border-white/15 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#35C9FF]/15 border border-[#35C9FF]/30 flex items-center justify-center text-[#35C9FF]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {t.common.orderSuccessTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9AAEC3] hover:text-white hover:bg-white/5 transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl bg-[#071426] border border-white/10 p-4">
          <div className="text-xs text-[#9AAEC3]">{t.common.orderCodeLabel}</div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold text-[#35C9FF]">
            {orderCode}
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 text-sm text-[#E8EEF5]">
          <Send className="w-4 h-4 mt-0.5 shrink-0 text-[#67D9FF]" />
          <span>
            {telegramNotified ? t.common.telegramSent : t.common.telegramPending}
          </span>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-[#35C9FF] text-[#071426] font-semibold text-sm hover:bg-[#67D9FF] transition-colors cursor-pointer"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
