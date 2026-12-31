import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminUsers,
  businessHours,
  galleryImages,
  villages,
  websiteSettings,
} from './schema.ts';
import { MEDIA_ASSETS } from '../lib/media.ts';
import { slugifyVillage } from '../lib/time.ts';

let seedPromise: Promise<void> | null = null;
let seededOnce = false;

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const INITIAL_VILLAGES: Array<{
  name: string;
  aliases: string;
  isFeatured: boolean;
  status: 'serviceable' | 'pending_confirmation';
  distanceKm: number | null;
  coverageNotes: string;
  order: number;
}> = [
  {
    name: 'Nala',
    aliases: 'nala bazaar, nala bus stand, bajrangbali mandir nala',
    isFeatured: true,
    status: 'serviceable',
    distanceKm: 1,
    coverageNotes: 'Near Nala Bus Stand and surrounding residential areas. Call to coordinate doorstep delivery.',
    order: 1,
  },
  {
    name: 'Dalabor',
    aliases: 'dalabar, dalabore',
    isFeatured: true,
    status: 'serviceable',
    distanceKm: 5,
    coverageNotes: 'Within the Nala home delivery coverage area. Call or WhatsApp to confirm delivery slot.',
    order: 2,
  },
  {
    name: 'Gopalpur',
    aliases: 'gopal pur, gopalpoor',
    isFeatured: true,
    status: 'serviceable',
    distanceKm: 6,
    coverageNotes: 'Domestic LPG delivery requests accepted. Contact agency to confirm availability.',
    order: 3,
  },
  {
    name: 'Chaknayapara',
    aliases: 'chak naya para, chaknayapara nala',
    isFeatured: true,
    status: 'serviceable',
    distanceKm: 7,
    coverageNotes: 'Nearby service area within 20 KM coverage. Confirm delivery schedule by phone.',
    order: 4,
  },
  {
    name: 'Maldiha',
    aliases: 'mal diha, maldiha nala',
    isFeatured: true,
    status: 'serviceable',
    distanceKm: 8,
    coverageNotes: 'Home delivery coordination available. Contact us to confirm today’s delivery schedule.',
    order: 5,
  },
  { name: 'Maralai', aliases: 'marali', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 10 },
  { name: 'Tesjoria', aliases: 'tesjoriya, tejoria', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 11 },
  { name: 'Jamdahi', aliases: 'jam dahi', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 12 },
  { name: 'Mohanpur', aliases: 'mohan pur', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 13 },
  { name: 'Saluka', aliases: 'salooka', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 14 },
  { name: 'Pakbor', aliases: 'paikbor, pakbar', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 15 },
  { name: 'Kasta', aliases: 'kasta nala', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 16 },
  { name: 'Geria', aliases: 'geriya', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 17 },
  { name: 'Bandardiha', aliases: 'bandar diha', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 18 },
  { name: 'Bararampur', aliases: 'bara rampur, bararampoor', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 19 },
  { name: 'Dhobna', aliases: 'dhobana', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 20 },
  { name: 'Futberia', aliases: 'futberiya, phutberia', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 21 },
  { name: 'Maheshmunda', aliases: 'mahesh munda', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 22 },
  { name: 'Mahulbana', aliases: 'mahul bana', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 23 },
  { name: 'Maralo', aliases: 'maraloo', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 24 },
  { name: 'Morbasa', aliases: 'mor basa', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 25 },
  { name: 'Paikbarh', aliases: 'paikbar, paik barh', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 26 },
  { name: 'Pakuria', aliases: 'pakuriya', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 27 },
  { name: 'Panjunia', aliases: 'panjuniya', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 28 },
  { name: 'Sripur', aliases: 'shripur, sri pur', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 29 },
  { name: 'Afzalpur', aliases: 'afjalpur, afzal pur', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 30 },
  { name: 'Jibanpur', aliases: 'jivanpur, jiban pur', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 31 },
  { name: 'Kasidangal', aliases: 'kashidangal, kasi dangal', isFeatured: false, status: 'pending_confirmation', distanceKm: null, coverageNotes: 'Contact us to confirm domestic LPG home delivery availability.', order: 32 },
];

