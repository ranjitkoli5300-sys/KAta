import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Ticket,
  Users,
  DollarSign,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { toast } from 'sonner';
import api, { getApiErrorMessage } from '../services/api.ts';
import { formatMoney, formatDateTime, formatShortDate } from '../utils/formatters.ts';
import type { AdminBooking, AdminDashboardData, User } from '../types.ts';

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [allBookings, setAllBookings] = useState<AdminBooking[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'bookings'>('overview');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const dashRes = await api.get<AdminDashboardData>('/admin/dashboard');
        if (active) setData(dashRes.data);
      } catch (err) {
        if (active) toast.error(getApiErrorMessage(err, 'Failed to load KATA admin dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleTabChange = async (tab: 'overview' | 'users' | 'bookings') => {
    setActiveTab(tab);
    if (tab === 'users' && allUsers.length === 0) {
      try {
        const res = await api.get<{ users: User[] }>('/admin/users');
        setAllUsers(res.data.users || []);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load registered users.'));
      }
    }
    if (tab === 'bookings' && allBookings.length === 0) {
      try {
        const res = await api.get<{ bookings: AdminBooking[] }>('/admin/bookings');
        setAllBookings(res.data.bookings || []);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load bookings.'));
      }
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-[#0D1426]" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-slate-800 bg-[#0D1426]" />
      </div>
    );
  }

  const stats = data?.stats || {
    totalEvents: 0,
    totalBookings: 0,
    confirmedBookings: 0,
    cancelledBookings: 0,
    totalUsers: 0,
    ticketsSold: 0,
    revenue: '0.00',
  };

  const statCards = [
    { label: 'Booked Value (not collected)', value: formatMoney(stats.revenue), icon: DollarSign, accent: 'text-emerald-400 bg-emerald-500/15' },
    { label: 'Tickets Sold', value: stats.ticketsSold, icon: Ticket, accent: 'text-blue-400 bg-blue-500/15' },
    { label: 'Total Bookings', value: stats.totalBookings, icon: BarChart3, accent: 'text-violet-400 bg-violet-500/15' },
    { label: 'Active Events', value: stats.totalEvents, icon: Calendar, accent: 'text-indigo-400 bg-indigo-500/15' },
    { label: 'Registered Users', value: stats.totalUsers, icon: Users, accent: 'text-amber-400 bg-amber-500/15' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">KATA Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Booking totals, ticket counts, event activity, and user oversight. No payment is collected.
          </p>
        </div>
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 transition self-start"
        >
          <span>Manage Events</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-slate-800 bg-[#0D1426] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {card.label}
                </span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-white tabular-nums">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        {([
          { id: 'overview', label: 'Analytics & Overview' },
          { id: 'bookings', label: 'All Bookings' },
          { id: 'users', label: 'Registered Users' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTabChange(tab.id)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-white/10 text-white'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Booking Value Chart */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0D1426] p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-white">Booked Value by Category</h2>
                <p className="text-xs text-slate-400">Confirmed booking value; no payment is collected</p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {stats.confirmedBookings} Confirmed
                </span>
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <XCircle className="h-3.5 w-3.5" /> {stats.cancelledBookings} Cancelled
                </span>
              </div>
            </div>

            {data && data.revenueByCategory.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.revenueByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="category" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Bar dataKey="revenue" name="Booked value (INR)" fill="#6366F1" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center rounded-xl border border-dashed border-slate-800 text-sm text-slate-400">
                Booking value chart populates once confirmed bookings exist.
              </div>
            )}
          </div>

          {/* Upcoming Events */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0D1426] p-6">
            <h2 className="text-lg font-bold text-white mb-4">Upcoming Events</h2>
            {data && data.upcomingEvents.length > 0 ? (
              <div className="space-y-3">
                {data.upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{ev.name}</p>
                      <p className="text-xs text-slate-400 truncate">{formatDateTime(ev.dateTime)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-blue-300 tabular-nums">
                        {ev.availableSeats}/{ev.totalSeats} left
                      </p>
                      <p className="text-xs font-semibold text-emerald-300">
                        {Number(ev.ticketPrice) === 0 ? 'Free admission' : `${formatMoney(ev.ticketPrice)} per ticket`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No upcoming events scheduled.</p>
            )}
          </div>

          {/* Recent Bookings */}
          <div className="lg:col-span-12 rounded-2xl border border-slate-800 bg-[#0D1426] p-6">
            <h2 className="text-lg font-bold text-white mb-4">Recent Bookings</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Attendee</th>
                    <th className="py-3 pr-4">Event</th>
                    <th className="py-3 pr-4">Tickets</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Booked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {(data?.recentBookings || []).map((b) => (
                    <tr key={b.id} className="text-slate-300">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-white">{b.user?.name}</p>
                        <p className="text-xs text-slate-400">{b.user?.email}</p>
                      </td>
                      <td className="py-3 pr-4 font-medium text-white">{b.event?.name}</td>
                      <td className="py-3 pr-4 tabular-nums">{b.tickets}</td>
                      <td className="py-3 pr-4 font-semibold text-white tabular-nums">
                        {formatMoney(b.totalPrice)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                            b.status === 'CONFIRMED'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : b.status === 'PENDING_PAYMENT'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-slate-400">{formatDateTime(b.bookedAt)}</td>
                    </tr>
                  ))}
                  {(!data?.recentBookings || data.recentBookings.length === 0) && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No bookings recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1426] p-6 overflow-x-auto">
          <h2 className="text-lg font-bold text-white mb-4">All Platform Bookings</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-4">User</th>
                <th className="py-3 pr-4">Event</th>
                <th className="py-3 pr-4">Tickets</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {allBookings.map((b) => (
                <tr key={b.id} className="text-slate-300">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-white">{b.user?.name}</p>
                    <p className="text-xs text-slate-400">{b.user?.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-white">{b.event?.name}</td>
                  <td className="py-3 pr-4 tabular-nums">{b.tickets}</td>
                  <td className="py-3 pr-4 font-semibold text-white tabular-nums">{formatMoney(b.totalPrice)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                        b.status === 'CONFIRMED'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : b.status === 'PENDING_PAYMENT'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-400">{formatDateTime(b.bookedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1426] p-6 overflow-x-auto">
          <h2 className="text-lg font-bold text-white mb-4">Registered KATA Users</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Provider</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {allUsers.map((u) => (
                <tr key={u.id} className="text-slate-300">
                  <td className="py-3 pr-4 font-semibold text-white">{u.name}</td>
                  <td className="py-3 pr-4">{u.email}</td>
                  <td className="py-3 pr-4 font-mono text-xs">{u.authProvider}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                        u.role === 'ADMIN'
                          ? 'bg-violet-500/20 text-violet-300'
                          : 'bg-blue-500/15 text-blue-300'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-400">{formatShortDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
