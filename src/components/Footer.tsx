import React from 'react';
import { Facebook, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { WebsiteSettings } from '../lib/types.ts';
import { formatPhoneLink, formatWhatsAppLink, isSafeHttpUrl } from '../lib/media.ts';

interface FooterProps {
  settings: WebsiteSettings;
  onNavigate: (path: string) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const nav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="bg-[#0026AE] text-[#FDFDFD] pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Business Identity */}
          <div className="lg:col-span-1">
            <h2 className="font-display font-extrabold text-xl tracking-tight text-white mb-3">
              {settings.businessName}
            </h2>
            <p className="text-sm text-white/80 leading-relaxed mb-4">
              Domestic LPG gas supply and home delivery service requests for families in Nala and
              nearby areas within {settings.coverageRadiusKm} KM.
            </p>
            <p className="text-sm text-white/90 font-medium">
              Management: {settings.ownerName}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-display font-bold text-sm text-white mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              {[
                { label: 'Home', path: '/' },
                { label: 'Home Delivery Service', path: '/delivery' },
                { label: 'Village Coverage Directory', path: '/villages' },
                { label: 'Request Home Delivery', path: '/book' },
                { label: 'Photo Gallery', path: '/gallery' },
                { label: 'Customer Reviews', path: '/reviews' },
                { label: 'About Our Agency', path: '/about' },
                { label: 'Contact & Location', path: '/contact' },
              ].map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => nav(e, link.path)}
                    className="hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-display font-bold text-sm text-white mb-4">Contact Agency</h3>
            <div className="space-y-3 text-sm text-white/85">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FD5301] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {settings.addressLine1}, {settings.addressLine2} – {settings.pinCode}
                </span>
              </div>
              <a
                href={formatPhoneLink(settings.phone)}
                className="flex items-center gap-2.5 hover:text-white tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#FD5301] shrink-0" aria-hidden="true" />
                <span>{settings.phone}</span>
              </a>
              <a
                href={formatWhatsAppLink(
                  settings.whatsapp,
                  'Hello, I need domestic LPG gas home delivery service in Nala.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 hover:text-white"
              >
                <MessageCircle className="w-4 h-4 text-[#FD5301] shrink-0" aria-hidden="true" />
                <span>WhatsApp Support</span>
              </a>
              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-2.5 hover:text-white break-all"
              >
                <Mail className="w-4 h-4 text-[#FD5301] shrink-0" aria-hidden="true" />
                <span>{settings.email}</span>
              </a>
            </div>
            <p className="text-xs text-white/70 mt-4">
              Hours: Monday to Sunday · 8:00 AM to 6:00 PM
            </p>
          </div>

          {/* Action & Social */}
          <div>
            <h3 className="font-display font-bold text-sm text-white mb-4">Need Gas at Home?</h3>
            <a
              href={formatPhoneLink(settings.phone)}
              className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 bg-[#FD5301] hover:bg-[#E04800] text-white font-semibold rounded-lg transition-colors text-sm tabular-nums mb-4"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Call Now – {settings.phone}</span>
            </a>

            {(settings.facebookEnabled || settings.instagramEnabled) && (
              <div className="flex items-center gap-3 mt-4">
                {settings.facebookEnabled && isSafeHttpUrl(settings.facebookUrl) && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                    aria-label="Follow on Facebook"
                  >
                    <Facebook className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Facebook</span>
                  </a>
                )}
                {settings.instagramEnabled && isSafeHttpUrl(settings.instagramUrl) && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                    aria-label="Follow on Instagram"
                  >
                    <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Instagram</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Disclaimer & Policies */}
        <div className="mt-12 pt-8 border-t border-white/15 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs text-white/75">
          <p className="max-w-3xl leading-relaxed">{settings.disclaimerText}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 shrink-0">
            <a href="/privacy-policy" onClick={(e) => nav(e, '/privacy-policy')} className="hover:text-white">
              Privacy Policy
            </a>
            <span aria-hidden="true">·</span>
            <a href="/terms" onClick={(e) => nav(e, '/terms')} className="hover:text-white">
              Terms
            </a>
            <span aria-hidden="true">·</span>
            <a href="/cancellation-policy" onClick={(e) => nav(e, '/cancellation-policy')} className="hover:text-white">
              Cancellation Policy
            </a>
            <span aria-hidden="true">·</span>
            <a href="/admin" onClick={(e) => nav(e, '/admin')} className="hover:text-white">
              Admin
            </a>
          </div>
        </div>

        <div className="mt-4 text-xs text-white/60">
          © {new Date().getFullYear()} {settings.businessName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
