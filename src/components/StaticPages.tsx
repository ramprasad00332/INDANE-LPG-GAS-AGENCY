import { ArrowLeft, CalendarCheck, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Village, WebsiteSettings } from '../lib/types.ts';
import {
  MEDIA_ASSETS,
  formatPhoneLink,
  formatWhatsAppLink,
  getVillageWhatsAppLink,
} from '../lib/media.ts';
import { SafeImage } from './SafeImage.tsx';

export function AboutPage({
  settings,
  onNavigate,
}: {
  settings: WebsiteSettings;
  onNavigate: (path: string) => void;
}) {
  return (
    <section className="py-12 sm:py-16 bg-[#FDFDFD]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#0026AE] mb-2">About Our Agency</p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-4">
              Your Local Domestic LPG Gas Service in Nala
            </h1>
            <p className="text-base text-[#202124]/80 leading-relaxed mb-4">
              {settings.businessName}, managed by <strong>{settings.ownerName}</strong>, focuses on
              domestic LPG gas supply and home delivery service requests for customers in Nala and
              nearby areas, subject to applicable service availability and authorized distribution
              arrangements.
            </p>
            <p className="text-base text-[#202124]/75 leading-relaxed mb-4">
              Our goal is to make household LPG service inquiries and delivery coordination more
              convenient for families, women, working households, and local customers.
            </p>
            <p className="text-base text-[#202124]/75 leading-relaxed mb-8">
              With an emphasis on clear communication and local accessibility near Nala Bus Stand,
              we make it easy to check coverage and reach our team with just one call.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={formatPhoneLink(settings.phone)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg tabular-nums"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call {settings.phone}</span>
              </a>
              <a
                href={formatWhatsAppLink(
                  settings.whatsapp,
                  'Hello, I would like to learn more about domestic LPG home delivery in Nala.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 border border-[#202124]/20 hover:bg-[#F4F6FA] text-sm font-semibold rounded-lg"
              >
                <MessageCircle className="w-4 h-4 text-[#0026AE]" aria-hidden="true" />
                <span>WhatsApp Us</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg"
              >
                <span>Request Service</span>
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 overflow-hidden rounded-xl min-h-[360px]">
            <SafeImage
              src={MEDIA_ASSETS.doorstepService}
              alt="Illustrative doorstep LPG delivery coordination"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function DeliveryPage({
  settings,
  onNavigate,
}: {
  settings: WebsiteSettings;
  onNavigate: (path: string) => void;
}) {
  return (
    <section className="py-12 sm:py-16 bg-[#FDFDFD]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="text-sm font-semibold text-[#FD5301] mb-2">Home Delivery Service</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-4">
            Domestic LPG Gas Home Delivery in Nala
          </h1>
          <p className="text-base text-[#202124]/75 leading-relaxed">
            Service requests are accepted for Nala and nearby localities within approximately{' '}
            {settings.coverageRadiusKm} KM, subject to actual availability and authorized
            distribution arrangements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[
            {
              step: 'Step 1',
              title: 'Call or Submit Request',
              desc: `Call ${settings.phone}, message on WhatsApp, or use our online booking form to pick a preferred slot.`,
            },
            {
              step: 'Step 2',
              title: 'Confirm Availability',
              desc: 'Our agency team checks your village locality and confirms delivery coordination details.',
            },
            {
              step: 'Step 3',
              title: 'Doorstep Delivery',
              desc: 'Convenient home delivery arranged directly to your residential address during working hours.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-[#F4F6FA] border border-[#202124]/10 rounded-xl p-6">
              <p className="text-sm font-bold text-[#0026AE] mb-2">{item.step}</p>
              <h2 className="font-display font-bold text-xl text-[#202124] mb-2">{item.title}</h2>
              <p className="text-sm text-[#202124]/75 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div className="aspect-[4/3] overflow-hidden rounded-xl">
            <SafeImage
              src={MEDIA_ASSETS.heroDelivery}
              alt="Illustrative doorstep LPG cylinder delivery"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="aspect-[4/3] overflow-hidden rounded-xl">
            <SafeImage
              src={MEDIA_ASSETS.lpgCylinder}
              alt="Illustrative domestic LPG cylinder placement"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="bg-[#0026AE] text-white rounded-xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display font-bold text-2xl mb-1">Need Gas at Home Today?</h2>
            <p className="text-sm text-white/85">Open Monday to Sunday · 8:00 AM to 6:00 PM</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={formatPhoneLink(settings.phone)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg tabular-nums"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>Call {settings.phone}</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#0026AE] hover:bg-[#F4F6FA] text-sm font-bold rounded-lg"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Request Delivery</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function VillageDetailPage({
  village,
  settings,
  onNavigate,
  onBookWithVillage,
}: {
  village: Village | undefined;
  settings: WebsiteSettings;
  onNavigate: (path: string) => void;
  onBookWithVillage: (villageName: string) => void;
}) {
  if (!village) {
    return (
      <section className="py-20 bg-[#F4F6FA]">
        <div className="max-w-xl mx-auto px-4 text-center">
          <h1 className="font-display font-bold text-2xl text-[#202124] mb-3">
            Village Not Found
          </h1>
          <p className="text-sm text-[#202124]/70 mb-6">
            Please search our directory or call us directly to check delivery availability.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/villages')}
            className="px-6 py-3 bg-[#0026AE] text-white text-sm font-semibold rounded-lg"
          >
            Back to Village Directory
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-16 bg-[#F4F6FA]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/villages')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0026AE] hover:underline mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All Villages &amp; Localities</span>
        </button>

        <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl overflow-hidden">
          <div className="aspect-[21/9] overflow-hidden relative">
            <SafeImage
              src={MEDIA_ASSETS.ruralTownHomes}
              alt={`Illustrative service coverage area for ${village.name}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-6 sm:p-8">
              <div className="text-white">
                <p className="text-xs font-semibold text-[#FFD5C2] mb-1">
                  {village.status === 'serviceable'
                    ? 'Home Delivery Coverage Area'
                    : 'Availability – Contact to Confirm'}
                </p>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl">
                  LPG Gas Home Delivery in {village.name}
                </h1>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3 text-sm text-[#202124]/80">
              <MapPin className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{village.coverageNotes}</p>
            </div>
            {village.distanceKm !== null && (
              <p className="text-sm text-[#202124]/70 tabular-nums">
                Approximate distance from Nala agency: ~{village.distanceKm} km (within our{' '}
                {settings.coverageRadiusKm} KM service area).
              </p>
            )}
            <p className="text-xs text-[#202124]/60">
              Service availability and delivery scheduling are subject to confirmation by phone and
              authorized domestic LPG distribution arrangements.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={formatPhoneLink(settings.phone)}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg tabular-nums"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call Now – {settings.phone}</span>
              </a>
              <a
                href={getVillageWhatsAppLink(settings.whatsapp, village.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#202124]/20 hover:bg-[#F4F6FA] text-sm font-semibold rounded-lg"
              >
                <MessageCircle className="w-4 h-4 text-[#0026AE]" aria-hidden="true" />
                <span>WhatsApp for {village.name}</span>
              </a>
              <button
                type="button"
                onClick={() => onBookWithVillage(village.name)}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg"
              >
                <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                <span>Request Home Delivery</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LegalPage({
  type,
  settings,
}: {
  type: 'privacy' | 'terms' | 'cancellation';
  settings: WebsiteSettings;
}) {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      paragraphs: [
        `${settings.businessName} collects contact details (name, mobile number, address, village, and preferred delivery slot) solely to coordinate domestic LPG home delivery requests and respond to customer inquiries.`,
        'We do not sell or share your personal details with third-party marketers. Information submitted through our booking or inquiry forms is stored securely and accessible only to authorized agency administrators.',
        `For data inquiries or corrections, please contact ${settings.ownerName} at ${settings.email} or call ${settings.phone}.`,
      ],
    },
    terms: {
      title: 'Terms and Conditions',
      paragraphs: [
        settings.disclaimerText,
        'Submitting a service request online does not guarantee delivery on a specific minute or date. All delivery requests are subject to service area verification, stock availability, and agency confirmation.',
        'Please ensure your domestic LPG connection follows all applicable household safety norms and authorized distribution guidelines.',
      ],
    },
    cancellation: {
      title: 'Cancellation & Rescheduling Policy',
      paragraphs: [
        `Customers wishing to reschedule or cancel a submitted service request can call us directly on ${settings.phone} or message on WhatsApp between 8:00 AM and 6:00 PM (Monday to Sunday).`,
        'There are no online cancellation fees charged for coordination requests submitted on this website. Please reference your Request ID when calling for faster assistance.',
      ],
    },
  }[type];

  return (
    <section className="py-14 bg-[#F4F6FA]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-8 sm:p-10 space-y-5">
          <h1 className="font-display font-extrabold text-3xl text-[#202124]">{content.title}</h1>
          {content.paragraphs.map((p, idx) => (
            <p key={idx} className="text-sm sm:text-base text-[#202124]/80 leading-relaxed">
              {p}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
