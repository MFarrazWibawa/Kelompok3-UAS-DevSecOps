import { useState } from 'react';
import { Building2, ShieldCheck, CalendarCheck2, Activity, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Engineering',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result =
        mode === 'login'
          ? await api.auth.login({ email: form.email, password: form.password })
          : await api.auth.register(form);
      onAuthSuccess(result.token, result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role) {
    setMode('login');
    setError('');
    if (role === 'admin') {
      setForm((prev) => ({ ...prev, email: 'admin@meetspace.id', password: 'Admin@12345' }));
    } else {
      setForm((prev) => ({ ...prev, email: 'budi@meetspace.id', password: 'User@12345' }));
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Brand Showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:col-span-5 lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-lg shadow-brand-600/30">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">MeetSpace</p>
            <p className="text-xs text-slate-400">NuTech Digital Workspace</p>
          </div>
        </div>

        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            DevOpsSec Integrated Capstone System
          </div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Kelola ruang meeting tanpa bentrok jadwal.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Platform reservasi ruang rapat terpusat dengan validasi konflik real-time,
            autentikasi JWT berbasis peran, serta observability Prometheus & ELK Stack.
          </p>

          <div className="grid gap-3 pt-2">
            {[
              { icon: CalendarCheck2, text: 'Anti double-booking & validasi kapasitas otomatis' },
              { icon: ShieldCheck, text: 'Role-Based Access Control (Admin & Karyawan)' },
              { icon: Activity, text: 'Health check, Prometheus metrics & JSON logging' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="h-4 w-4 text-indigo-300" />
                </div>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs text-slate-400">
          © 2026 NuTech Digital · STT Terpadu Nurul Fikri
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900">MeetSpace</p>
              <p className="text-xs text-slate-500">Sistem Booking Room Meeting</p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-card">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {mode === 'login' ? 'Masuk ke MeetSpace' : 'Buat Akun Baru'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {mode === 'login'
                  ? 'Akses jadwal dan kelola reservasi ruang rapat Anda.'
                  : 'Daftar untuk mulai memesan ruang meeting kantor.'}
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Daftar
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      className="input-base"
                      placeholder="Rina Wijaya"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Divisi / Departemen
                    </label>
                    <input
                      type="text"
                      className="input-base"
                      placeholder="Product Engineering"
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Email Kantor
                </label>
                <input
                  type="email"
                  className="input-base"
                  placeholder="nama@meetspace.id"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Password
                </label>
                <input
                  type="password"
                  className="input-base"
                  placeholder="Minimal 8 karakter, huruf besar & angka"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk Sekarang'
                    : 'Buat Akun'}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="mb-2.5 text-center text-xs font-medium text-slate-500">
                Akun Demo (Klik untuk mengisi cepat)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <p className="text-xs font-semibold text-slate-800">Admin</p>
                  <p className="truncate text-[11px] text-slate-500">admin@meetspace.id</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('user')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <p className="text-xs font-semibold text-slate-800">Karyawan</p>
                  <p className="truncate text-[11px] text-slate-500">budi@meetspace.id</p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