const INITIAL_GALLERY = [
  {
    title: 'Doorstep Domestic LPG Delivery',
    category: 'Home Delivery Service',
    description: 'Illustrative visual depicting convenient doorstep domestic LPG cylinder delivery to residential homes.',
    imageUrl: MEDIA_ASSETS.heroDelivery,
    isFeatured: true,
    order: 1,
  },
  {
    title: 'Smooth Cooking for Every Home Kitchen',
    category: 'Household Cooking',
    description: 'Illustrative visual showing daily home cooking made comfortable with domestic LPG supply.',
    imageUrl: MEDIA_ASSETS.kitchenHousewife,
    isFeatured: true,
    order: 2,
  },
  {
    title: 'Everyday Family Breakfasts Together',
    category: 'Family Lifestyle',
    description: 'Illustrative visual celebrating warm family moments supported by reliable household LPG service.',
    imageUrl: MEDIA_ASSETS.familyBreakfast,
    isFeatured: true,
    order: 3,
  },
  {
    title: 'Safe Placement & Receipt Confirmation',
    category: 'Delivery Staff',
    description: 'Illustrative visual representing careful cylinder placement and clear home delivery coordination.',
    imageUrl: MEDIA_ASSETS.doorstepService,
    isFeatured: true,
    order: 4,
  },
  {
    title: 'Domestic LPG Cylinder at Home',
    category: 'LPG Gas Cylinder',
    description: 'Illustrative visual of a clean domestic LPG cylinder positioned in a well-ventilated utility corner.',
    imageUrl: MEDIA_ASSETS.lpgCylinder,
    isFeatured: true,
    order: 5,
  },
  {
    title: 'Nala & Nearby Village Service Area',
    category: 'Service Coverage',
    description: 'Illustrative landscape depicting residential neighborhoods and nearby village roads within our coverage area.',
    imageUrl: MEDIA_ASSETS.ruralTownHomes,
    isFeatured: false,
    order: 6,
  },
];

async function runSeed(): Promise<void> {
  // 1. Default website settings
  await db
    .insert(websiteSettings)
    .values({ key: 'default' })
    .onConflictDoNothing({ target: websiteSettings.key });

  // 2. Owner admin email (ramprasad00332@gmail.com)
  const ownerEmail = (process.env['ADMIN_EMAIL'] ?? 'ramprasad00332@gmail.com').trim().toLowerCase();
  await db
    .insert(adminUsers)
    .values({
      email: ownerEmail,
      name: 'Mr. Ram Prasad Mirdha',
      role: 'super_admin',
      isActive: true,
    })
    .onConflictDoNothing({ target: adminUsers.email });

  // 3. Weekly Business Hours (Monday-Sunday 08:00-18:00)
  for (let d = 0; d < 7; d++) {
    await db
      .insert(businessHours)
      .values({
        dayOfWeek: d,
        dayName: DAY_NAMES[d],
        isOpen: true,
        openTime: '08:00',
        closeTime: '18:00',
        specialNote: '',
      })
      .onConflictDoNothing({ target: businessHours.dayOfWeek });
  }

  // 4. Deduplicated normalized villages
  const existingVillages = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(villages);
  if ((existingVillages[0]?.count ?? 0) === 0) {
    await db
      .insert(villages)
      .values(
        INITIAL_VILLAGES.map((v) => ({
          name: v.name,
          slug: slugifyVillage(v.name),
          aliases: v.aliases,
          status: v.status,
          isFeatured: v.isFeatured,
          distanceKm: v.distanceKm,
          coverageNotes: v.coverageNotes,
          ctaEnabled: true,
          displayOrder: v.order,
        })),
      )
      .onConflictDoNothing({ target: villages.name });
  }

  // 5. Initial illustrative gallery visuals
  const existingGallery = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(galleryImages);
  if ((existingGallery[0]?.count ?? 0) === 0) {
    await db.insert(galleryImages).values(
      INITIAL_GALLERY.map((item) => ({
        title: item.title,
        category: item.category,
        description: item.description,
        imageUrl: item.imageUrl,
        isFeatured: item.isFeatured,
        isIllustrative: true,
        displayOrder: item.order,
      })),
    );
  }
}

export async function ensureSeeded(): Promise<void> {
  if (seededOnce) return;
  if (!seedPromise) {
    seedPromise = runSeed()
      .then(() => {
        seededOnce = true;
      })
      .catch((error) => {
        seedPromise = null;
        console.error('Database seed error:', error);
      });
  }
  await seedPromise;
}
