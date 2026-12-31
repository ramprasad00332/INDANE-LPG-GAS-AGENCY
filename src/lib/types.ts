export interface WebsiteSettings {
  id: number;
  businessName: string;
  ownerName: string;
  addressLine1: string;
  addressLine2: string;
  pinCode: string;
  phone: string;
  whatsapp: string;
  email: string;
  coverageRadiusKm: number;
  facebookUrl: string;
  instagramUrl: string;
  facebookEnabled: boolean;
  instagramEnabled: boolean;
  googleMapsEmbedUrl: string;
  googleBusinessUrl: string;
  slotDurationMinutes: number;
  maxRequestsPerSlot: number;
  heroHeadline: string;
  heroSubheadline: string;
  disclaimerText: string;
}

export interface BusinessHour {
  id: number;
  dayOfWeek: number;
  dayName: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  specialNote: string;
}

export interface BlockedDate {
  id: number;
  blockedDate: string;
  reason: string;
  isHoliday: boolean;
}

export interface BlockedTimeSlot {
  id: number;
  blockedDate: string;
  slotTime: string;
  reason: string;
}

export type VillageStatus = 'serviceable' | 'pending_confirmation' | 'disabled';

export interface Village {
  id: number;
  name: string;
  slug: string;
  aliases: string;
  status: VillageStatus;
  isFeatured: boolean;
  distanceKm: number | null;
  coverageNotes: string;
  ctaEnabled: boolean;
  displayOrder: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'rescheduled' | 'completed' | 'cancelled';

export interface ServiceRequestItem {
  id: number;
  referenceId: string;
  customerId: number;
  fullName: string;
  mobile: string;
  alternateMobile: string;
  email: string;
  address: string;
  villageId: number | null;
  villageName: string;
  landmark: string;
  pinCode: string;
  preferredDate: string;
  preferredSlot: string;
  requestType: string;
  message: string;
  consentGiven: boolean;
  status: BookingStatus;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookingHistoryItem {
  id: number;
  serviceRequestId: number;
  previousStatus: string | null;
  newStatus: string;
  note: string;
  changedBy: string;
  createdAt: string;
}

export interface CustomerItem {
  id: number;
  fullName: string;
  mobile: string;
  alternateMobile: string;
  email: string;
  address: string;
  villageName: string;
  landmark: string;
  pinCode: string;
  notes: string;
  createdAt: string;
  requestCount?: number;
}

export interface CustomerReviewItem {
  id: number;
  customerName: string;
  villageName: string;
  rating: number;
  message: string;
  photoUrl: string;
  status: 'pending' | 'approved' | 'rejected' | 'hidden';
  createdAt: string;
}

export interface GalleryImageItem {
  id: number;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
  isIllustrative: boolean;
  displayOrder: number;
}

export interface ContactInquiryItem {
  id: number;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  createdAt: string;
}

export interface AdminUserItem {
  id: number;
  uid: string | null;
  email: string;
  name: string;
  role: 'super_admin' | 'admin' | 'staff';
  isActive: boolean;
  createdAt: string;
}

export interface SlotAvailability {
  time: string;
  label: string;
  bookedCount: number;
  capacity: number;
  available: boolean;
  reason?: string;
}
