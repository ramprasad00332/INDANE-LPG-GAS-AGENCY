import { useMemo, useState } from 'react';
import { CalendarCheck, MapPin, MessageCircle, Phone, Search, X } from 'lucide-react';
import type { Village, WebsiteSettings } from '../lib/types.ts';
import { formatPhoneLink, getVillageWhatsAppLink } from '../lib/media.ts';

interface VillageDirectorySectionProps {
  villages: Village[];
  settings: WebsiteSettings;
  compactHomeMode?: boolean;
  onSelectVillageBooking: (villageName: string) => void;
  onOpenVillagePage: (slug: string) => void;
  onOpenFullDirectory?: () => void;
}

export function VillageDirectorySection({
  villages,
  settings,
  compactHomeMode = false,
  onSelectVillageBooking,
  onOpenVillagePage,
  onOpenFullDirectory,
}: VillageDirectorySectionProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'serviceable' | 'pending_confirmation'>('all');

  const featuredVillages = useMemo(
    () => villages.filter((v) => v.isFeatured),
    [villages],
  );

  const filteredVillages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return villages.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.slug.toLowerCase().includes(q) ||
        v.aliases.toLowerCase().includes(q)
      );
    });
  }, [villages, query, statusFilter]);

  // Log searches when user pauses typing on backend (privacy-compliant)
  const triggerSearchLog = (val: string) => {
    setQuery(val);
    const trimmed = val.trim();
    if (trimmed.length >= 3 && /^[a-zA-Z\s-]+$/.test(trimmed)) {
      fetch(`/api/villages/search?q=${encodeURIComponent(trimmed)}`).catch(() => {});
    }
  };

  const displayList = compactHomeMode && !query.trim() && statusFilter === 'all'
    ? filteredVillages.slice(0, 12)
    : filteredVillages;

  return (
    <section
      id="village-coverage"
      className={compactHomeMode ? 'py-20 bg-[#F4F6FA]' : 'py-14 bg-[#FDFDFD]'}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="max-w-3xl mb-10">
          <p className="text-sm font-semibold text-[#0026AE] mb-2">
            {settings.coverageRadiusKm} KM Service Coverage · Nala, Jamtara
          </p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-3">
            {compactHomeMode
              ? 'LPG Gas Home Delivery in Nala & Nearby Villages'
              : 'Check LPG Gas Home Delivery in Your Village'}
          </h2>
          <p className="text-base text-[#202124]/75 leading-relaxed">
            Need domestic LPG gas at home? Search your village or locality below and call or
            message our agency to confirm delivery availability.
          </p>
        </div>

        {/* Featured Homepage Villages */}
        {featuredVillages.length > 0 && (
          <div className="mb-12">
            <h3 className="font-display font-bold text-lg text-[#202124] mb-4">
              Featured Service Areas
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {featuredVillages.map((village) => (
                <div
                  key={village.id}
                  className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => onOpenVillagePage(village.slug)}
                        className="font-display font-bold text-lg text-[#0026AE] hover:underline text-left"
                      >
                        {village.name}
                      </button>
                      <MapPin className="w-4 h-4 text-[#FD5301] shrink-0 mt-1" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-[#202124]/60 mb-3">
                      {village.status === 'serviceable'
                        ? 'Home delivery area'
                        : 'Contact to confirm'}
                      {village.distanceKm ? ` · ~${village.distanceKm} km` : ''}
                    </p>
                    <p className="text-sm text-[#202124]/75 leading-snug mb-4">
                      Need LPG gas at home in {village.name}? Call to confirm delivery.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <a
                      href={formatPhoneLink(settings.phone)}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Call Now</span>
                    </a>
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={getVillageWhatsAppLink(settings.whatsapp, village.name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 py-2 px-2 border border-[#202124]/15 hover:bg-[#F4F6FA] text-[#202124] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0 text-[#0026AE]" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onSelectVillageBooking(village.name)}
                        className="inline-flex items-center justify-center gap-1 py-2 px-2 bg-[#0026AE] hover:bg-[#001B80] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                      >
                        <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Request</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Prominent Search Bar + Filter */}
        <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 sm:p-6 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex-1 max-w-2xl">
              <label
                htmlFor="village-search-input"
                className="block font-display font-bold text-base text-[#202124] mb-2"
              >
                Find Home Delivery Service in Your Village
              </label>
              <div className="relative">
                <Search
                  className="w-5 h-5 text-[#202124]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="village-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => triggerSearchLog(e.target.value)}
                  placeholder="Enter your village or locality name..."
                  className="w-full pl-11 pr-10 py-3 bg-[#F4F6FA] border border-[#202124]/15 rounded-lg text-base text-[#202124] placeholder:text-[#202124]/45 focus:outline-none focus:ring-2 focus:ring-[#0026AE] focus:bg-white transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#202124]/50 hover:text-[#202124]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F4F6FA] rounded-lg shrink-0 self-start lg:self-end">
              {[
                { id: 'all', label: `All (${villages.length})` },
                { id: 'serviceable', label: 'Serviceable' },
                { id: 'pending_confirmation', label: 'Confirm' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                  className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    statusFilter === tab.id
                      ? 'bg-[#FDFDFD] text-[#0026AE] shadow-sm'
                      : 'text-[#202124]/70 hover:text-[#202124]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Directory Grid or Empty State */}
        {displayList.length === 0 ? (
          <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-10 text-center">
            <MapPin className="w-8 h-8 text-[#FD5301] mx-auto mb-3" aria-hidden="true" />
            <h3 className="font-display font-bold text-xl text-[#202124] mb-2">
              Your village is not listed?
            </h3>
            <p className="text-sm text-[#202124]/75 mb-6 max-w-md mx-auto">
              Call our agency to check domestic LPG home delivery service availability for &ldquo;{query}&rdquo;.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={formatPhoneLink(settings.phone)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-semibold rounded-lg transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call {settings.phone}</span>
              </a>
              <a
                href={getVillageWhatsAppLink(settings.whatsapp, query || 'my village')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Ask on WhatsApp</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayList.map((village) => (
              <div
                key={village.id}
                className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <button
                      type="button"
                      onClick={() => onOpenVillagePage(village.slug)}
                      className="font-display font-bold text-base text-[#202124] hover:text-[#0026AE] text-left transition-colors"
                    >
                      {village.name}
                    </button>
                    {village.distanceKm !== null && (
                      <span className="text-xs text-[#202124]/55 tabular-nums shrink-0">
                        ~{village.distanceKm} km
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-[#0026AE] mb-2">
                    {village.status === 'serviceable'
                      ? 'Home Delivery · Confirm Schedule'
                      : 'Contact Us to Confirm Availability'}
                  </p>
                  <p className="text-xs text-[#202124]/70 leading-relaxed mb-4">
                    Need LPG gas home delivery in {village.name}?
                  </p>
                </div>

                {village.ctaEnabled && (
                  <div className="flex items-center gap-2 pt-3 border-t border-[#202124]/8">
                    <a
                      href={formatPhoneLink(settings.phone)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2.5 bg-[#FD5301] hover:bg-[#E04800] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Call</span>
                    </a>
                    <a
                      href={getVillageWhatsAppLink(settings.whatsapp, village.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2.5 border border-[#202124]/15 hover:bg-[#F4F6FA] text-[#202124] text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0 text-[#0026AE]" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectVillageBooking(village.name)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2.5 bg-[#0026AE] hover:bg-[#001B80] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
                    >
                      <span>Request</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {compactHomeMode && onOpenFullDirectory && villages.length > 12 && !query.trim() && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={onOpenFullDirectory}
              className="inline-flex items-center gap-2 px-6 py-3 border border-[#0026AE] text-[#0026AE] hover:bg-[#0026AE] hover:text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <span>View All {villages.length} Villages &amp; Localities</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
