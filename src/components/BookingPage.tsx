import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Phone, Printer } from 'lucide-react';
import type { SlotAvailability, Village, WebsiteSettings } from '../lib/types.ts';
import { REQUEST_TYPES, formatPhoneLink, formatWhatsAppLink } from '../lib/media.ts';
import { formatReadableDate, getTodayIST } from '../lib/time.ts';

interface BookingPageProps {
  settings: WebsiteSettings;
  villages: Village[];
  initialVillage?: string;
  onNavigate: (path: string) => void;
}

interface BookingConfirmation {
  referenceId: string;
  fullName: string;
  mobile: string;
  villageName: string;
  preferredDate: string;
  slotLabel: string;
  requestType: string;
  villageStatus: string;
}

export function BookingPage({
  settings,
  villages,
  initialVillage = '',
  onNavigate,
}: BookingPageProps) {
  const todayIST = getTodayIST();
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [villageName, setVillageName] = useState(initialVillage);
  const [landmark, setLandmark] = useState('');
  const [pinCode, setPinCode] = useState(settings.pinCode || '815355');
  const [preferredDate, setPreferredDate] = useState(todayIST);
  const [preferredSlot, setPreferredSlot] = useState('');
  const [requestType, setRequestType] = useState<string>(REQUEST_TYPES[0]);
  const [message, setMessage] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [websiteHp, setWebsiteHp] = useState('');

  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [dayOpen, setDayOpen] = useState(true);
  const [dayReason, setDayReason] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  useEffect(() => {
    if (initialVillage) setVillageName(initialVillage);
  }, [initialVillage]);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setPreferredSlot('');
    fetch(`/api/availability?date=${encodeURIComponent(preferredDate)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setDayOpen(Boolean(data.isOpen));
        setDayReason(data.reason || '');
        const list: SlotAvailability[] = Array.isArray(data.slots) ? data.slots : [];
        setSlots(list);
        const firstAvailable = list.find((s) => s.available);
        if (firstAvailable) setPreferredSlot(firstAvailable.time);
      })
      .catch(() => {
        if (!active) return;
        setDayOpen(false);
        setDayReason('Unable to load slot availability. Please call 9905381978.');
        setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [preferredDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!consentGiven) {
      setError('Please check the consent box to submit your service request.');
      return;
    }
    if (!preferredSlot) {
      setError('Please select an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          mobile,
          alternateMobile,
          email,
          address,
          villageName,
          landmark,
          pinCode,
          preferredDate,
          preferredSlot,
          requestType,
          message,
          consentGiven,
          websiteHp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to submit request. Please check your entries.');
        return;
      }

      setConfirmation({
        referenceId: data.request.referenceId,
        fullName: data.request.fullName,
        mobile: data.request.mobile,
        villageName: data.request.villageName,
        preferredDate: data.request.preferredDate,
        slotLabel: data.slotLabel || data.request.preferredSlot,
        requestType: data.request.requestType,
        villageStatus: data.villageStatus || 'pending_confirmation',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('Connection error. Please call 9905381978 to request delivery directly.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <section className="py-16 bg-[#F4F6FA] min-h-[75vh]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-8 sm:p-10">
            <CheckCircle2 className="w-12 h-12 text-[#0026AE] mb-4" aria-hidden="true" />
            <h1 className="font-display font-extrabold text-3xl text-[#202124] mb-2">
              Service Request Received
            </h1>
            <p className="text-base text-[#202124]/75 mb-6">
              Thank you, {confirmation.fullName}. Our agency team will contact you to confirm
              availability and delivery coordination.
            </p>

            <div className="bg-[#F4F6FA] rounded-lg p-5 mb-6 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#202124]/65">Reference ID</span>
                <span className="font-mono font-bold text-[#0026AE] tabular-nums">
                  {confirmation.referenceId}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#202124]/65">Mobile</span>
                <span className="font-semibold tabular-nums">{confirmation.mobile}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#202124]/65">Village / Locality</span>
                <span className="font-semibold">{confirmation.villageName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#202124]/65">Preferred Date</span>
                <span className="font-semibold">{formatReadableDate(confirmation.preferredDate)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#202124]/65">Time Slot</span>
                <span className="font-semibold">{confirmation.slotLabel}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#202124]/65">Request Type</span>
                <span className="font-semibold">{confirmation.requestType}</span>
              </div>
            </div>

            {confirmation.villageStatus !== 'serviceable' && (
              <p className="text-xs text-[#202124]/70 bg-[#FFF4EE] border border-[#FD5301]/25 rounded-lg p-3.5 mb-6">
                Delivery availability for {confirmation.villageName} will be confirmed by phone when
                our team reviews your request.
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <a
                href={formatPhoneLink(settings.phone)}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call {settings.phone}</span>
              </a>
              <a
                href={formatWhatsAppLink(
                  settings.whatsapp,
                  `Hello, I just submitted service request ${confirmation.referenceId} for ${confirmation.villageName} on ${confirmation.preferredDate}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <span>Share on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-3 border border-[#202124]/15 hover:bg-[#F4F6FA] text-sm font-semibold rounded-lg transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#0026AE] hover:underline"
              >
                <span>Back to Home</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-16 bg-[#F4F6FA]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold text-[#0026AE] mb-2">
            Service Coordination Request
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-3">
            Request LPG Home Delivery
          </h1>
          <p className="text-base text-[#202124]/75 max-w-2xl">
            Submit your details and preferred time slot below. For immediate help during business
            hours (8:00 AM – 6:00 PM), call{' '}
            <a href={formatPhoneLink(settings.phone)} className="font-bold text-[#FD5301] hover:underline tabular-nums">
              {settings.phone}
            </a>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-8 bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 sm:p-8 space-y-5"
          >
            {error && (
              <div className="p-4 rounded-lg bg-[#FFF4EE] border border-[#FD5301]/30 text-sm text-[#9A2E00] font-medium" role="alert">
                {error}
              </div>
            )}

            {/* Honeypot hidden field */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteHp}
              onChange={(e) => setWebsiteHp(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-name">
                  Customer Full Name *
                </label>
                <input
                  id="req-name"
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="Your full name"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-mobile">
                  Mobile Number *
                </label>
                <input
                  id="req-mobile"
                  required
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="10-digit mobile number"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-alt-mobile">
                  Alternate Mobile (Optional)
                </label>
                <input
                  id="req-alt-mobile"
                  type="tel"
                  value={alternateMobile}
                  onChange={(e) => setAlternateMobile(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="Optional alternate phone"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-email">
                  Email Address (Optional)
                </label>
                <input
                  id="req-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-village">
                  Village or Locality *
                </label>
                <input
                  id="req-village"
                  required
                  list="village-options"
                  value={villageName}
                  onChange={(e) => setVillageName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="Type or select village"
                />
                <datalist id="village-options">
                  {villages.map((v) => (
                    <option key={v.id} value={v.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-pin">
                  PIN Code *
                </label>
                <input
                  id="req-pin"
                  required
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="815355"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-address">
                  Full Address *
                </label>
                <input
                  id="req-address"
                  required
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="House / street / mohalla"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-landmark">
                  Landmark
                </label>
                <input
                  id="req-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  placeholder="Near temple, school, chowk..."
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-type">
                Service Request Type *
              </label>
              <select
                id="req-type"
                value={requestType}
                onChange={(e) => setRequestType(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
              >
                {REQUEST_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Date & Dynamic Slot Picker */}
            <div className="pt-2 border-t border-[#202124]/10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-date">
                    Preferred Service Date *
                  </label>
                  <input
                    id="req-date"
                    type="date"
                    required
                    min={todayIST}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                  />
                </div>
                <div className="flex items-end">
                  <p className="text-xs text-[#202124]/65 pb-2">
                    Slots follow Asia/Kolkata time (IST) and live agency hours.
                  </p>
                </div>
              </div>

              <label className="block text-sm font-semibold text-[#202124] mb-2">
                Preferred Time Slot *
              </label>
              {loadingSlots ? (
                <p className="text-sm text-[#202124]/60 py-3">Checking available slots...</p>
              ) : !dayOpen ? (
                <p className="text-sm text-[#9A2E00] bg-[#FFF4EE] border border-[#FD5301]/25 rounded-lg p-3">
                  {dayReason || 'No slots available on this date.'} Please select another date.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {slots.map((slot) => {
                    const selected = preferredSlot === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setPreferredSlot(slot.time)}
                        className={`px-4 py-3 rounded-lg border text-left text-sm transition-colors ${
                          !slot.available
                            ? 'bg-[#F4F6FA] border-[#202124]/10 text-[#202124]/40 cursor-not-allowed'
                            : selected
                              ? 'bg-[#0026AE] border-[#0026AE] text-white font-semibold'
                              : 'bg-[#FDFDFD] border-[#202124]/20 text-[#202124] hover:border-[#0026AE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="tabular-nums">{slot.label}</span>
                          {!slot.available && (
                            <span className="text-xs">{slot.reason || 'Full'}</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#202124] mb-1.5" htmlFor="req-msg">
                Additional Notes (Optional)
              </label>
              <textarea
                id="req-msg"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0026AE]"
                placeholder="Any delivery directions or questions..."
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#202124]/75 cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0026AE]"
                required
              />
              <span>
                I consent to the agency contacting me by phone or WhatsApp regarding this service
                request. I understand this form is for local delivery coordination and customer
                inquiries, not an official Indane refill booking portal.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || !dayOpen || !preferredSlot}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 bg-[#FD5301] hover:bg-[#E04800] disabled:bg-[#202124]/25 text-white text-base font-bold rounded-lg transition-colors"
            >
              <CalendarCheck className="w-5 h-5" aria-hidden="true" />
              <span>{submitting ? 'Submitting Request...' : 'Submit Service Request'}</span>
            </button>
          </form>

          {/* Right Help Column */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-[#0026AE] text-white rounded-xl p-6">
              <h2 className="font-display font-bold text-xl mb-2">Prefer a Direct Call?</h2>
              <p className="text-sm text-white/85 leading-relaxed mb-5">
                Speak directly with our Nala agency team to confirm domestic LPG delivery
                availability in your village.
              </p>
              <a
                href={formatPhoneLink(settings.phone)}
                className="inline-flex items-center justify-center gap-2 w-full py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call {settings.phone}</span>
              </a>
            </div>

            <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 space-y-3 text-sm text-[#202124]/80">
              <div className="flex items-center gap-2 font-display font-bold text-[#202124]">
                <Clock className="w-4 h-4 text-[#0026AE]" aria-hidden="true" />
                <span>Important Notice</span>
              </div>
              <p className="leading-relaxed text-xs">{settings.disclaimerText}</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
