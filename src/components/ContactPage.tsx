import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import type { WebsiteSettings } from '../lib/types.ts';
import {
  DEFAULT_BUSINESS,
  formatPhoneLink,
  formatWhatsAppLink,
  isSafeHttpUrl,
} from '../lib/media.ts';

interface ContactPageProps {
  settings: WebsiteSettings;
  onNavigate: (path: string) => void;
}

export function ContactPage({ settings, onNavigate }: ContactPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Home Delivery Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to send message.');
        return;
      }
      setSuccess(data.message || 'Thank you! Your inquiry has been received.');
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Connection error. Please call 9905381978 directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 bg-[#F4F6FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-semibold text-[#0026AE] mb-2">Contact &amp; Location</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-3">
            Contact {settings.businessName}
          </h1>
          <p className="text-base text-[#202124]/75">
            Call, WhatsApp, email, or visit our office near Bajrangbali Mandir, Bus Stand, Nala.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-10">
          {/* Contact Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 space-y-4 text-sm">
              <div>
                <p className="text-xs text-[#202124]/55 mb-0.5">Management</p>
                <p className="font-display font-bold text-base text-[#202124]">
                  {settings.ownerName}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#202124]">Agency Address</p>
                  <p className="text-[#202124]/75">
                    {settings.addressLine1}
                    <br />
                    {settings.addressLine2} – {settings.pinCode}, India
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#202124]">Business Hours</p>
                  <p className="text-[#202124]/75">Monday to Sunday · 8:00 AM to 6:00 PM</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#202124]">Phone &amp; WhatsApp</p>
                  <a
                    href={formatPhoneLink(settings.phone)}
                    className="text-[#0026AE] font-semibold hover:underline tabular-nums"
                  >
                    +91 {settings.phone}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#202124]">Email</p>
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-[#0026AE] hover:underline break-all"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a
                href={formatPhoneLink(settings.phone)}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call Now</span>
              </a>
              <a
                href={formatWhatsAppLink(
                  settings.whatsapp,
                  'Hello, I would like to inquire about domestic LPG home delivery in Nala.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>

            <div className="flex flex-wrap gap-3">
              {settings.facebookEnabled && isSafeHttpUrl(settings.facebookUrl) && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FDFDFD] border border-[#202124]/15 hover:bg-[#EEF2FF] text-[#0026AE] text-xs font-semibold rounded-lg"
                >
                  <Facebook className="w-4 h-4" aria-hidden="true" />
                  <span>Facebook</span>
                </a>
              )}
              {settings.instagramEnabled && isSafeHttpUrl(settings.instagramUrl) && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FDFDFD] border border-[#202124]/15 hover:bg-[#FFF4EE] text-[#FD5301] text-xs font-semibold rounded-lg"
                >
                  <Instagram className="w-4 h-4" aria-hidden="true" />
                  <span>Instagram</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/villages')}
                className="px-4 py-2.5 bg-[#FDFDFD] border border-[#202124]/15 hover:bg-white text-[#202124] text-xs font-semibold rounded-lg"
              >
                Check Village Coverage
              </button>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display font-bold text-2xl text-[#202124]">Send Us a Message</h2>

            {error && (
              <div className="p-3 rounded-lg bg-[#FFF4EE] border border-[#FD5301]/30 text-sm text-[#9A2E00]">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-lg bg-[#EEF2FF] border border-[#0026AE]/25 text-sm text-[#0026AE] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="c-name">
                  Full Name *
                </label>
                <input
                  id="c-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="c-phone">
                  Mobile Number *
                </label>
                <input
                  id="c-phone"
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="c-email">
                  Email (Optional)
                </label>
                <input
                  id="c-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="c-subject">
                  Subject
                </label>
                <input
                  id="c-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="c-msg">
                Message *
              </label>
              <textarea
                id="c-msg"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                placeholder="How can our agency help you?"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3 bg-[#FD5301] hover:bg-[#E04800] disabled:bg-[#202124]/25 text-white text-sm font-bold rounded-lg transition-colors"
            >
              {submitting ? 'Sending...' : 'Send Inquiry'}
            </button>
          </form>
        </div>

        {/* Map Embed */}
        <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl overflow-hidden">
          <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#202124]/10">
            <span className="font-display font-bold text-sm text-[#202124]">
              Map: Near Bajrangbali Mandir, Bus Stand, Nala
            </span>
            <a
              href={DEFAULT_BUSINESS.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-[#0026AE] hover:underline"
            >
              Get Directions
            </a>
          </div>
          {isSafeHttpUrl(settings.googleMapsEmbedUrl) && (
            <iframe
              title="Agency Location Map"
              src={settings.googleMapsEmbedUrl}
              className="w-full h-[380px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          )}
        </div>
      </div>
    </section>
  );
}
