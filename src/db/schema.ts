import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull().default('Agency Admin'),
  role: text('role').notNull().default('staff'), // 'super_admin' | 'admin' | 'staff'
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique().default('default'),
  businessName: text('business_name').notNull().default('INDANE LPG GAS AGENCY, NALA'),
  ownerName: text('owner_name').notNull().default('Mr. Ram Prasad Mirdha'),
  addressLine1: text('address_line1').notNull().default('Near Bajrangbali Mandir, Bus Stand, Nala'),
  addressLine2: text('address_line2').notNull().default('Jamtara, Jharkhand'),
  pinCode: text('pin_code').notNull().default('815355'),
  phone: text('phone').notNull().default('9905381978'),
  whatsapp: text('whatsapp').notNull().default('9905381978'),
  email: text('email').notNull().default('ramprasad00332@gmail.com'),
  coverageRadiusKm: integer('coverage_radius_km').notNull().default(20),
  facebookUrl: text('facebook_url')
    .notNull()
    .default(
      'https://www.facebook.com/people/Indane-LPG-Gas-Agency-Nala/61596964359022/?ref=PROFILE_EDIT_xav_ig_profile_page_web#',
    ),
  instagramUrl: text('instagram_url')
    .notNull()
    .default('https://www.instagram.com/indane_gas_nala/'),
  facebookEnabled: boolean('facebook_enabled').notNull().default(true),
  instagramEnabled: boolean('instagram_enabled').notNull().default(true),
  googleMapsEmbedUrl: text('google_maps_embed_url')
    .notNull()
    .default(
      'https://maps.google.com/maps?q=Nala%20Bus%20Stand%20Jamtara%20Jharkhand%20815355&t=&z=14&ie=UTF8&iwloc=&output=embed',
    ),
  googleBusinessUrl: text('google_business_url').notNull().default(''),
  slotDurationMinutes: integer('slot_duration_minutes').notNull().default(120),
  maxRequestsPerSlot: integer('max_requests_per_slot').notNull().default(8),
  heroHeadline: text('hero_headline')
    .notNull()
    .default('Indane LPG Gas Home Delivery Service in Nala'),
  heroSubheadline: text('hero_subheadline')
    .notNull()
    .default(
      'Convenient domestic LPG gas supply and home delivery service requests for families across Nala and nearby villages.',
    ),
  disclaimerText: text('disclaimer_text')
    .notNull()
    .default(
      'Service requests submitted on this website are for local delivery coordination and customer inquiries only, subject to actual service availability and authorized distribution arrangements.',
    ),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessHours = pgTable('business_hours', {
  id: serial('id').primaryKey(),
  dayOfWeek: integer('day_of_week').notNull().unique(), // 0 = Sunday .. 6 = Saturday
  dayName: text('day_name').notNull(),
  isOpen: boolean('is_open').notNull().default(true),
  openTime: text('open_time').notNull().default('08:00'),
  closeTime: text('close_time').notNull().default('18:00'),
  specialNote: text('special_note').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const blockedDates = pgTable('blocked_dates', {
  id: serial('id').primaryKey(),
  blockedDate: text('blocked_date').notNull().unique(), // YYYY-MM-DD (Asia/Kolkata)
  reason: text('reason').notNull().default('Scheduled closure'),
  isHoliday: boolean('is_holiday').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const blockedTimeSlots = pgTable(
  'blocked_time_slots',
  {
    id: serial('id').primaryKey(),
    blockedDate: text('blocked_date').notNull(), // YYYY-MM-DD
    slotTime: text('slot_time').notNull(), // HH:MM
    reason: text('reason').notNull().default('Slot unavailable'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('blocked_date_slot_unique').on(table.blockedDate, table.slotTime)],
);

export const villages = pgTable(
  'villages',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull().unique(),
    slug: text('slug').notNull().unique(),
    aliases: text('aliases').notNull().default(''), // comma-separated search variants
    status: text('status').notNull().default('pending_confirmation'), // 'serviceable' | 'pending_confirmation' | 'disabled'
    isFeatured: boolean('is_featured').notNull().default(false),
    distanceKm: integer('distance_km'),
    coverageNotes: text('coverage_notes')
      .notNull()
      .default('Contact our agency to confirm domestic LPG home delivery availability.'),
    ctaEnabled: boolean('cta_enabled').notNull().default(true),
    displayOrder: integer('display_order').notNull().default(100),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('villages_slug_idx').on(table.slug), index('villages_featured_idx').on(table.isFeatured)],
);

export const villageSearchLogs = pgTable('village_search_logs', {
  id: serial('id').primaryKey(),
  query: text('query').notNull(),
  matchedCount: integer('matched_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customers = pgTable(
  'customers',
  {
    id: serial('id').primaryKey(),
    fullName: text('full_name').notNull(),
    mobile: text('mobile').notNull().unique(),
    alternateMobile: text('alternate_mobile').notNull().default(''),
    email: text('email').notNull().default(''),
    address: text('address').notNull(),
    villageName: text('village_name').notNull(),
    landmark: text('landmark').notNull().default(''),
    pinCode: text('pin_code').notNull().default('815355'),
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('customers_mobile_idx').on(table.mobile)],
);

export const serviceRequests = pgTable(
  'service_requests',
  {
    id: serial('id').primaryKey(),
    referenceId: text('reference_id').notNull().unique(),
    customerId: integer('customer_id')
      .references(() => customers.id, { onDelete: 'restrict' })
      .notNull(),
    fullName: text('full_name').notNull(),
    mobile: text('mobile').notNull(),
    alternateMobile: text('alternate_mobile').notNull().default(''),
    email: text('email').notNull().default(''),
    address: text('address').notNull(),
    villageId: integer('village_id').references(() => villages.id, { onDelete: 'set null' }),
    villageName: text('village_name').notNull(),
    landmark: text('landmark').notNull().default(''),
    pinCode: text('pin_code').notNull().default('815355'),
    preferredDate: text('preferred_date').notNull(), // YYYY-MM-DD
    preferredSlot: text('preferred_slot').notNull(), // HH:MM
    requestType: text('request_type').notNull(),
    message: text('message').notNull().default(''),
    consentGiven: boolean('consent_given').notNull().default(true),
    status: text('status').notNull().default('pending'), // 'pending' | 'confirmed' | 'rescheduled' | 'completed' | 'cancelled'
    internalNotes: text('internal_notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('requests_date_slot_idx').on(table.preferredDate, table.preferredSlot),
    index('requests_status_idx').on(table.status),
  ],
);

export const bookingHistory = pgTable('booking_history', {
  id: serial('id').primaryKey(),
  serviceRequestId: integer('service_request_id')
    .references(() => serviceRequests.id, { onDelete: 'cascade' })
    .notNull(),
  previousStatus: text('previous_status'),
  newStatus: text('new_status').notNull(),
  note: text('note').notNull().default(''),
  changedBy: text('changed_by').notNull().default('customer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customerReviews = pgTable(
  'customer_reviews',
  {
    id: serial('id').primaryKey(),
    customerName: text('customer_name').notNull(),
    villageName: text('village_name').notNull().default(''),
    rating: integer('rating').notNull(),
    message: text('message').notNull(),
    photoUrl: text('photo_url').notNull().default(''),
    status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected' | 'hidden'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('reviews_status_idx').on(table.status)],
);

export const galleryImages = pgTable('gallery_images', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull().default(''),
  imageUrl: text('image_url').notNull(),
  isFeatured: boolean('is_featured').notNull().default(false),
  isIllustrative: boolean('is_illustrative').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(100),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull().default(''),
  subject: text('subject').notNull().default('General Inquiry'),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'read' | 'resolved'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
