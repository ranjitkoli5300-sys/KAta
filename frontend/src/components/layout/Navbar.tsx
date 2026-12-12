import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Ticket,
  User,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  CalendarCog,
} from 'lucide-react';
import { toast } from 'sonner';
import KataLogo from '../common/KataLogo.tsx';
import { useAuth } from '../../context/AuthContext.tsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: globalThis.MouseEvent) => {
      if (dropdownRef.current && e.target instanceof Node && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    toast.success('Signed out of KATA');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-white bg-white/10' : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070B16]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <KataLogo size="md" />

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Explore Events
          </NavLink>
          {user && (
            <NavLink to="/my-bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <>
              <NavLink to="/admin" end className={navLinkClass}>
                Admin Dashboard
              </NavLink>
              <NavLink to="/admin/events" className={navLinkClass}>
                Manage Events
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {!user ? (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/5 transition whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-kata-glow transition active:scale-[0.98] whitespace-nowrap"
              >
                Register
              </Link>
            </>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-sm font-medium text-white hover:border-slate-600 transition"
              >
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="h-7 w-7 rounded-full object-cover border border-slate-700"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-xs font-bold text-white">
                    {user.name?.charAt(0).toUpperCase() || 'K'}
                  </span>
                )}
                <span className="max-w-[130px] truncate">{user.name}</span>
                {user.role === 'ADMIN' && (
                  <span className="rounded-md bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300 border border-violet-500/30">
                    Admin
                  </span>
                )}
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-800 bg-[#0D1426] p-1.5 shadow-2xl"
                >
                  <div className="px-3 py-2 border-b border-slate-800/80 mb-1">
                    <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                    <p className="text-xs text-slate-400 truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setDropdownOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5 hover:text-white"
                  >
                    <User className="h-4 w-4 text-blue-400" />
                    Profile
                  </Link>
                  <Link
                    to="/my-bookings"
                    onClick={() => setDropdownOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5 hover:text-white"
                  >
                    <Ticket className="h-4 w-4 text-violet-400" />
                    My Bookings
                  </Link>
                  {user.role === 'ADMIN' && (
                    <>
                      <Link
                        to="/admin"
                        onClick={() => setDropdownOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5 hover:text-white"
                      >
                        <LayoutDashboard className="h-4 w-4 text-blue-400" />
                        Admin Dashboard
                      </Link>
                      <Link
                        to="/admin/events"
                        onClick={() => setDropdownOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5 hover:text-white"
                      >
                        <CalendarCog className="h-4 w-4 text-violet-400" />
                        Manage Events
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    role="menuitem"
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 text-slate-200 hover:bg-white/5"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800/80 bg-[#090E1C] px-4 py-4 space-y-2">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/5">
            Home
          </Link>
          <Link to="/events" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/5">
            Explore Events
          </Link>
          {user && (
            <>
              <Link to="/my-bookings" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/5">
                My Bookings
              </Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/5">
                Profile
              </Link>
            </>
          )}
          {user?.role === 'ADMIN' && (
            <>
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-violet-300 hover:bg-white/5">
                Admin Dashboard
              </Link>
              <Link to="/admin/events" onClick={() => setMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-violet-300 hover:bg-white/5">
                Manage Events
              </Link>
            </>
          )}
          <div className="pt-2 border-t border-slate-800 flex flex-col gap-2">
            {!user ? (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="w-full text-center py-2.5 rounded-xl border border-slate-700 text-sm font-semibold text-white">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="w-full text-center py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-sm font-semibold text-white">
                  Register
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-rose-300 hover:bg-rose-500/10"
              >
                Logout ({user.name})
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
