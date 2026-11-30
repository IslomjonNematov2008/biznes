import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickLocalized } from '../translations';
import { MediaImage } from './MediaImage';
import { OrderConfirmationModal } from './OrderConfirmationModal';

export function CartDrawer() {
  const {
    t,
    lang,
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    showToast,
    refreshBootstrap,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredContact, setPreferredContact] = useState('telegram');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderCode: string;
    telegramNotified: boolean;
  } | null>(null);

  if (!isCartOpen && !confirmedOrder) return null;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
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
          orderCategory: 'phone_market',
          preferredContact,
          problemDescription: notes.trim(),
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Order failed', 'error');
        return;
      }

      clearCart();
      setCustomerName('');
      setPhone('');
      setNotes('');
      setIsCartOpen(false);
      setConfirmedOrder({
        orderCode: data.orderCode,
        telegramNotified: Boolean(data.telegramNotified),
      });
      refreshBootstrap();
    } catch {
      showToast('Network error submitting order', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md h-full bg-[#071426] border-l border-white/10 flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#35C9FF]" />
                <h2 className="font-display text-lg font-bold text-white">{t.market.cartTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-lg text-[#9AAEC3] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center text-[#9AAEC3] text-sm">
                  {t.market.cartEmpty}
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((item) => {
                      const title = pickLocalized(
                        item.product as unknown as Record<string, unknown>,
                        'name',
                        lang
                      );
                      return (
                        <div
                          key={item.product.id}
                          className="flex gap-3 p-3 rounded-xl bg-[#10243D] border border-white/10"
                        >
                          <MediaImage
                            src={item.product.image_url}
                            alt={title}
                            className="w-16 h-16 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-white truncate">{title}</div>
                            <div className="mt-0.5 font-mono-tabular text-xs text-[#67D9FF]">
                              ${item.product.price.toFixed(2)}
                            </div>
                            <div className="mt-2 flex items-center justify-between">
                              <div className="inline-flex items-center rounded-lg bg-[#071426] border border-white/10">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                                  className="p-1.5 text-[#9AAEC3] hover:text-white cursor-pointer"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-2.5 text-xs font-mono-tabular text-white">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                                  disabled={item.quantity >= item.product.stock_quantity}
                                  className="p-1.5 text-[#9AAEC3] hover:text-white disabled:opacity-40 cursor-pointer"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.product.id)}
                                className="p-1.5 text-[#9AAEC3] hover:text-rose-400 cursor-pointer"
                                aria-label="Remove item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleCheckout} className="pt-4 border-t border-white/10 space-y-3">
                    <h3 className="font-display text-sm font-semibold text-white">
                      {t.market.checkoutTitle}
                    </h3>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={t.phoneService.customerName}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#10243D] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.phoneService.phone}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#10243D] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
                    />
                    <select
                      value={preferredContact}
                      onChange={(e) => setPreferredContact(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#10243D] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
                    >
                      <option value="telegram">{t.common.contactMethods.telegram}</option>
                      <option value="phone">{t.common.contactMethods.phone}</option>
                      <option value="whatsapp">{t.common.contactMethods.whatsapp}</option>
                    </select>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t.market.deliveryNotes}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#10243D] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
                    />

                    <div className="pt-3 flex items-center justify-between text-sm">
                      <span className="text-[#9AAEC3]">{t.market.subtotal}</span>
                      <span className="font-mono-tabular text-lg font-bold text-[#35C9FF]">
                        ${cartSubtotal.toFixed(2)}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-semibold text-sm hover:bg-[#67D9FF] transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? t.phoneService.submitting : t.market.placeOrderBtn}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <OrderConfirmationModal
        orderCode={confirmedOrder?.orderCode || null}
        telegramNotified={confirmedOrder?.telegramNotified || false}
        onClose={() => setConfirmedOrder(null)}
      />
    </>
  );
}
