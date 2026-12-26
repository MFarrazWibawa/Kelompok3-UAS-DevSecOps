import { useEffect, useState } from 'react';
import { CalendarCheck, Plus, Trash2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { formatDate, formatTime, durationLabel } from '../utils/format';
import { StatusBadge, EmptyState } from '../components/UI';

export function MyBookingsPage({ user, onQuickBook, refreshTick, onChanged }) {
  const [bookings, setBookings] = useState([]);
  const [scope, setScope] = useState('mine');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadBookings() {
    setLoading(true);
    setError('');
    try {
      const data = await api.bookings.list({ scope, status: statusFilter });
      setBookings(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, [scope, statusFilter, refreshTick]);

  async function handleCancel(booking) {
    const confirmed = window.confirm(`Batalkan reservasi "${booking.title}"?`);
    if (!confirmed) return;

    try {
      await api.bookings.cancel(booking.id);
      await loadBookings();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reservasi Saya</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar pemesanan ruang meeting aktif maupun riwayat yang dibatalkan.
          </p>
        </div>
        <button type="button" onClick={() => onQuickBook()} className="btn-primary">
          <Plus className="h-4 w-4" />
          Booking Baru
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {user?.role === 'admin' && (
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                scope === 'mine' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Milik Saya
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                scope === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Semua Karyawan
            </button>
          </div>
        )}

        <select
          className="input-base w-auto min-w-[180px]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Semua Status</option>
          <option value="confirmed">Terkonfirmasi</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Memuat daftar reservasi...
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="Belum ada reservasi"
          description="Reservasi ruang meeting yang Anda buat akan muncul di sini."
          action={
            <button type="button" onClick={() => onQuickBook()} className="btn-primary">
              Pesan Ruang Sekarang
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Agenda & Ruangan</th>
                  <th className="px-5 py-3.5">Tanggal & Waktu</th>
                  {scope === 'all' && <th className="px-5 py-3.5">Pemesan</th>}
                  <th className="px-5 py-3.5">Peserta</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="transition hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{b.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {b.room_name} ({b.room_code}) · {b.room_floor}
                      </p>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <p className="font-medium text-slate-800">{formatDate(b.start_time)}</p>
                      <p className="text-xs text-slate-500">
                        {formatTime(b.start_time)} – {formatTime(b.end_time)} ·{' '}
                        {durationLabel(b.start_time, b.end_time)}
                      </p>
                    </td>
                    {scope === 'all' && (
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">{b.user_name}</p>
                        <p className="text-xs text-slate-500">{b.user_department}</p>
                      </td>
                    )}
                    <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                      {b.attendees} orang
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {b.status === 'confirmed' ? (
                        <button
                          type="button"
                          onClick={() => handleCancel(b)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Batalkan
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
