import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import KataLogo from '../components/common/KataLogo.jsx';
import GoogleAuthButton from '../components/common/GoogleAuthButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../services/api.js';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function Login() {
  const { requestLoginOtp, resendOtp, verifyOtp, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [emailForOtp, setEmailForOtp] = useState('');
  const [otp, setOtp] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await requestLoginOtp(values);
      setEmailForOtp(values.email.trim().toLowerCase());
      setOtpSent(true);
      toast.success('Verification code sent to your email.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not send verification code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const user = await verifyOtp({ email: emailForOtp, purpose: 'LOGIN', otp });
      toast.success(`Welcome back to KATA, ${user.name}!`);
      navigate(user.role === 'ADMIN' && redirectTo === '/' ? '/admin' : redirectTo, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Verification failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setSubmitting(true);
    try {
      await resendOtp({ email: emailForOtp, purpose: 'LOGIN' });
      toast.success('A new verification code was sent.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not resend verification code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    try {
      const user = await loginWithGoogle(credential);
      toast.success(`Signed in with Google as ${user.name}`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Google sign-in failed.'));
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-[#0D1426] p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <KataLogo size="lg" />
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-white">Welcome back</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Sign in to access your KATA tickets and bookings.
          </p>
        </div>

        {!otpSent ? (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                {...register('password')}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 pr-11 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1.5 text-xs text-rose-400">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-kata-glow hover:from-blue-500 hover:to-violet-500 active:scale-[0.99] transition disabled:opacity-60"
          >
            <span>{submitting ? 'Signing in...' : 'Login'}</span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-7 space-y-4">
            <p className="text-sm text-slate-300">
              Enter the 6-digit code sent to <strong className="text-white">{emailForOtp}</strong>.
            </p>
            <label htmlFor="login-otp" className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Email verification code
            </label>
            <input
              id="login-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-3 text-center text-lg tracking-[0.5em] text-white"
            />
            <p className="text-xs text-slate-400">The code expires in 10 minutes.</p>
            <button
              type="submit"
              disabled={submitting || otp.length !== 6}
              className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? 'Verifying...' : 'Verify code and sign in'}
            </button>
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={submitting}
              className="w-full text-sm font-semibold text-blue-400 hover:text-blue-300 disabled:opacity-60"
            >
              Resend code
            </button>
          </form>
        )}

        {!otpSent && <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">OR</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>}

        {!otpSent && <GoogleAuthButton onCredential={handleGoogleCredential} disabled={submitting} />}

        <p className="mt-6 text-center text-sm text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" state={location.state} className="font-semibold text-blue-400 hover:text-blue-300">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
