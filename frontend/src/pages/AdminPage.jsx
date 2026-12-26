import { useState } from 'react';
import { Plus, Pencil, Trash2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { Modal, StatusBadge } from '../components/UI';

const EMPTY_FORM = {
  name: '',
  code: '',
  floor: 'Lantai 2',
  capacity: 10,
  description: '',
  facilitiesText: 'Smart TV 4K, Whiteboard, AC',
  accent_color: '#4F46E5',
  status: 'available',
};

export function AdminPage({ rooms, onChanged }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  }

  function openEdit(room) {
    setEditing(room);
    setForm({
      name: room.name,
      code: room.code,
      floor: room.floor,
      capacity: room.capacity,
      description: room.description || '',
      facilitiesText: (room.facilities || []).join(', '),
      accent_color: room.accent_color || '#4F46E5',
      status: room.status,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      name: form.name,
      code: form.code,
      floor: form.floor,
      capacity: Number(form.capacity),
      description: form.description,
      facilities: form.facilitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      accent_color: form.accent_color,
      status: form.status,
    };

    try {
      if (editing) {
        await api.rooms.update(editing.id, payload);
      } else {
        await api.rooms.create(payload);
      }
      setModalOpen(false);
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(room) {
    const ok = window.confirm(
      `Hapus ruangan "${room.name}"? Semua booking terkait ruangan ini akan ikut terhapus.`
    );
    if (!ok) return;
    try {
      await api.rooms.remove(room.id);
      onChanged?.();
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manajemen Ruang</h1>
          <p className="mt-1 text-sm text-slate-500">
            Panel administrator untuk menambah, memperbarui, atau menonaktifkan ruang meeting.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Tambah Ruang
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Ruang</th>
                <th className="px-5 py-3.5">Kode</th>
                <th className="px-5 py-3.5">Lantai</th>
                <th className="px-5 py-3.5">Kapasitas</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((room) => (
                <tr key={room.id} className="transition hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: room.accent_color || '#4F46E5' }}
                      />
                      <div>
                        <p className="font-semibold text-slate-900">{room.name}</p>
                        <p className="text-xs text-slate-500">
                          {(room.facilities || []).slice(0, 3).join(' · ') || 'Standar'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-600">
                    {room.code}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{room.floor}</td>
                  <td className="px-5 py-4 text-slate-600">{room.capacity} orang</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={room.status} />
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(room)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(room)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Ruang Meeting' : 'Tambah Ruang Baru'}
        subtitle="Perubahan langsung tersimpan ke PostgreSQL."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nama Ruang
              </label>
              <input
                type="text"
                className="input-base"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Kode
              </label>
              <input
                type="text"
                className="input-base uppercase"
                placeholder="MR-305"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Lantai
              </label>
              <input
                type="text"
                className="input-base"
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Kapasitas
              </label>
              <input
                type="number"
                min={1}
                max={500}
                className="input-base"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Status
              </label>
              <select
                className="input-base"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="available">Tersedia</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Fasilitas (pisahkan dengan koma)
            </label>
            <input
              type="text"
              className="input-base"
              value={form.facilitiesText}
              onChange={(e) => setForm({ ...form, facilitiesText: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Deskripsi
            </label>
            <textarea
              rows={2}
              className="input-base resize-none"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Warna Aksen
            </label>
            <input
              type="color"
              className="h-10 w-20 cursor-pointer rounded-lg border border-slate-200 p-1"
              value={form.accent_color}
              onChange={(e) => setForm({ ...form, accent_color: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Menyimpan...' : 'Simpan Ruang'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
