import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  LayoutDashboard,
  DoorOpen,
  Calendar,
  CalendarCheck,
  Shield,
  LogOut,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  api,
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  setStoredSession,
} from './services/api';
import { getInitials } from './utils/format';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { RoomsPage } from './pages/RoomsPage';
import { SchedulePage } from './pages/SchedulePage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { AdminPage } from './pages/AdminPage';
import { BookingModal } from './components/BookingModal';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [rooms, setRooms] = useState([]);
  const [summary, setSummary] = useState(null);
  const [health, setHealth] = useState({ status: 'checking', version: '1.0.0' });
  const [refreshTick, setRefreshTick] = useState(0);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingRoom, setBookingRoom] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!token) return;
    try {
      const [roomsData, summaryData] = await Promise.all([
        api.rooms.list(),
        api.bookings.summary(),
      ]);
      setRooms(roomsData || []);
      setSummary(summaryData || null);
    } catch (err) {
      if (err.status === 401) {
        clearStoredSession();
        setToken(null);
        setUser(null);
      }
    }
  }, [token]);

  useEffect(() => {
    api.health()
      .then((h) => setHealth({ status: h.status, version: h.version }))
      .catch(() => setHealth({ status: 'offline', version: '-' }));
  }, [refreshTick]);

  useEffect(() => {
    if (token) {
      loadWorkspaceData();
    }
  }, [token, refreshTick, loadWorkspaceData]);

  function handleAuthSuccess(newToken, newUser) {
    setStoredSession(newToken, newUser);
    setToken(newToken);
    setUser(newUser);
    setActiveTab('dashboard');
  }

  function handleLogout() {
    clearStoredSession();
    setToken(null);
    setUser(null);
    setRooms([]);
    setSummary(null);
  }

  function openQuickBook(room = null) {
    setBookingRoom(room);
    setBookingModalOpen(true);
  }

  function handleDataChanged(message) {
    setRefreshTick((t) => t + 1);
    if (message) showToast(message);
  }

  if (!token || !user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'rooms', label: 'Ruang Meeting', icon: DoorOpen },
    { id: 'schedule', label: 'Jadwal Harian', icon: Calendar },
    { id: 'bookings', label: 'Reservasi Saya', icon: CalendarCheck },
    ...(user.role === 'admin' ? [{ id: 'admin', label: 'Admin Ruang', icon: Shield }] : []),
  ];

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200/80 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">MeetSpace</p>
              <p className="text-[11px] text-slate-500">Booking System</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4 space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <span
                className={`h-2 w-2 rounded-full ${
                  health.status === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              API {health.status === 'healthy' ? 'Healthy' : health.status}
            </span>
            <span className="font-mono text-slate-400">v{health.version}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500 capitalize">
                {user.role} · {user.department}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-900">MeetSpace</span>
          </div>
          <span className="text-xs font-medium text-slate-500">{user.name}</span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-5 sm:p-8">
          {activeTab === 'dashboard' && (
            <DashboardPage
              user={user}
              summary={summary}
              rooms={rooms}
              onQuickBook={openQuickBook}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'rooms' && (
            <RoomsPage rooms={rooms} onBookRoom={openQuickBook} />
          )}
          {activeTab === 'schedule' && (
            <SchedulePage onQuickBook={openQuickBook} refreshTick={refreshTick} />
          )}
          {activeTab === 'bookings' && (
            <MyBookingsPage
              user={user}
              onQuickBook={openQuickBook}
              refreshTick={refreshTick}
              onChanged={() => handleDataChanged('Status reservasi berhasil diperbarui')}
            />
          )}
          {activeTab === 'admin' && user.role === 'admin' && (
            <AdminPage
              rooms={rooms}
              onChanged={() => handleDataChanged('Data ruang meeting berhasil disimpan')}
            />
          )}
        </main>
      </div>

      <BookingModal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        rooms={rooms}
        initialRoom={bookingRoom}
        onSuccess={() => handleDataChanged('Reservasi ruang meeting berhasil dikonfirmasi!')}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
