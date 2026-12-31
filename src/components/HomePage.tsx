import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Facebook,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from 'lucide-react';
import type {
  CustomerReviewItem,
  GalleryImageItem,
  Village,
  WebsiteSettings,
} from '../lib/types.ts';
import {
  DEFAULT_BUSINESS,
  MEDIA_ASSETS,
  formatPhoneLink,
  formatWhatsAppLink,
  isSafeHttpUrl,
} from '../lib/media.ts';
import { SafeImage } from './SafeImage.tsx';
import { VillageDirectorySection } from './VillageDirectorySection.tsx';

interface HomePageProps {
  settings: WebsiteSettings;
  villages: Village[];
  reviews: CustomerReviewItem[];
  gallery: GalleryImageItem[];
  onNavigate: (path: string) => void;
  onBookWithVillage: (villageName: string) => void;
}

export function HomePage({
  settings,
  villages,
  reviews,
  gallery,
  onNavigate,
  onBookWithVillage,
}: HomePageProps) {
  const [lightboxImage, setLightboxImage] = useState<GalleryImageItem | null>(null);

  const phoneHref = formatPhoneLink(settings.phone);
  const waHref = formatWhatsAppLink(
    settings.whatsapp,
    'Hello, I need domestic LPG gas home delivery service in Nala. Please confirm service availability.',
  );

  const featuredGallery = gallery.slice(0, 6);
  const approvedReviews = reviews.slice(0, 3);

  const services = [
    {
      title: 'Domestic LPG Gas Cylinder Supply',
      desc: 'Inquire about domestic household LPG gas supply and local distribution arrangements in Nala.',
      image: MEDIA_ASSETS.lpgCylinder,
    },
    {
      title: 'LPG Home Delivery Requests',
      desc: 'Submit your preferred date and time slot for convenient doorstep delivery coordination.',
      image: MEDIA_ASSETS.doorstepService,
    },
    {
      title: 'Delivery Availability Check',
      desc: `Confirm whether your village or locality falls within our ${settings.coverageRadiusKm} KM service area.`,
      image: MEDIA_ASSETS.ruralTownHomes,
    },
    {
      title: 'Household Customer Support',
      desc: 'Direct phone and WhatsApp assistance for existing families, elderly households, and new inquiries.',
      image: MEDIA_ASSETS.kitchenHousewife,
    },
  ];

  return (
    <div className="bg-[#FDFDFD]">
      {/* 1. CINEMATIC HERO SECTION */}
      <section className="relative min-h-[600px] lg:min-h-[680px] flex items-center overflow-hidden bg-[#001B80]">
        <SafeImage
          src={MEDIA_ASSETS.heroDelivery}
          alt="Illustrative visual showing domestic LPG gas cylinder home delivery in Nala"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Measured scrim for crisp WCAG AA contrast */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#001B80]/92 via-[#0026AE]/72 to-black/35"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 w-full">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-white/90 mb-3">
              Near Bajrangbali Mandir, Bus Stand, Nala · Open 8 AM – 6 PM Daily
            </p>
            <h1 className="font-display font-extrabold text-[clamp(2.1rem,4.5vw,3.65rem)] leading-[1.08] tracking-tight text-white mb-5">
              {settings.heroHeadline}
            </h1>
            <p className="text-lg sm:text-xl text-white/90 leading-relaxed mb-4 max-w-xl">
              {settings.heroSubheadline}
            </p>
            <p className="text-base font-semibold text-[#FFD5C2] mb-8">
              Need Gas at Home? Just One Call!
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={phoneHref}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-[#FD5301] hover:bg-[#E04800] text-white text-base font-bold rounded-lg transition-colors whitespace-nowrap tabular-nums"
              >
                <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Call Now – {settings.phone}</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-white hover:bg-[#F4F6FA] text-[#0026AE] text-base font-bold rounded-lg transition-colors whitespace-nowrap"
              >
                <CalendarCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Request Delivery</span>
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 border border-white/40 hover:bg-white/15 text-white text-base font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Quiet Key Info Strip below Hero */}
      <section className="bg-[#0026AE] text-white border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Location</p>
              <p className="text-white/80">Bus Stand, Nala, Jamtara – {settings.pinCode}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Business Hours</p>
              <p className="text-white/80">Monday – Sunday · 8:00 AM to 6:00 PM</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CalendarCheck className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Service Coverage</p>
              <p className="text-white/80">Within ~{settings.coverageRadiusKm} KM (confirm availability)</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Direct Service Line</p>
              <a href={phoneHref} className="text-white/90 hover:text-white font-semibold tabular-nums">
                +91 {settings.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 20 KM VILLAGE COVERAGE & SEARCH DIRECTORY */}
      <VillageDirectorySection
        villages={villages}
        settings={settings}
        compactHomeMode
        onSelectVillageBooking={onBookWithVillage}
        onOpenVillagePage={(slug) => onNavigate(`/villages/${slug}`)}
        onOpenFullDirectory={() => onNavigate('/villages')}
      />

      {/* 3. HOME DELIVERY SERVICE & 3-STEP PROCESS */}
      <section className="py-20 bg-[#FDFDFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch mb-14">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#FD5301] mb-2">
                Home Delivery Coordination
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-4">
                We Provide LPG Gas Home Delivery Service
              </h2>
              <p className="text-base text-[#202124]/75 leading-relaxed mb-8">
                Convenient domestic LPG gas delivery request coordination for Nala and nearby
                villages, subject to actual service availability and authorized distribution
                arrangements.
              </p>

              <ol className="space-y-5 mb-8">
                {[
                  {
                    step: '01',
                    title: 'Call Our Agency or Request Online',
                    desc: 'Reach us directly on 9905381978, send a WhatsApp message, or submit the online form.',
                  },
                  {
                    step: '02',
                    title: 'Confirm Availability & Delivery Details',
                    desc: 'Our team verifies village coverage, address landmark, and preferred time slot.',
                  },
                  {
                    step: '03',
                    title: 'Receive Service at Your Doorstep',
                    desc: 'Convenient household cylinder delivery coordinated directly to your home entrance.',
                  },
                ].map((item) => (
                  <li key={item.step} className="flex items-start gap-4">
                    <span className="font-display font-extrabold text-lg text-[#0026AE] tabular-nums shrink-0 mt-0.5">
                      {item.step}.
                    </span>
                    <div>
                      <h3 className="font-display font-bold text-base text-[#202124]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#202124]/70 leading-relaxed">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap gap-3">
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors tabular-nums"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Call {settings.phone}</span>
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  <span>Book Delivery Request</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
              <div className="overflow-hidden rounded-xl min-h-[280px]">
                <SafeImage
                  src={MEDIA_ASSETS.doorstepService}
                  alt="Illustrative doorstep LPG cylinder delivery placement"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="overflow-hidden rounded-xl min-h-[280px]">
                <SafeImage
                  src={MEDIA_ASSETS.lpgCylinder}
                  alt="Illustrative domestic LPG cylinder placed safely in a ventilated home utility area"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-[#202124]/55">
            Note: Photography shown is illustrative of domestic LPG service and does not depict specific agency staff or customers.
          </p>
        </div>
      </section>

      {/* 4. HOUSEWIVES & HOUSEHOLD CONVENIENCE (Split Editorial) */}
      <section className="py-20 bg-[#F4F6FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 overflow-hidden rounded-xl min-h-[340px]">
              <SafeImage
                src={MEDIA_ASSETS.kitchenHousewife}
                alt="Illustrative lifestyle image of an Indian homemaker cooking on a domestic LPG stove"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center lg:pl-4">
              <p className="text-sm font-semibold text-[#0026AE] mb-2">
                Convenient Service for Households
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-4">
                Your Kitchen Needs Gas. We Make Delivery Convenient.
              </h2>
              <p className="text-base text-[#202124]/75 leading-relaxed mb-4">
                Don&rsquo;t let an empty gas cylinder interrupt your daily cooking. Cooking is an
                essential part of everyday home life, and clear communication makes household LPG
                delivery far easier to arrange.
              </p>
              <p className="text-base text-[#202124]/75 leading-relaxed mb-6">
                Whether you are managing a busy family kitchen, caring for children, or assisting
                elderly parents at home, just one call connects you with our Nala agency team.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#0026AE] mb-8">
                <span>Home Delivery Service</span>
                <span aria-hidden="true">·</span>
                <span>Just One Call</span>
                <span aria-hidden="true">·</span>
                <span>Simple Coordination</span>
              </div>
              <div>
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors tabular-nums"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Call Now – {settings.phone}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FAMILY & EVERYDAY COOKING */}
      <section className="py-20 bg-[#FDFDFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center order-2 lg:order-1">
              <p className="text-sm font-semibold text-[#FD5301] mb-2">
                For Families Across Nala
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-4">
                Everyday Cooking. Everyday Comfort.
              </h2>
              <p className="text-base text-[#202124]/75 leading-relaxed mb-6">
                Domestic LPG keeps morning tea, school lunches, and family dinners running smoothly.
                Use our website or phone line anytime during business hours (8:00 AM – 6:00 PM) to
                request delivery coordination or check availability for your home.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors"
                >
                  <span>Request Home Delivery</span>
                </button>
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 px-6 py-3 border border-[#0026AE] text-[#0026AE] hover:bg-[#0026AE] hover:text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  <span>Call Our Agency</span>
                </a>
              </div>
            </div>
            <div className="lg:col-span-7 overflow-hidden rounded-xl min-h-[340px] order-1 lg:order-2">
              <SafeImage
                src={MEDIA_ASSETS.familyBreakfast}
                alt="Illustrative image of an Indian family sharing a warm breakfast prepared at home"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. SERVICES VISUAL GRID */}
      <section className="py-20 bg-[#F4F6FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-semibold text-[#0026AE] mb-2">Domestic LPG Support</p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124]">
                Our Core Services
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/delivery')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0026AE] hover:underline self-start sm:self-end"
            >
              <span>Explore delivery details</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((service) => (
              <div
                key={service.title}
                className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#F4F6FA]">
                    <SafeImage
                      src={service.image}
                      alt={service.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-display font-bold text-lg text-[#202124] mb-2 leading-snug">
                      {service.title}
                    </h3>
                    <p className="text-sm text-[#202124]/70 leading-relaxed">{service.desc}</p>
                  </div>
                </div>
                <div className="px-5 pb-5 flex items-center gap-2">
                  <a
                    href={phoneHref}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Call Now</span>
                  </a>
                  <a
                    href={formatWhatsAppLink(
                      settings.whatsapp,
                      `Hello, I have an inquiry regarding ${service.title} in Nala.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 border border-[#202124]/15 hover:bg-[#F4F6FA] text-[#202124] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#0026AE]" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PHOTO GALLERY PREVIEW */}
      <section className="py-20 bg-[#FDFDFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-semibold text-[#FD5301] mb-2">Visual Showcase</p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124]">
                Photo Gallery
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/gallery')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0026AE] hover:underline self-start sm:self-end"
            >
              <span>Open full gallery</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredGallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxImage(item)}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-[#F4F6FA] text-left focus-visible:outline-2 focus-visible:outline-[#0026AE]"
              >
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4">
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs text-white/75">
                    {item.category}
                    {item.isIllustrative ? ' · Illustrative' : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CUSTOMER REVIEWS (Only real approved reviews!) */}
      <section className="py-20 bg-[#F4F6FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-semibold text-[#0026AE] mb-2">Customer Feedback</p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124]">
                Our Customers, Our Priority
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/reviews')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg transition-colors self-start sm:self-end"
            >
              <span>Write a Review</span>
            </button>
          </div>

          {approvedReviews.length === 0 ? (
            <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-10 text-center">
              <Star className="w-8 h-8 text-[#FD5301] mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-display font-bold text-xl text-[#202124] mb-2">
                Share Your Experience With Us
              </h3>
              <p className="text-sm text-[#202124]/70 max-w-md mx-auto mb-6">
                We only display verified, genuine customer feedback approved by our agency. Be the
                first household in Nala to leave a review.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/reviews')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors"
              >
                <span>Submit Your Review</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {approvedReviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-0.5 mb-3" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating ? 'text-[#FD5301] fill-[#FD5301]' : 'text-[#202124]/20'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#202124]/85 leading-relaxed mb-4">
                      &ldquo;{review.message}&rdquo;
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-[#202124]">
                    {review.customerName}
                    {review.villageName && (
                      <span className="font-normal text-[#202124]/60"> · {review.villageName}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. SOCIAL MEDIA & LOCAL CONNECTION */}
      {(settings.facebookEnabled || settings.instagramEnabled) && (
        <section className="py-16 bg-[#0026AE] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="font-display font-extrabold text-3xl tracking-tight text-white mb-3">
                Follow Us on Social Media
              </h2>
              <p className="text-base text-white/85 leading-relaxed">
                Stay connected with {settings.businessName} for local service updates, household LPG
                information, and community announcements.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {settings.facebookEnabled && isSafeHttpUrl(settings.facebookUrl) && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-white hover:bg-[#F4F6FA] text-[#0026AE] text-sm font-bold rounded-lg transition-colors whitespace-nowrap"
                >
                  <Facebook className="w-5 h-5" aria-hidden="true" />
                  <span>Follow on Facebook</span>
                </a>
              )}
              {settings.instagramEnabled && isSafeHttpUrl(settings.instagramUrl) && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-5 h-5" aria-hidden="true" />
                  <span>Follow on Instagram</span>
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 10. ABOUT & CONTACT MAP */}
      <section className="py-20 bg-[#FDFDFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#0026AE] mb-2">Visit or Contact Us</p>
            <h2 className="font-display font-extrabold text-3xl tracking-tight text-[#202124] mb-4">
              Your Local Domestic LPG Gas Service in Nala
            </h2>
            <p className="text-sm text-[#202124]/75 leading-relaxed mb-6">
              Managed by <strong>{settings.ownerName}</strong>. Our focus is simple: convenient
              communication and reliable home delivery request coordination for households in Nala
              and nearby villages.
            </p>
            <div className="space-y-3 text-sm text-[#202124]/85 mb-8">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {settings.addressLine1}, {settings.addressLine2}, PIN {settings.pinCode}, India
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#FD5301] shrink-0" aria-hidden="true" />
                <a href={phoneHref} className="font-semibold text-[#0026AE] hover:underline tabular-nums">
                  {settings.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#FD5301] shrink-0" aria-hidden="true" />
                <span>Monday to Sunday · 8:00 AM to 6:00 PM</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={DEFAULT_BUSINESS.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>Get Directions</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#202124]/20 hover:bg-[#F4F6FA] text-[#202124] text-sm font-semibold rounded-lg transition-colors"
              >
                <span>Send Inquiry</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[340px] rounded-xl overflow-hidden border border-[#202124]/10 bg-[#F4F6FA]">
            {isSafeHttpUrl(settings.googleMapsEmbedUrl) ? (
              <iframe
                title="INDANE LPG GAS AGENCY, NALA Location Map"
                src={settings.googleMapsEmbedUrl}
                className="w-full h-full min-h-[340px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8 text-center text-sm text-[#202124]/70">
                Near Bajrangbali Mandir, Bus Stand, Nala, Jamtara, Jharkhand 815355
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Lightbox Modal for Gallery Preview */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
        >
          <div
            className="max-w-4xl w-full bg-[#202124] rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={lightboxImage.imageUrl}
              alt={lightboxImage.title}
              className="w-full max-h-[70vh] object-contain bg-black"
            />
            <div className="p-5 flex items-center justify-between gap-4 text-white">
              <div>
                <h3 className="font-display font-bold text-lg">{lightboxImage.title}</h3>
                <p className="text-sm text-white/75">
                  {lightboxImage.description}
                  {lightboxImage.isIllustrative ? ' (Illustrative imagery)' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
