import { Link } from 'react-router-dom';
import KataLogo from '../common/KataLogo.jsx';

export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#060A14]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <KataLogo size="md" showTagline />
            <p className="max-w-md text-sm text-slate-400 leading-relaxed">
              KATA is a modern event discovery and ticket reservation platform engineered for real-time seat accuracy, instant confirmations, and effortless booking management.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/" className="hover:text-white transition">Home</Link></li>
              <li><Link to="/events" className="hover:text-white transition">Explore Events</Link></li>
              <li><Link to="/my-bookings" className="hover:text-white transition">My Bookings</Link></li>
              <li><Link to="/profile" className="hover:text-white transition">Account Profile</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">Access</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/login" className="hover:text-white transition">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Create Account</Link></li>
              <li><Link to="/admin" className="hover:text-white transition">Admin Console</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800/70 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} KATA. Discover Events. Book Experiences.</p>
          <p>Transactional PostgreSQL Seating · Secure HttpOnly Auth</p>
        </div>
      </div>
    </footer>
  );
}
