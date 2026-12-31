import { useCallback, useEffect, useState } from 'react';
import type {
  CustomerReviewItem,
  GalleryImageItem,
  Village,
  WebsiteSettings,
} from './lib/types.ts';
import { DEFAULT_BUSINESS } from './lib/media.ts';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { MobileStickyBar } from './components/MobileStickyBar.tsx';
import { HomePage } from './components/HomePage.tsx';
import { VillageDirectorySection } from './components/VillageDirectorySection.tsx';
import { BookingPage } from './components/BookingPage.tsx';
import { ReviewsPage } from './components/ReviewsPage.tsx';
import { GalleryPage } from './components/GalleryPage.tsx';
import { ContactPage } from './components/ContactPage.tsx';
import { AboutPage, DeliveryPage, LegalPage, VillageDetailPage } from './components/StaticPages.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';

const FALLBACK_SETTINGS: WebsiteSettings = {
  id: 1,
  businessName: DEFAULT_BUSINESS.businessName,
  ownerName: DEFAULT_BUSINESS.ownerName,
  addressLine1: DEFAULT_BUSINESS.addressLine1,
  addressLine2: DEFAULT_BUSINESS.addressLine2,
  pinCode: DEFAULT_BUSINESS.pinCode,
  phone: DEFAULT_BUSINESS.phone,
  whatsapp: DEFAULT_BUSINESS.whatsapp,
  email: DEFAULT_BUSINESS.email,
  coverageRadiusKm: DEFAULT_BUSINESS.coverageRadiusKm,
  facebookUrl: DEFAULT_BUSINESS.facebookUrl,
  instagramUrl: DEFAULT_BUSINESS.instagramUrl,
  facebookEnabled: true,
  instagramEnabled: true,
  googleMapsEmbedUrl:
    'https://maps.google.com/maps?q=Nala%20Bus%20Stand%20Jamtara%20Jharkhand%20815355&t=&z=14&ie=UTF8&iwloc=&output=embed',
  googleBusinessUrl: '',
  slotDurationMinutes: 120,
  maxRequestsPerSlot: 8,
  heroHeadline: 'Indane LPG Gas Home Delivery Service in Nala',
  heroSubheadline:
    'Convenient domestic LPG gas supply and home delivery service requests for families across Nala and nearby villages.',
  disclaimerText:
    'Service requests submitted on this website are for local delivery coordination and customer inquiries only, subject to actual service availability and authorized distribution arrangements.',
};

export default function App() {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [bookingVillage, setBookingVillage] = useState<string>('');
  const [settings, setSettings] = useState<WebsiteSettings>(FALLBACK_SETTINGS);
  const [villages, setVillages] = useState<Village[]>([]);
  const [reviews, setReviews] = useState<CustomerReviewItem[]>([]);
  const [gallery, setGallery] = useState<GalleryImageItem[]>([]);
  const [loadError, setLoadError] = useState('');

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) {
        setLoadError('Some live service details could not be loaded. Call 9905381978 anytime.');
        return;
      }
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.villages)) setVillages(data.villages);
      if (Array.isArray(data.reviews)) setReviews(data.reviews);
      if (Array.isArray(data.gallery)) setGallery(data.gallery);
      setLoadError('');
    } catch {
      setLoadError('Connection issue while loading live availability. Call 9905381978 directly.');
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Dynamic page titles for local SEO
  useEffect(() => {
    const base = 'INDANE LPG Gas Agency, Nala';
    if (path === '/') document.title = `${base} – Home Delivery Service`;
    else if (path === '/villages') document.title = `20 KM Village Delivery Directory – ${base}`;
    else if (path.startsWith('/villages/')) {
      const slug = path.replace('/villages/', '').replace(/\/$/, '');
      const v = villages.find((item) => item.slug === slug);
      document.title = v
        ? `LPG Gas Home Delivery in ${v.name} – ${base}`
        : `Village Coverage – ${base}`;
    } else if (path === '/book') document.title = `Request Home Delivery – ${base}`;
    else if (path === '/delivery') document.title = `Home Delivery Service – ${base}`;
    else if (path === '/gallery') document.title = `Photo Gallery – ${base}`;
    else if (path === '/reviews') document.title = `Customer Reviews – ${base}`;
    else if (path === '/about') document.title = `About Us – ${base}`;
    else if (path === '/contact') document.title = `Contact & Location – ${base}`;
    else if (path === '/admin') document.title = `Admin Portal – ${base}`;
    else document.title = base;
  }, [path, villages]);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBookWithVillage = useCallback(
    (villageName: string) => {
      setBookingVillage(villageName);
      navigate('/book');
    },
    [navigate],
  );

  // Admin route renders standalone dashboard layout
  if (path === '/admin') {
    return (
      <AdminDashboard
        onDataChanged={fetchBootstrap}
        onExit={() => navigate('/')}
      />
    );
  }

  let mainContent;
  if (path === '/villages') {
    mainContent = (
      <VillageDirectorySection
        villages={villages}
        settings={settings}
        onSelectVillageBooking={handleBookWithVillage}
        onOpenVillagePage={(slug) => navigate(`/villages/${slug}`)}
      />
    );
  } else if (path.startsWith('/villages/')) {
    const slug = path.replace('/villages/', '').replace(/\/$/, '');
    const matched = villages.find((v) => v.slug === slug);
    mainContent = (
      <VillageDetailPage
        village={matched}
        settings={settings}
        onNavigate={navigate}
        onBookWithVillage={handleBookWithVillage}
      />
    );
  } else if (path === '/book') {
    mainContent = (
      <BookingPage
        settings={settings}
        villages={villages}
        initialVillage={bookingVillage}
        onNavigate={navigate}
      />
    );
  } else if (path === '/delivery') {
    mainContent = <DeliveryPage settings={settings} onNavigate={navigate} />;
  } else if (path === '/gallery') {
    mainContent = <GalleryPage gallery={gallery} />;
  } else if (path === '/reviews') {
    mainContent = <ReviewsPage reviews={reviews} settings={settings} />;
  } else if (path === '/about') {
    mainContent = <AboutPage settings={settings} onNavigate={navigate} />;
  } else if (path === '/contact') {
    mainContent = <ContactPage settings={settings} onNavigate={navigate} />;
  } else if (path === '/privacy-policy') {
    mainContent = <LegalPage type="privacy" settings={settings} />;
  } else if (path === '/terms') {
    mainContent = <LegalPage type="terms" settings={settings} />;
  } else if (path === '/cancellation-policy') {
    mainContent = <LegalPage type="cancellation" settings={settings} />;
  } else {
    mainContent = (
      <HomePage
        settings={settings}
        villages={villages}
        reviews={reviews}
        gallery={gallery}
        onNavigate={navigate}
        onBookWithVillage={handleBookWithVillage}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFDFD] text-[#202124]">
      <Header currentPath={path} phone={settings.phone} onNavigate={navigate} />
      {loadError && (
        <div className="bg-[#FFF4EE] border-b border-[#FD5301]/25 text-[#9A2E00] text-xs font-medium px-4 py-2 text-center">
          {loadError}
        </div>
      )}
      <main className="flex-1">{mainContent}</main>
      <Footer settings={settings} onNavigate={navigate} />
      <MobileStickyBar
        phone={settings.phone}
        whatsapp={settings.whatsapp}
        onBook={() => navigate('/book')}
      />
    </div>
  );
}
