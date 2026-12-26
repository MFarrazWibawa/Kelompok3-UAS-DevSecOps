import { DoorOpen, CalendarCheck, Activity, Users, Plus, Clock, ArrowRight } from 'lucide-react';
import { formatDateShort, formatTime, durationLabel } from '../utils/format';
import { StatusBadge } from '../components/UI';

export function DashboardPage({ user, summary, rooms, onQuickBook, onNavigate }) {
  const cards = [
    {
      label: 'Ruang Tersedia',
      value: summary?.available_rooms ?? 0,
      sub: `dari ${summary?.total_rooms ?? 0} total ruang`,
      icon: DoorOpen,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Booking Hari Ini',
      value: summary?.bookings_today ?? 0,
      sub: `${summary?.upcoming_bookings ?? 0} agenda mendatang`,
      icon: CalendarCheck,
      tone: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Okupansi Saat Ini',
      value: `${summary?.occupancy_rate ?? 0}%`,
      sub: `${summary?.occupied_now ?? 0} ruang sedang aktif`,
      icon: Activity,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Booking Saya',
      value: summary?.my_upcoming_bookings ?? 0,
      sub: 'reservasi aktif Anda',
      icon: Users,
      tone: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Selamat datang, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan ketersediaan ruang rapat dan jadwal aktif hari ini.
          </p>
        </div>
        <button type="button" onClick={() => onQuickBook()} className="btn-primary">
          <Plus className="h-4 w-4" />
          Booking Ruang Baru
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, sub, icon: Icon, tone }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
                <p className="mt-1 text-xs text-slate-500">{sub}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upcoming meetings */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Agenda Rapat Mendatang</h2>
              <p className="text-xs text-slate-500">Jadwal terkonfirmasi lintas ruangan</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Lihat jadwal <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {(summary?.upcoming || []).length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Belum ada rapat mendatang yang terdaftar.
              </p>
            ) : (
              summary.upcoming.map((item) => (
                <div key={item.id} className="flex items-center gap-4 py-3.5">
                  <div
                    className="h-10 w-1 shrink-0 rounded-full"
                    style={{ backgroundColor: item.room_accent_color || '#4F46E5' }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.room_name} · {item.organizer_name} · {item.attendees} peserta
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold text-slate-800">
                      {formatDateShort(item.start_time)} · {formatTime(item.start_time)}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" /> {durationLabel(item.start_time, item.end_time)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Room Status Snapshot */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Status Ruangan</h2>
              <p className="text-xs text-slate-500">Ketersediaan real-time</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Semua ruang <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {rooms.slice(0, 6).map((room) => {
              const effectiveStatus =
                room.status === 'maintenance'
                  ? 'maintenance'
                  : room.is_occupied_now
                    ? 'occupied'
                    : 'available';

              return (
                <div
                  key={room.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 transition hover:border-slate-200 hover:bg-white"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{room.name}</p>
                    <p className="text-xs text-slate-500">
                      {room.code} · {room.floor} · {room.capacity} org
                    </p>
                  </div>
                  <StatusBadge status={effectiveStatus} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
