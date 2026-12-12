import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ENV } from '../../utils/env.ts';

function GoogleGLogo() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

interface GoogleAuthButtonProps {
  onCredential: (credential: string) => Promise<void>;
  disabled?: boolean;
}

export default function GoogleAuthButton({ onCredential, disabled = false }: GoogleAuthButtonProps) {
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const [gisReady, setGisReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const clientId = ENV.GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return undefined;

    let cancelled = false;
    const initGis = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              toast.error('Google sign-in did not return a credential.');
              return;
            }
            setLoading(true);
            try {
              await onCredential(response.credential);
            } finally {
              if (!cancelled) setLoading(false);
            }
          },
        });
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          text: 'continue_with',
          shape: 'rectangular',
          width: googleBtnRef.current.offsetWidth || 360,
        });
        setGisReady(true);
        return true;
      } catch {
        return false;
      }
    };

    if (!initGis()) {
      const interval = setInterval(() => {
        if (initGis()) clearInterval(interval);
      }, 300);
      return () => {
        cancelled = true;
        clearInterval(interval);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [clientId, onCredential]);

  const handleFallbackClick = () => {
    if (!clientId) {
      toast.error(
        'Google Sign-In requires VITE_GOOGLE_CLIENT_ID in frontend/.env. Please configure your Google OAuth Client ID.'
      );
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      toast.error('Google Identity Services script is still loading. Please try again in a moment.');
    }
  };

  return (
    <div className="w-full space-y-2">
      {clientId && <div ref={googleBtnRef} className={gisReady ? 'w-full flex justify-center' : 'hidden'} />}

      {(!clientId || !gisReady) && (
        <button
          type="button"
          onClick={handleFallbackClick}
          disabled={disabled || loading}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-3 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 border border-slate-200 shadow-sm hover:bg-slate-50 active:scale-[0.99] transition disabled:opacity-60"
        >
          <GoogleGLogo />
          <span>{loading ? 'Signing in with Google...' : 'Continue with Google'}</span>
        </button>
      )}
    </div>
  );
}
