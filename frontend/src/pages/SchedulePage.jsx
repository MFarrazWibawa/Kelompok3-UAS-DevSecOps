import { useEffect, useState } from 'react';
import { Calendar, Clock, Users, Plus } from 'lucide-react';
import { api } from '../services/api';
import { todayInputValue, formatTime, durationLabel } from '../utils/format';
import { EmptyState } from '../components/UI';

export function SchedulePage({ onQuickBook, refreshTick }) {
  const [date, setDate] = useState(todayInputValue());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.bookings
      .schedule(date)
      .then((data) => {
        if (active) setItems(data || []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, refreshTick]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Jadwal Ruangan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau seluruh agenda rapat yang terkonfirmasi berdasarkan tanggal.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="date"
              className="input-base"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <button type="button" onClick={() => onQuickBook()} className="btn-primary">
            <Plus className="h-4 w-4" />
            Booking
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Memuat jadwal ruangan...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Tidak ada rapat di tanggal ini"
          description="Semua ruang meeting masih kosong pada tanggal yang dipilih. Silakan buat reservasi."
          action={
            <button type="button" onClick={() => onQuickBook()} className="btn-primary">
              Buat Booking Baru
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4 sm:w-44 sm:shrink-0">
                <div
                  className="h-12 w-1.5 rounded-full"
                  style={{ backgroundColor: item.room_accent_color || '#4F46E5' }}
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {formatTime(item.start_time)} – {formatTime(item.end_time)}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {durationLabel(item.start_time, item.end_time)}
                  </p>
                </div>
              </div>

              <div className="min-w-0 flex-1 border-t border-slate-100 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                {item.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">{item.description}</p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {item.room_name} ({item.room_code})
                  </span>
                  <span>{item.room_floor}</span>
                  <span>Penyelenggara: {item.organizer_name}</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {item.attendees} peserta
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
