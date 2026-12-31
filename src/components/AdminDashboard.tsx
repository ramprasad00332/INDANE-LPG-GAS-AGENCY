import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarClock,
  Check,
  Download,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import type {
  AdminUserItem,
  BlockedDate,
  BlockedTimeSlot,
  BookingHistoryItem,
  BookingStatus,
  BusinessHour,
  ContactInquiryItem,
  CustomerItem,
  CustomerReviewItem,
  GalleryImageItem,
  ServiceRequestItem,
  Village,
  VillageStatus,
  WebsiteSettings,
} from '../lib/types.ts';
import { GALLERY_CATEGORIES } from '../lib/media.ts';
import { formatReadableDate, getTodayIST } from '../lib/time.ts';
import { SafeImage } from './SafeImage.tsx';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'customers'
  | 'villages'
  | 'schedule'
  | 'reviews'
  | 'gallery'
  | 'inquiries'
  | 'settings';

interface AdminDashboardProps {
  onDataChanged: () => void;
  onExit: () => void;
}

interface OverviewPayload {
  stats: {
    totalRequests: number;
    todaysRequests: number;
    upcomingRequests: number;
    pending: number;
    confirmed: number;
    rescheduled: number;
    completed: number;
    cancelled: number;
    totalCustomers: number;
    newInquiries: number;
    pendingReviews: number;
    totalVillages: number;
    serviceableVillages: number;
    featuredVillages: number;
  };
  statusChart: Array<{ name: string; value: number }>;
  topVillages: Array<{ name: string; count: number }>;
  recentRequests: ServiceRequestItem[];
  recentSearches: Array<{ query: string; searches: number }>;
}

const TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', icon: CalendarClock },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'villages', label: 'Villages', icon: MapPin },
  { id: 'schedule', label: 'Hours & Blocks', icon: CalendarClock },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'gallery', label: 'Gallery', icon: ImagePlus },
  { id: 'inquiries', label: 'Inquiries', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminDashboard({ onDataChanged, onExit }: AdminDashboardProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminProfile, setAdminProfile] = useState<AdminUserItem | null>(null);
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);

  // Module states
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [requests, setRequests] = useState<ServiceRequestItem[]>([]);
  const [reqFilterStatus, setReqFilterStatus] = useState('all');
  const [reqSearch, setReqSearch] = useState('');
  const [selectedReq, setSelectedReq] = useState<ServiceRequestItem | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<BookingHistoryItem[]>([]);
  const [reqNoteInput, setReqNoteInput] = useState('');
  const [reschedDate, setReschedDate] = useState('');
  const [reschedSlot, setReschedSlot] = useState('');

  const [customersList, setCustomersList] = useState<CustomerItem[]>([]);
  const [custSearch, setCustSearch] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);

  const [villagesList, setVillagesList] = useState<Village[]>([]);
  const [newVillage, setNewVillage] = useState({
    name: '',
    aliases: '',
    status: 'serviceable' as VillageStatus,
    isFeatured: false,
    distanceKm: '',
    coverageNotes: 'Contact our agency to confirm domestic LPG home delivery availability.',
  });
  const [villageSearch, setVillageSearch] = useState('');

  const [hoursList, setHoursList] = useState<BusinessHour[]>([]);
  const [blockedDatesList, setBlockedDatesList] = useState<BlockedDate[]>([]);
  const [blockedSlotsList, setBlockedSlotsList] = useState<BlockedTimeSlot[]>([]);
  const [slotDuration, setSlotDuration] = useState(120);
  const [maxPerSlot, setMaxPerSlot] = useState(8);
  const [blockDateInput, setBlockDateInput] = useState(getTodayIST());
  const [blockDateReason, setBlockDateReason] = useState('Holiday / Closure');
  const [blockDateHoliday, setBlockDateHoliday] = useState(true);
  const [blockSlotDate, setBlockSlotDate] = useState(getTodayIST());
  const [blockSlotTime, setBlockSlotTime] = useState('10:00');
  const [blockSlotReason, setBlockSlotReason] = useState('Slot full');

  const [reviewsList, setReviewsList] = useState<CustomerReviewItem[]>([]);
  const [galleryList, setGalleryList] = useState<GalleryImageItem[]>([]);
  const [newGallery, setNewGallery] = useState({
    title: '',
    category: 'Home Delivery Service',
    description: '',
    imageUrl: '',
    isFeatured: false,
    isIllustrative: false,
  });

  const [inquiriesList, setInquiriesList] = useState<ContactInquiryItem[]>([]);
  const [settingsForm, setSettingsForm] = useState<WebsiteSettings | null>(null);
  const [adminUsersList, setAdminUsersList] = useState<AdminUserItem[]>([]);
  const [newAdmin, setNewAdmin] = useState({ email: '', name: '', role: 'staff' as 'staff' | 'admin' | 'super_admin' });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      setAuthError('');
      if (!user) {
        setAdminProfile(null);
        return;
      }
      try {
        const res = await authFetch('/api/admin/me');
        const data = await res.json();
        if (!res.ok) {
          setAdminProfile(null);
          setAuthError(data.error || 'This account is not authorized to access the admin dashboard.');
          return;
        }
        setAdminProfile(data.admin);
      } catch {
        setAuthError('Unable to verify admin session.');
      }
    });
    return () => unsub();
  }, []);

  const loadTabData = async (targetTab: AdminTab) => {
    if (!adminProfile) return;
    setLoading(true);
    try {
      if (targetTab === 'overview') {
        const res = await authFetch('/api/admin/overview');
        if (res.ok) setOverview(await res.json());
      } else if (targetTab === 'bookings') {
        const params = new URLSearchParams();
        if (reqFilterStatus !== 'all') params.set('status', reqFilterStatus);
        if (reqSearch.trim()) params.set('q', reqSearch.trim());
        const res = await authFetch(`/api/admin/requests?${params.toString()}`);
        if (res.ok) setRequests((await res.json()).requests ?? []);
      } else if (targetTab === 'customers') {
        const params = custSearch.trim() ? `?q=${encodeURIComponent(custSearch.trim())}` : '';
        const res = await authFetch(`/api/admin/customers${params}`);
        if (res.ok) setCustomersList((await res.json()).customers ?? []);
      } else if (targetTab === 'villages') {
        const res = await authFetch('/api/admin/villages');
        if (res.ok) setVillagesList((await res.json()).villages ?? []);
      } else if (targetTab === 'schedule') {
        const res = await authFetch('/api/admin/schedule');
        if (res.ok) {
          const data = await res.json();
          setHoursList(data.businessHours ?? []);
          setBlockedDatesList(data.blockedDates ?? []);
          setBlockedSlotsList(data.blockedTimeSlots ?? []);
          setSlotDuration(data.slotDurationMinutes ?? 120);
          setMaxPerSlot(data.maxRequestsPerSlot ?? 8);
        }
      } else if (targetTab === 'reviews') {
        const res = await authFetch('/api/admin/reviews');
        if (res.ok) setReviewsList((await res.json()).reviews ?? []);
      } else if (targetTab === 'gallery') {
        const res = await authFetch('/api/admin/gallery');
        if (res.ok) setGalleryList((await res.json()).gallery ?? []);
      } else if (targetTab === 'inquiries') {
        const res = await authFetch('/api/admin/inquiries');
        if (res.ok) setInquiriesList((await res.json()).inquiries ?? []);
      } else if (targetTab === 'settings') {
        const res = await authFetch('/api/admin/settings');
        if (res.ok) {
          const data = await res.json();
          setSettingsForm(data.settings);
          setAdminUsersList(data.admins ?? []);
        }
      }
    } catch {
      showToast('Failed to refresh data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminProfile) {
      loadTabData(tab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminProfile, tab]);

  const handleDownloadCsv = async (url: string, filename: string) => {
    try {
      const res = await authFetch(url);
      if (!res.ok) {
        showToast('Unable to export CSV.');
        return;
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch {
      showToast('CSV download failed.');
    }
  };

  const openRequestDetail = async (req: ServiceRequestItem) => {
    setSelectedReq(req);
    setReqNoteInput(req.internalNotes || '');
    setReschedDate(req.preferredDate);
    setReschedSlot(req.preferredSlot);
    const res = await authFetch(`/api/admin/requests/${req.id}/history`);
    if (res.ok) setSelectedHistory((await res.json()).history ?? []);
  };

  const updateRequestStatus = async (id: number, status: BookingStatus, extra?: Record<string, string>) => {
    const res = await authFetch(`/api/admin/requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...extra }),
    });
    if (res.ok) {
      showToast(`Request marked ${status}.`);
      setSelectedReq(null);
      loadTabData('bookings');
      loadTabData('overview');
    } else {
      const err = await res.json();
      showToast(err.error || 'Update failed.');
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please select a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image must be under 4MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await authFetch('/api/admin/gallery/upload', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64: String(reader.result || ''),
        }),
      });
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        setNewGallery((prev) => ({ ...prev, imageUrl: data.imageUrl }));
        showToast('Image uploaded. Click "Add to Gallery" to save.');
      } else {
        showToast(data.error || 'Upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  // Sign-In Gate
  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F4F6FA] text-sm text-[#202124]/70">
        Loading admin portal...
      </div>
    );
  }

  if (!firebaseUser || !adminProfile) {
    return (
      <div className="min-h-[75vh] bg-[#F4F6FA] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-8 text-center">
          <Shield className="w-10 h-10 text-[#0026AE] mx-auto mb-3" aria-hidden="true" />
          <h1 className="font-display font-extrabold text-2xl text-[#202124] mb-2">
            Agency Admin Portal
          </h1>
          <p className="text-sm text-[#202124]/70 mb-6 leading-relaxed">
            Sign in with your authorized Google account to manage bookings, customers, village
            coverage, schedules, reviews, gallery, and settings.
          </p>
          {authError && (
            <div className="p-3 rounded-lg bg-[#FFF4EE] border border-[#FD5301]/30 text-xs text-[#9A2E00] mb-4 text-left">
              {authError}
            </div>
          )}
          {!firebaseUser ? (
            <button
              type="button"
              onClick={() => signInWithGoogle().catch(() => setAuthError('Sign-in was cancelled or blocked.'))}
              className="w-full py-3.5 px-5 bg-[#0026AE] hover:bg-[#001B80] text-white text-sm font-bold rounded-lg transition-colors mb-3"
            >
              Sign in with Google
            </button>
          ) : (
            <button
              type="button"
              onClick={() => logOut()}
              className="w-full py-3 px-5 bg-[#202124] hover:bg-black text-white text-sm font-semibold rounded-lg transition-colors mb-3"
            >
              Sign out ({firebaseUser.email})
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className="text-xs font-semibold text-[#0026AE] hover:underline"
          >
            Return to public website
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0026AE] text-white shrink-0 flex flex-col">
        <div className="p-5 border-b border-white/10">
          <p className="font-display font-extrabold text-lg tracking-tight">INDANE NALA</p>
          <p className="text-xs text-white/75 truncate">{adminProfile.email}</p>
          <p className="text-xs text-[#FFD5C2] capitalize">{adminProfile.role.replace('_', ' ')}</p>
        </div>
        <nav className="flex lg:flex-col overflow-x-auto p-3 gap-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors text-left ${
                  active ? 'bg-[#FD5301] text-white' : 'text-white/85 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="mt-auto p-3 border-t border-white/10 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 rounded-lg text-left"
          >
            View Public Site
          </button>
          <button
            type="button"
            onClick={() => logOut()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 rounded-lg text-left"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h1 className="font-display font-extrabold text-2xl text-[#202124] capitalize">
              {TABS.find((t) => t.id === tab)?.label}
            </h1>
            <button
              type="button"
              onClick={() => loadTabData(tab)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FDFDFD] border border-[#202124]/15 rounded-lg text-xs font-semibold hover:bg-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          {toast && (
            <div className="mb-4 p-3 rounded-lg bg-[#0026AE] text-white text-sm font-medium flex items-center justify-between">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast('')} aria-label="Dismiss message">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Requests', val: overview.stats.totalRequests },
                  { label: "Today's Requests", val: overview.stats.todaysRequests },
                  { label: 'Pending Action', val: overview.stats.pending },
                  { label: 'Confirmed', val: overview.stats.confirmed },
                  { label: 'Completed', val: overview.stats.completed },
                  { label: 'Total Customers', val: overview.stats.totalCustomers },
                  { label: 'Serviceable Villages', val: `${overview.stats.serviceableVillages} / ${overview.stats.totalVillages}` },
                  { label: 'New Inquiries', val: overview.stats.newInquiries },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5">
                    <p className="text-xs text-[#202124]/60 mb-1">{kpi.label}</p>
                    <p className="font-display font-extrabold text-2xl text-[#202124] tabular-nums">
                      {kpi.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5">
                  <h2 className="font-display font-bold text-base text-[#202124] mb-4">
                    Requests by Status
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.statusChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#0026AE" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5">
                  <h2 className="font-display font-bold text-base text-[#202124] mb-4">
                    Recent Village Searches
                  </h2>
                  {overview.recentSearches.length === 0 ? (
                    <p className="text-sm text-[#202124]/55">No customer village searches recorded yet.</p>
                  ) : (
                    <div className="space-y-2.5 text-sm">
                      {overview.recentSearches.map((s) => (
                        <div key={s.query} className="flex justify-between items-center py-1.5 border-b border-[#202124]/5">
                          <span className="capitalize text-[#202124]">{s.query}</span>
                          <span className="text-xs font-semibold text-[#0026AE] tabular-nums">
                            {s.searches} searches
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* BOOKINGS */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-4 flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-2 items-center flex-1">
                  <input
                    type="text"
                    placeholder="Search name, phone, village, ref ID..."
                    value={reqSearch}
                    onChange={(e) => setReqSearch(e.target.value)}
                    className="px-3.5 py-2 border border-[#202124]/20 rounded-lg text-sm flex-1 min-w-[200px]"
                  />
                  <select
                    value={reqFilterStatus}
                    onChange={(e) => setReqFilterStatus(e.target.value)}
                    className="px-3 py-2 border border-[#202124]/20 rounded-lg text-sm bg-white"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="rescheduled">Rescheduled</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => loadTabData('bookings')}
                    className="px-4 py-2 bg-[#0026AE] text-white text-sm font-semibold rounded-lg"
                  >
                    Filter
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadCsv('/api/admin/requests/export.csv', 'service-requests.csv')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#202124]/20 rounded-lg text-xs font-semibold hover:bg-[#F4F6FA]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F4F6FA] text-xs font-semibold text-[#202124]/70 border-b border-[#202124]/10">
                    <tr>
                      <th className="px-4 py-3">Ref ID</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Village</th>
                      <th className="px-4 py-3">Date / Slot</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202124]/8">
                    {requests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-[#202124]/55">
                          No service requests found.
                        </td>
                      </tr>
                    ) : (
                      requests.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F4F6FA]/60">
                          <td className="px-4 py-3 font-mono text-xs tabular-nums">{r.referenceId}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#202124]">{r.fullName}</p>
                            <p className="text-xs text-[#202124]/60 tabular-nums">{r.mobile}</p>
                          </td>
                          <td className="px-4 py-3">{r.villageName}</td>
                          <td className="px-4 py-3 text-xs tabular-nums">
                            {formatReadableDate(r.preferredDate)} · {r.preferredSlot}
                          </td>
                          <td className="px-4 py-3 capitalize font-medium text-[#0026AE]">{r.status}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => openRequestDetail(r)}
                              className="text-xs font-semibold text-[#FD5301] hover:underline"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {selectedReq && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                  <div className="bg-[#FDFDFD] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-mono text-[#0026AE]">{selectedReq.referenceId}</p>
                        <h3 className="font-display font-bold text-xl">{selectedReq.fullName}</h3>
                        <p className="text-sm text-[#202124]/70 tabular-nums">
                          {selectedReq.mobile} · {selectedReq.villageName}
                        </p>
                      </div>
                      <button type="button" onClick={() => setSelectedReq(null)} aria-label="Close">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="text-sm space-y-1 bg-[#F4F6FA] rounded-lg p-4">
                      <p><strong>Address:</strong> {selectedReq.address} {selectedReq.landmark && `(${selectedReq.landmark})`} – {selectedReq.pinCode}</p>
                      <p><strong>Type:</strong> {selectedReq.requestType}</p>
                      {selectedReq.message && <p><strong>Message:</strong> {selectedReq.message}</p>}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Reschedule Date</label>
                        <input
                          type="date"
                          value={reschedDate}
                          onChange={(e) => setReschedDate(e.target.value)}
                          className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Reschedule Slot (HH:MM)</label>
                        <input
                          type="time"
                          value={reschedSlot}
                          onChange={(e) => setReschedSlot(e.target.value)}
                          className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Internal Notes</label>
                      <textarea
                        rows={2}
                        value={reqNoteInput}
                        onChange={(e) => setReqNoteInput(e.target.value)}
                        className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(selectedReq.id, 'confirmed', { internalNotes: reqNoteInput })}
                        className="px-4 py-2 bg-[#0026AE] text-white text-xs font-bold rounded-lg"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateRequestStatus(selectedReq.id, 'rescheduled', {
                            preferredDate: reschedDate,
                            preferredSlot: reschedSlot,
                            internalNotes: reqNoteInput,
                          })
                        }
                        className="px-4 py-2 bg-[#FD5301] text-white text-xs font-bold rounded-lg"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(selectedReq.id, 'completed', { internalNotes: reqNoteInput })}
                        className="px-4 py-2 bg-[#202124] text-white text-xs font-bold rounded-lg"
                      >
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(selectedReq.id, 'cancelled', { internalNotes: reqNoteInput })}
                        className="px-4 py-2 border border-[#202124]/20 text-xs font-semibold rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                    {selectedHistory.length > 0 && (
                      <div className="pt-4 border-t border-[#202124]/10">
                        <h4 className="text-xs font-bold text-[#202124]/70 mb-2">History</h4>
                        <div className="space-y-1.5 text-xs text-[#202124]/70">
                          {selectedHistory.map((h) => (
                            <p key={h.id}>
                              {new Date(h.createdAt).toLocaleString('en-IN')} · {h.newStatus} ({h.changedBy}): {h.note}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS */}
          {tab === 'customers' && (
            <div className="space-y-4">
              <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-4 flex flex-wrap gap-3 justify-between">
                <div className="flex gap-2 flex-1 min-w-[220px]">
                  <input
                    type="text"
                    placeholder="Search customers..."
                    value={custSearch}
                    onChange={(e) => setCustSearch(e.target.value)}
                    className="px-3.5 py-2 border border-[#202124]/20 rounded-lg text-sm flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => loadTabData('customers')}
                    className="px-4 py-2 bg-[#0026AE] text-white text-sm font-semibold rounded-lg"
                  >
                    Search
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadCsv('/api/admin/customers/export.csv', 'customers.csv')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#202124]/20 rounded-lg text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              </div>
              <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F4F6FA] text-xs font-semibold text-[#202124]/70 border-b border-[#202124]/10">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Mobile</th>
                      <th className="px-4 py-3">Village</th>
                      <th className="px-4 py-3">Requests</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202124]/8">
                    {customersList.length === 0 ? (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-[#202124]/55">No customers yet.</td></tr>
                    ) : (
                      customersList.map((c) => (
                        <tr key={c.id}>
                          <td className="px-4 py-3 font-semibold">{c.fullName}</td>
                          <td className="px-4 py-3 tabular-nums">{c.mobile}</td>
                          <td className="px-4 py-3">{c.villageName}</td>
                          <td className="px-4 py-3 tabular-nums">{c.requestCount ?? 0}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => setEditingCustomer(c)}
                              className="text-xs font-semibold text-[#0026AE] hover:underline"
                            >
                              Edit Notes
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {editingCustomer && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                  <div className="bg-[#FDFDFD] rounded-xl max-w-md w-full p-6 space-y-4">
                    <h3 className="font-display font-bold text-lg">{editingCustomer.fullName}</h3>
                    <textarea
                      rows={4}
                      value={editingCustomer.notes}
                      onChange={(e) => setEditingCustomer({ ...editingCustomer, notes: e.target.value })}
                      className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                      placeholder="Customer notes..."
                    />
                    <div className="flex gap-2 justify-end">
                      <button type="button" onClick={() => setEditingCustomer(null)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await authFetch(`/api/admin/customers/${editingCustomer.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ notes: editingCustomer.notes }),
                          });
                          if (res.ok) {
                            showToast('Customer notes saved.');
                            setEditingCustomer(null);
                            loadTabData('customers');
                          }
                        }}
                        className="px-4 py-2 text-sm bg-[#0026AE] text-white font-semibold rounded-lg"
                      >
                        Save Notes
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VILLAGES */}
          {tab === 'villages' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authFetch('/api/admin/villages', {
                    method: 'POST',
                    body: JSON.stringify({
                      ...newVillage,
                      distanceKm: newVillage.distanceKm ? Number(newVillage.distanceKm) : null,
                    }),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    showToast('Village added.');
                    setNewVillage({
                      name: '',
                      aliases: '',
                      status: 'serviceable',
                      isFeatured: false,
                      distanceKm: '',
                      coverageNotes: 'Contact our agency to confirm domestic LPG home delivery availability.',
                    });
                    loadTabData('villages');
                    onDataChanged();
                  } else {
                    showToast(data.error || 'Failed to add village.');
                  }
                }}
                className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
              >
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Village Name *</label>
                  <input
                    required
                    value={newVillage.name}
                    onChange={(e) => setNewVillage({ ...newVillage, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Search Aliases (comma-separated)</label>
                  <input
                    value={newVillage.aliases}
                    onChange={(e) => setNewVillage({ ...newVillage, aliases: e.target.value })}
                    className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                    placeholder="alt spelling 1, alt spelling 2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={newVillage.status}
                    onChange={(e) => setNewVillage({ ...newVillage, status: e.target.value as VillageStatus })}
                    className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm bg-white"
                  >
                    <option value="serviceable">Serviceable</option>
                    <option value="pending_confirmation">Confirm</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-[#FD5301] text-white text-sm font-bold rounded-lg"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Village</span>
                </button>
              </form>

              <input
                type="text"
                placeholder="Filter village directory..."
                value={villageSearch}
                onChange={(e) => setVillageSearch(e.target.value)}
                className="w-full max-w-md px-3.5 py-2 bg-[#FDFDFD] border border-[#202124]/20 rounded-lg text-sm"
              />

              <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F4F6FA] text-xs font-semibold text-[#202124]/70 border-b border-[#202124]/10">
                    <tr>
                      <th className="px-4 py-3">Village</th>
                      <th className="px-4 py-3">Aliases</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Featured</th>
                      <th className="px-4 py-3">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202124]/8">
                    {villagesList
                      .filter((v) =>
                        v.name.toLowerCase().includes(villageSearch.trim().toLowerCase()),
                      )
                      .map((v) => (
                        <tr key={v.id}>
                          <td className="px-4 py-3 font-semibold">{v.name}</td>
                          <td className="px-4 py-3 text-xs text-[#202124]/65">{v.aliases || '—'}</td>
                          <td className="px-4 py-3">
                            <select
                              value={v.status}
                              onChange={async (e) => {
                                await authFetch(`/api/admin/villages/${v.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                loadTabData('villages');
                                onDataChanged();
                              }}
                              className="px-2 py-1 border border-[#202124]/20 rounded text-xs bg-white"
                            >
                              <option value="serviceable">Serviceable</option>
                              <option value="pending_confirmation">Confirm</option>
                              <option value="disabled">Disabled</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/villages/${v.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ isFeatured: !v.isFeatured }),
                                });
                                loadTabData('villages');
                                onDataChanged();
                              }}
                              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                                v.isFeatured ? 'bg-[#0026AE] text-white' : 'bg-[#F4F6FA] text-[#202124]/70'
                              }`}
                            >
                              {v.isFeatured ? 'Featured' : 'Standard'}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/villages/${v.id}`, { method: 'DELETE' });
                                loadTabData('villages');
                                onDataChanged();
                              }}
                              className="p-1.5 text-[#9A2E00] hover:bg-[#FFF4EE] rounded"
                              aria-label={`Delete ${v.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SCHEDULE */}
          {tab === 'schedule' && (
            <div className="space-y-6">
              <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display font-bold text-lg">Weekly Business Hours &amp; Capacity</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await authFetch('/api/admin/schedule/hours', {
                        method: 'PUT',
                        body: JSON.stringify({
                          hours: hoursList,
                          slotDurationMinutes: slotDuration,
                          maxRequestsPerSlot: maxPerSlot,
                        }),
                      });
                      if (res.ok) {
                        showToast('Schedule saved.');
                        onDataChanged();
                      }
                    }}
                    className="px-5 py-2 bg-[#0026AE] text-white text-sm font-bold rounded-lg"
                  >
                    Save Hours
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-[#202124]/10">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Slot Duration (Minutes)</label>
                    <input
                      type="number"
                      min={30}
                      max={360}
                      step={30}
                      value={slotDuration}
                      onChange={(e) => setSlotDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Max Requests Per Slot</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={maxPerSlot}
                      onChange={(e) => setMaxPerSlot(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="space-y-2.5">
                  {hoursList.map((h, i) => (
                    <div key={h.dayOfWeek} className="grid grid-cols-12 gap-2 items-center text-sm">
                      <span className="col-span-3 font-semibold">{h.dayName}</span>
                      <label className="col-span-2 flex items-center gap-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={h.isOpen}
                          onChange={(e) => {
                            const next = [...hoursList];
                            next[i] = { ...h, isOpen: e.target.checked };
                            setHoursList(next);
                          }}
                        />
                        <span>Open</span>
                      </label>
                      <input
                        type="time"
                        value={h.openTime}
                        onChange={(e) => {
                          const next = [...hoursList];
                          next[i] = { ...h, openTime: e.target.value };
                          setHoursList(next);
                        }}
                        className="col-span-3 px-2 py-1.5 border border-[#202124]/20 rounded text-xs"
                      />
                      <input
                        type="time"
                        value={h.closeTime}
                        onChange={(e) => {
                          const next = [...hoursList];
                          next[i] = { ...h, closeTime: e.target.value };
                          setHoursList(next);
                        }}
                        className="col-span-3 px-2 py-1.5 border border-[#202124]/20 rounded text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 space-y-3">
                  <h3 className="font-display font-bold text-base">Blocked Dates &amp; Holidays</h3>
                  <div className="flex flex-wrap gap-2">
                    <input type="date" value={blockDateInput} onChange={(e) => setBlockDateInput(e.target.value)} className="px-3 py-2 border rounded-lg text-xs" />
                    <input type="text" value={blockDateReason} onChange={(e) => setBlockDateReason(e.target.value)} className="px-3 py-2 border rounded-lg text-xs flex-1" placeholder="Reason" />
                    <label className="flex items-center gap-1 text-xs">
                      <input type="checkbox" checked={blockDateHoliday} onChange={(e) => setBlockDateHoliday(e.target.checked)} />
                      Holiday
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await authFetch('/api/admin/schedule/blocked-dates', {
                          method: 'POST',
                          body: JSON.stringify({ blockedDate: blockDateInput, reason: blockDateReason, isHoliday: blockDateHoliday }),
                        });
                        if (res.ok) {
                          showToast('Date blocked.');
                          loadTabData('schedule');
                        }
                      }}
                      className="px-3.5 py-2 bg-[#FD5301] text-white text-xs font-bold rounded-lg"
                    >
                      Block
                    </button>
                  </div>
                  <div className="space-y-2 pt-2">
                    {blockedDatesList.map((d) => (
                      <div key={d.id} className="flex justify-between items-center text-xs bg-[#F4F6FA] px-3 py-2 rounded-lg">
                        <span><strong>{d.blockedDate}</strong> · {d.reason}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch(`/api/admin/schedule/blocked-dates/${d.id}`, { method: 'DELETE' });
                            loadTabData('schedule');
                          }}
                          className="text-[#9A2E00] font-semibold"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 space-y-3">
                  <h3 className="font-display font-bold text-base">Blocked Time Slots</h3>
                  <div className="flex flex-wrap gap-2">
                    <input type="date" value={blockSlotDate} onChange={(e) => setBlockSlotDate(e.target.value)} className="px-3 py-2 border rounded-lg text-xs" />
                    <input type="time" value={blockSlotTime} onChange={(e) => setBlockSlotTime(e.target.value)} className="px-3 py-2 border rounded-lg text-xs" />
                    <input type="text" value={blockSlotReason} onChange={(e) => setBlockSlotReason(e.target.value)} className="px-3 py-2 border rounded-lg text-xs flex-1" placeholder="Reason" />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await authFetch('/api/admin/schedule/blocked-slots', {
                          method: 'POST',
                          body: JSON.stringify({ blockedDate: blockSlotDate, slotTime: blockSlotTime, reason: blockSlotReason }),
                        });
                        if (res.ok) {
                          showToast('Time slot blocked.');
                          loadTabData('schedule');
                        }
                      }}
                      className="px-3.5 py-2 bg-[#FD5301] text-white text-xs font-bold rounded-lg"
                    >
                      Block
                    </button>
                  </div>
                  <div className="space-y-2 pt-2">
                    {blockedSlotsList.map((s) => (
                      <div key={s.id} className="flex justify-between items-center text-xs bg-[#F4F6FA] px-3 py-2 rounded-lg">
                        <span><strong>{s.blockedDate} {s.slotTime}</strong> · {s.reason}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch(`/api/admin/schedule/blocked-slots/${s.id}`, { method: 'DELETE' });
                            loadTabData('schedule');
                          }}
                          className="text-[#9A2E00] font-semibold"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS */}
          {tab === 'reviews' && (
            <div className="space-y-4">
              {reviewsList.length === 0 ? (
                <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-8 text-center text-sm text-[#202124]/60">
                  No customer reviews submitted yet.
                </div>
              ) : (
                reviewsList.map((rev) => (
                  <div key={rev.id} className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="font-bold text-[#202124]">
                        {rev.customerName} · {rev.rating}/5 stars
                        {rev.villageName && <span className="font-normal text-[#202124]/60"> · {rev.villageName}</span>}
                      </p>
                      <p className="text-sm text-[#202124]/80 mt-1">{rev.message}</p>
                      <p className="text-xs text-[#0026AE] mt-2 capitalize">Status: {rev.status}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/reviews/${rev.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) });
                          loadTabData('reviews');
                          onDataChanged();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0026AE] text-white text-xs font-semibold rounded"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/reviews/${rev.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'hidden' }) });
                          loadTabData('reviews');
                          onDataChanged();
                        }}
                        className="px-3 py-1.5 border text-xs font-semibold rounded"
                      >
                        Hide
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/reviews/${rev.id}`, { method: 'DELETE' });
                          loadTabData('reviews');
                          onDataChanged();
                        }}
                        className="px-3 py-1.5 text-[#9A2E00] border border-[#FD5301]/30 text-xs font-semibold rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* GALLERY */}
          {tab === 'gallery' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authFetch('/api/admin/gallery', {
                    method: 'POST',
                    body: JSON.stringify(newGallery),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    showToast('Photo added to gallery.');
                    setNewGallery({ title: '', category: 'Home Delivery Service', description: '', imageUrl: '', isFeatured: false, isIllustrative: false });
                    loadTabData('gallery');
                    onDataChanged();
                  } else {
                    showToast(data.error || 'Failed to add photo.');
                  }
                }}
                className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 space-y-4"
              >
                <h2 className="font-display font-bold text-base">Add Gallery Photo</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Photo title *"
                    value={newGallery.title}
                    onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                    className="px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                  />
                  <select
                    value={newGallery.category}
                    onChange={(e) => setNewGallery({ ...newGallery, category: e.target.value })}
                    className="px-3 py-2 border border-[#202124]/20 rounded-lg text-sm bg-white"
                  >
                    {GALLERY_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Image URL or upload file below *"
                    value={newGallery.imageUrl}
                    onChange={(e) => setNewGallery({ ...newGallery, imageUrl: e.target.value })}
                    className="px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                  />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f);
                    }}
                    className="text-xs self-center"
                  />
                </div>
                <input
                  placeholder="Short description"
                  value={newGallery.description}
                  onChange={(e) => setNewGallery({ ...newGallery, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[#202124]/20 rounded-lg text-sm"
                />
                <button type="submit" className="px-5 py-2.5 bg-[#FD5301] text-white text-sm font-bold rounded-lg">
                  Add to Gallery
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {galleryList.map((g) => (
                  <div key={g.id} className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl overflow-hidden">
                    <SafeImage src={g.imageUrl} alt={g.title} className="w-full aspect-[4/3] object-cover" />
                    <div className="p-4 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{g.title}</p>
                        <p className="text-xs text-[#202124]/60">{g.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/gallery/${g.id}`, { method: 'DELETE' });
                          loadTabData('gallery');
                          onDataChanged();
                        }}
                        className="p-2 text-[#9A2E00] hover:bg-[#FFF4EE] rounded"
                        aria-label={`Delete ${g.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INQUIRIES */}
          {tab === 'inquiries' && (
            <div className="space-y-4">
              {inquiriesList.length === 0 ? (
                <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-8 text-center text-sm text-[#202124]/60">
                  No contact inquiries received yet.
                </div>
              ) : (
                inquiriesList.map((inq) => (
                  <div key={inq.id} className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <p className="font-bold text-[#202124]">{inq.name} · {inq.phone}</p>
                      <p className="text-xs text-[#0026AE] font-semibold mt-0.5">{inq.subject}</p>
                      <p className="text-sm text-[#202124]/80 mt-2">{inq.message}</p>
                    </div>
                    <select
                      value={inq.status}
                      onChange={async (e) => {
                        await authFetch(`/api/admin/inquiries/${inq.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        loadTabData('inquiries');
                      }}
                      className="px-3 py-2 border rounded-lg text-xs h-fit bg-white"
                    >
                      <option value="new">New</option>
                      <option value="read">Read</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}

          {/* SETTINGS & ROLES */}
          {tab === 'settings' && settingsForm && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authFetch('/api/admin/settings', {
                    method: 'PUT',
                    body: JSON.stringify(settingsForm),
                  });
                  if (res.ok) {
                    showToast('Website settings updated.');
                    onDataChanged();
                  } else {
                    const d = await res.json();
                    showToast(d.error || 'Failed to save settings.');
                  }
                }}
                className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display font-bold text-lg">Business &amp; Social Settings</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Business Name</label>
                    <input value={settingsForm.businessName} onChange={(e) => setSettingsForm({ ...settingsForm, businessName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Owner / Management</label>
                    <input value={settingsForm.ownerName} onChange={(e) => setSettingsForm({ ...settingsForm, ownerName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Phone</label>
                    <input value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg tabular-nums" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">WhatsApp</label>
                    <input value={settingsForm.whatsapp} onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })} className="w-full px-3 py-2 border rounded-lg tabular-nums" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email</label>
                    <input type="email" value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Coverage Radius (KM)</label>
                    <input type="number" value={settingsForm.coverageRadiusKm} onChange={(e) => setSettingsForm({ ...settingsForm, coverageRadiusKm: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg tabular-nums" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Facebook URL</label>
                    <input value={settingsForm.facebookUrl} onChange={(e) => setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Instagram URL</label>
                    <input value={settingsForm.instagramUrl} onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={settingsForm.facebookEnabled} onChange={(e) => setSettingsForm({ ...settingsForm, facebookEnabled: e.target.checked })} />
                    <span>Show Facebook Links</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={settingsForm.instagramEnabled} onChange={(e) => setSettingsForm({ ...settingsForm, instagramEnabled: e.target.checked })} />
                    <span>Show Instagram Links</span>
                  </label>
                </div>
                <button type="submit" className="px-6 py-2.5 bg-[#FD5301] text-white text-sm font-bold rounded-lg">
                  Save Settings
                </button>
              </form>

              {adminProfile.role === 'super_admin' && (
                <div className="bg-[#FDFDFD] border border-[#202124]/10 rounded-xl p-6 space-y-4">
                  <h2 className="font-display font-bold text-lg">Team Admin Access</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await authFetch('/api/admin/admins', {
                        method: 'POST',
                        body: JSON.stringify(newAdmin),
                      });
                      if (res.ok) {
                        showToast('Admin user saved.');
                        setNewAdmin({ email: '', name: '', role: 'staff' });
                        loadTabData('settings');
                      }
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3"
                  >
                    <input required type="email" placeholder="Email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} className="px-3 py-2 border rounded-lg text-sm" />
                    <input required placeholder="Name" value={newAdmin.name} onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })} className="px-3 py-2 border rounded-lg text-sm" />
                    <select value={newAdmin.role} onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value as 'staff' | 'admin' | 'super_admin' })} className="px-3 py-2 border rounded-lg text-sm bg-white">
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                    <button type="submit" className="py-2 bg-[#0026AE] text-white text-sm font-bold rounded-lg">Add Member</button>
                  </form>
                  <div className="space-y-2 text-sm">
                    {adminUsersList.map((u) => (
                      <div key={u.id} className="flex justify-between items-center py-2 border-b border-[#202124]/8">
                        <span><strong>{u.name}</strong> · {u.email} ({u.role})</span>
                        {u.id !== adminProfile.id && (
                          <button
                            type="button"
                            onClick={async () => {
                              await authFetch(`/api/admin/admins/${u.id}`, { method: 'DELETE' });
                              loadTabData('settings');
                            }}
                            className="text-xs text-[#9A2E00] font-semibold"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
