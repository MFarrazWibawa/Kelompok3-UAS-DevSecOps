import { useEffect, useState } from 'react';
import { Calendar, Clock, Users, AlertCircle } from 'lucide-react';
import { Modal } from './UI';
import { api } from '../services/api';
import { todayInputValue, toIsoWithLocalDate } from '../utils/format';

export function BookingModal({ open, onClose, rooms, initialRoom, onSuccess }) {
  const availableRooms = rooms.filter((r) => r.status === 'available');
  const [roomId, setRoomId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayInputValue());
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [attendees, setAttendees] = useState(4);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setTitle('');
      setDescription('');
      setDate(todayInputValue());
      setStartTime('10:00');
      setEndTime('11:00');
      setRoomId(initialRoom?.id || availableRooms[0]?.id || '');
      setAttendees(Math.min(4, initialRoom?.capacity || availableRooms[0]?.capacity || 4));
    }
  }, [open, initialRoom]);

  const selectedRoom = rooms.find((r) => r.id === roomId);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!roomId) {
      setError('Silakan pilih ruang meeting terlebih dahulu.');
      return;
    }

    const startIso = toIsoWithLocalDate(date, startTime);
    const endIso = toIsoWithLocalDate(date, endTime);
    if (new Date(endIso) <= new Date(startIso)) {
      setError('Waktu selesai harus lebih akhir daripada waktu mulai.');
      return;
    }

    setSubmitting(true);
    try {
      await api.bookings.create({
        room_id: roomId,
        title,
        description,
        start_time: startIso,
        end_time: endIso,
        attendees: Number(attendees),
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buat Reservasi Ruang"
      subtitle="Sistem otomatis memvalidasi ketersediaan jadwal & kapasitas."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Ruang Meeting
          </label>
          <select
            className="input-base"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            required
          >
            {availableRooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.code}) — {r.floor} · Maks {r.capacity} orang
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Judul Rapat
          </label>
          <input
            type="text"
            className="input-base"
            placeholder="Contoh: Sprint Review Pipeline CI/CD"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={3}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <Calendar className="h-3.5 w-3.5" /> Tanggal
            </label>
            <input
              type="date"
              className="input-base"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <Clock className="h-3.5 w-3.5" /> Mulai
            </label>
            <input
              type="time"
              className="input-base"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <Clock className="h-3.5 w-3.5" /> Selesai
            </label>
            <input
              type="time"
              className="input-base"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Jumlah Peserta
            </span>
            {selectedRoom && (
              <span className="font-medium normal-case text-slate-400">
                Maksimal {selectedRoom.capacity} orang
              </span>
            )}
          </label>
          <input
            type="number"
            min={1}
            max={selectedRoom?.capacity || 500}
            className="input-base"
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Agenda / Catatan (Opsional)
          </label>
          <textarea
            rows={3}
            className="input-base resize-none"
            placeholder="Tambahkan ringkasan agenda atau kebutuhan teknis..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Batal
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Memproses...' : 'Konfirmasi Booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
