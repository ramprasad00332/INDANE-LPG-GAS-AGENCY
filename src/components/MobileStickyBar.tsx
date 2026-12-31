import { CalendarCheck, MessageCircle, Phone } from 'lucide-react';
import { formatPhoneLink, formatWhatsAppLink } from '../lib/media.ts';

interface MobileStickyBarProps {
  phone: string;
  whatsapp: string;
  onBook: () => void;
}

export function MobileStickyBar({ phone, whatsapp, onBook }: MobileStickyBarProps) {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FDFDFD] border-t border-[#202124]/10 px-2 py-2 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
      <div className="grid grid-cols-12 gap-2 items-center max-w-md mx-auto">
        <a
          href={formatPhoneLink(phone)}
          className="col-span-5 inline-flex items-center justify-center gap-1.5 h-11 rounded-lg bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-bold whitespace-nowrap transition-colors"
        >
          <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Call Now</span>
        </a>
        <a
          href={formatWhatsAppLink(
            whatsapp,
            'Hello, I need domestic LPG gas home delivery service in Nala. Please confirm availability.',
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="col-span-4 inline-flex items-center justify-center gap-1.5 h-11 rounded-lg bg-[#202124] hover:bg-black text-white text-sm font-semibold whitespace-nowrap transition-colors"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={onBook}
          className="col-span-3 inline-flex items-center justify-center gap-1 h-11 rounded-lg bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-semibold whitespace-nowrap transition-colors"
        >
          <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Book</span>
        </button>
      </div>
    </div>
  );
}
