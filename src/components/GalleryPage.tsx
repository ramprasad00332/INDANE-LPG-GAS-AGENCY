import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryImageItem } from '../lib/types.ts';
import { SafeImage } from './SafeImage.tsx';

interface GalleryPageProps {
  gallery: GalleryImageItem[];
}

export function GalleryPage({ gallery }: GalleryPageProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const item of gallery) set.add(item.category);
    return Array.from(set);
  }, [gallery]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return gallery;
    return gallery.filter((g) => g.category === selectedCategory);
  }, [gallery, selectedCategory]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % filtered.length));
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, filtered.length]);

  return (
    <section className="py-12 sm:py-16 bg-[#FDFDFD]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <p className="text-sm font-semibold text-[#0026AE] mb-2">Visual Gallery</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#202124] mb-3">
            Photo Gallery
          </h1>
          <p className="text-base text-[#202124]/75">
            Household LPG cooking, doorstep delivery experience, and service area highlights.
            Generated showcase visuals are marked as illustrative imagery.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F4F6FA] rounded-xl mb-8 w-fit max-w-full">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setLightboxIdx(null);
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#0026AE] text-white'
                  : 'text-[#202124]/75 hover:text-[#202124]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group bg-[#F4F6FA] border border-[#202124]/10 rounded-xl overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-[#0026AE]"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <h2 className="font-display font-bold text-base text-[#202124] mb-1">
                  {item.title}
                </h2>
                <p className="text-xs text-[#202124]/60">
                  {item.category}
                  {item.isIllustrative ? ' · Illustrative' : ''}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxIdx !== null && filtered[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length);
                }}
                aria-label="Previous image"
                className="absolute left-4 p-3 bg-white/10 hover:bg-white/20 text-white rounded-lg"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % filtered.length);
                }}
                aria-label="Next image"
                className="absolute right-4 p-3 bg-white/10 hover:bg-white/20 text-white rounded-lg"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl w-full bg-[#202124] rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={filtered[lightboxIdx].imageUrl}
              alt={filtered[lightboxIdx].title}
              className="w-full max-h-[72vh] object-contain bg-black"
            />
            <div className="p-5 text-white">
              <h3 className="font-display font-bold text-lg">{filtered[lightboxIdx].title}</h3>
              <p className="text-sm text-white/75 mt-1">
                {filtered[lightboxIdx].description}
                {filtered[lightboxIdx].isIllustrative ? ' (Illustrative visual)' : ''}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
