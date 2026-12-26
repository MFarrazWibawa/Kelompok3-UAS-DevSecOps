import { useMemo, useState } from 'react';
import { Search, Users, MapPin, Plus, Sparkles, DoorOpen } from 'lucide-react';
import { StatusBadge, EmptyState } from '../components/UI';

export function RoomsPage({ rooms, onBookRoom }) {
  const [search, setSearch] = useState('');
  const [floor, setFloor] = useState('');
  const [minCapacity, setMinCapacity] = useState('');

  const floors = useMemo(
    () => Array.from(new Set(rooms.map((r) => r.floor))).sort(),
    [rooms]
  );

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        room.name.toLowerCase().includes(q) ||
        room.code.toLowerCase().includes(q) ||
        room.facilities?.some((f) => f.toLowerCase().includes(q));
      const matchesFloor = !floor || room.floor === floor;
      const matchesCap = !minCapacity || room.capacity >= Number(minCapacity);
      return matchesSearch && matchesFloor && matchesCap;
    });
  }, [rooms, search, floor, minCapacity]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Ruang Meeting</h1>
          <p className="mt-1 text-sm text-slate-500">
            Pilih ruangan sesuai kapasitas, lokasi lantai, dan fasilitas yang dibutuhkan.
          </p>
        </div>
        <button type="button" onClick={() => onBookRoom()} className="btn-primary">
          <Plus className="h-4 w-4" />
          Booking Cepat
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft md:grid-cols-12">
        <div className="relative md:col-span-6">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="input-base pl-10"
            placeholder="Cari nama ruang, kode, atau fasilitas (mis. Projector)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="md:col-span-3">
          <select className="input-base" value={floor} onChange={(e) => setFloor(e.target.value)}>
            <option value="">Semua Lantai</option>
            {floors.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            className="input-base"
            value={minCapacity}
            onChange={(e) => setMinCapacity(e.target.value)}
          >
            <option value="">Semua Kapasitas</option>
            <option value="4">Minimal 4 orang</option>
            <option value="8">Minimal 8 orang</option>
            <option value="12">Minimal 12 orang</option>
            <option value="20">Minimal 20 orang</option>
          </select>
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title="Ruang tidak ditemukan"
          description="Ubah kata kunci pencarian atau filter kapasitas untuk melihat ruangan lain."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room) => {
            const effectiveStatus =
              room.status === 'maintenance'
                ? 'maintenance'
                : room.is_occupied_now
                  ? 'occupied'
                  : 'available';

            return (
              <article
                key={room.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card"
              >
                <div
                  className="h-2 w-full"
                  style={{ backgroundColor: room.accent_color || '#4F46E5' }}
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        {room.code}
                      </span>
                      <h3 className="mt-0.5 text-base font-bold text-slate-900">{room.name}</h3>
                    </div>
                    <StatusBadge status={effectiveStatus} />
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-sm text-slate-500">
                    {room.description || 'Ruang rapat modern siap pakai untuk kebutuhan tim.'}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {room.floor}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      Maks {room.capacity} orang
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(room.facilities || []).map((fac) => (
                      <span
                        key={fac}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600"
                      >
                        <Sparkles className="h-3 w-3 text-slate-400" />
                        {fac}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-xs text-slate-500">
                      {room.bookings_today || 0} agenda hari ini
                    </span>
                    <button
                      type="button"
                      disabled={room.status === 'maintenance'}
                      onClick={() => onBookRoom(room)}
                      className="btn-primary px-3.5 py-2 text-xs"
                    >
                      {room.status === 'maintenance' ? 'Tidak Tersedia' : 'Pesan Ruang'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
