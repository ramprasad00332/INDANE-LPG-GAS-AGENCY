export const MEDIA_ASSETS = {
  heroDelivery: '/src/assets/images/hero_lpg_delivery_1798734483082.jpg',
  kitchenHousewife: '/src/assets/images/kitchen_housewife_1798734485919.jpg',
  familyBreakfast: '/src/assets/images/family_breakfast_1798734486261.jpg',
  doorstepService: '/src/assets/images/doorstep_service_1798734484005.jpg',
  lpgCylinder: '/src/assets/images/lpg_cylinder_home_1798734485497.jpg',
  ruralTownHomes: '/src/assets/images/rural_town_homes_1798734485027.jpg',
} as const;

export const DEFAULT_BUSINESS = {
  businessName: 'INDANE LPG GAS AGENCY, NALA',
  ownerName: 'Mr. Ram Prasad Mirdha',
  addressLine1: 'Near Bajrangbali Mandir, Bus Stand, Nala',
  addressLine2: 'Jamtara, Jharkhand',
  pinCode: '815355',
  phone: '9905381978',
  whatsapp: '9905381978',
  email: 'ramprasad00332@gmail.com',
  coverageRadiusKm: 20,
  facebookUrl:
    'https://www.facebook.com/people/Indane-LPG-Gas-Agency-Nala/61596964359022/?ref=PROFILE_EDIT_xav_ig_profile_page_web#',
  instagramUrl: 'https://www.instagram.com/indane_gas_nala/',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Nala+Bus+Stand+Jamtara+Jharkhand+815355',
} as const;

export const REQUEST_TYPES = [
  'LPG Home Delivery Inquiry',
  'Existing Customer Service Request',
  'New Customer Inquiry',
  'Delivery Availability Inquiry',
  'General LPG Service Inquiry',
] as const;

export const GALLERY_CATEGORIES = [
  'All',
  'Home Delivery Service',
  'LPG Gas Cylinder',
  'Household Cooking',
  'Family Lifestyle',
  'Delivery Staff',
  'Service Coverage',
] as const;

export function formatPhoneLink(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:+${digits}`;
}

export function formatWhatsAppLink(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  if (!message) return `https://wa.me/${full}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function getVillageWhatsAppLink(phone: string, villageName: string): string {
  const msg = `Hello, I need domestic LPG gas home delivery service in ${villageName}. Please confirm service availability.`;
  return formatWhatsAppLink(phone, msg);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/') || url.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
