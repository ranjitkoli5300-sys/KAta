import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center">
      <span className="font-mono text-sm font-bold uppercase tracking-widest text-blue-400">
        404 · Page Not Found
      </span>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">
        This page isn&apos;t on the KATA stage
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        The event or route you requested could not be found. Return home to discover live experiences.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Link
          to="/events"
          className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
        >
          Explore Events
        </Link>
      </div>
    </div>
  );
}
