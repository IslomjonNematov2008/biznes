import React, { useState } from 'react';
import { Clock, ExternalLink, MapPin, Phone, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ContactPage() {
  const { t, lang, settings, showToast } = useApp();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const workingHours =
    lang === 'uz'
      ? settings.working_hours_uz
      : lang === 'ru'
        ? settings.working_hours_ru
        : settings.working_hours_en;

  const location =
    lang === 'uz'
      ? settings.location_uz
      : lang === 'ru'
        ? settings.location_ru
        : settings.location_en;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      fullName.trim().length < 2 ||
      phone.replace(/\D/g, '').length < 7 ||
      message.trim().length < 5
    ) {
      showToast(t.common.requiredFields, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to send message', 'error');
        return;
      }
      setSent(true);
      setFullName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast(t.contact.sentSuccess, 'success');
    } catch {
      showToast('Network error sending message', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {t.contact.title}
        </h1>
        <p className="mt-3 text-base text-[#9AAEC3]">{t.contact.subtitle}</p>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contact Form */}
        <div className="lg:col-span-7 rounded-2xl bg-[#10243D] border border-white/15 p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-white">{t.contact.formTitle}</h2>

          {sent && (
            <div className="mt-4 rounded-xl bg-[#071426] border border-[#35C9FF]/40 p-4 text-sm text-[#67D9FF]">
              {t.contact.sentSuccess}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                {t.phoneService.customerName} *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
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
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                {t.contact.emailLabel}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                {t.contact.subjectLabel}
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#E8EEF5] mb-1.5">
                {t.contact.messageLabel} *
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#35C9FF] text-[#071426] font-bold text-sm hover:bg-[#67D9FF] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? t.phoneService.submitting : t.contact.sendBtn}
              </button>
            </div>
          </form>
        </div>

        {/* Configurable Contact Details */}
        <div className="lg:col-span-5 rounded-2xl bg-[#10243D] border border-white/10 p-6 sm:p-8 space-y-6 h-fit">
          <h2 className="font-display text-xl font-bold text-white">{t.contact.infoTitle}</h2>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#35C9FF] mt-1 shrink-0" />
              <div>
                <div className="text-xs text-[#9AAEC3]">{t.contact.phoneLabel}</div>
                <div className="mt-0.5 text-white font-mono-tabular">
                  {settings.phone_number || (
                    <span className="text-[#9AAEC3]/70 italic font-sans">
                      {t.contact.notConfigured}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#35C9FF] mt-1 shrink-0" />
              <div>
                <div className="text-xs text-[#9AAEC3]">{t.contact.hoursLabel}</div>
                <div className="mt-0.5 text-white">
                  {workingHours || (
                    <span className="text-[#9AAEC3]/70 italic">{t.contact.notConfigured}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#35C9FF] mt-1 shrink-0" />
              <div>
                <div className="text-xs text-[#9AAEC3]">{t.contact.locationLabel}</div>
                <div className="mt-0.5 text-white">
                  {location || (
                    <span className="text-[#9AAEC3]/70 italic">{t.contact.notConfigured}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-white/10">
            <div className="text-xs text-[#9AAEC3] mb-3">{t.contact.socialLabel}</div>
            <div className="flex flex-wrap gap-3">
              {settings.telegram_url ? (
                <a
                  href={settings.telegram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#071426] border border-white/15 text-xs font-semibold text-white hover:border-[#35C9FF]"
                >
                  Telegram
                  <ExternalLink className="w-3.5 h-3.5 text-[#35C9FF]" />
                </a>
              ) : (
                <span className="text-xs text-[#9AAEC3]/70">
                  Telegram: {t.contact.notConfigured}
                </span>
              )}

              {settings.instagram_url ? (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#071426] border border-white/15 text-xs font-semibold text-white hover:border-[#35C9FF]"
                >
                  Instagram
                  <ExternalLink className="w-3.5 h-3.5 text-[#35C9FF]" />
                </a>
              ) : (
                <span className="text-xs text-[#9AAEC3]/70">
                  Instagram: {t.contact.notConfigured}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
