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

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function Register() {
  const { requestRegistrationOtp, resendOtp, verifyOtp, loginWithGoogle } = useAuth();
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
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async ({ name, email, password }) => {
    setSubmitting(true);
    try {
      await requestRegistrationOtp({ name, email, password });
      setEmailForOtp(email.trim().toLowerCase());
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
      const user = await verifyOtp({ email: emailForOtp, purpose: 'REGISTER', otp });
      toast.success(`Welcome to KATA, ${user.name}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Verification failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setSubmitting(true);
    try {
      await resendOtp({ email: emailForOtp, purpose: 'REGISTER' });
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
      toast.success(`Welcome to KATA, ${user.name}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Google sign-up failed.'));
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-[#0D1426] p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <KataLogo size="lg" />
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-white">Create account</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Join KATA to discover events and book tickets seamlessly.
          </p>
        </div>

        {!otpSent ? (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Mehta"
              {...register('name')}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {errors.name && <p className="mt-1.5 text-xs text-rose-400">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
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

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              {...register('confirmPassword')}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {errors.confirmPassword && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-kata-glow hover:from-blue-500 hover:to-violet-500 active:scale-[0.99] transition disabled:opacity-60"
          >
            <span>{submitting ? 'Creating account...' : 'Register'}</span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-7 space-y-4">
            <p className="text-sm text-slate-300">
              Enter the 6-digit code sent to <strong className="text-white">{emailForOtp}</strong>.
            </p>
            <label htmlFor="register-otp" className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Email verification code
            </label>
            <input
              id="register-otp"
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
              {submitting ? 'Verifying...' : 'Verify email and create account'}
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
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="font-semibold text-blue-400 hover:text-blue-300">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
