import { useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { ArrowLeft, Lock } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { ADMIN_EMAIL } from '../../context/AuthContext';
import type { Locale } from '../../i18n/config';

interface AdminLoginProps {
  locale: Locale;
}

/**
 * Ultra-lightweight Admin-only sign-in card (no guest registration or password reset flows).
 */
export default function AdminLogin({ locale }: AdminLoginProps) {
  const isVi = locale === 'vi';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const verifyAdminUser = async (userEmail: string | null | undefined) => {
    if (userEmail?.toLowerCase() === ADMIN_EMAIL) return true;
    await signOut(auth).catch(() => {});
    setError(
      isVi
        ? 'Từ chối truy cập: Chỉ tài khoản quản trị viên mới được phép đăng nhập.'
        : 'Access denied: Only the administrator account is allowed.',
    );
    return false;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
      setError(
        isVi
          ? 'Email không thuộc quyền quản trị.'
          : 'This email is not authorized for admin access.',
      );
      return;
    }
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await verifyAdminUser(cred.user.email);
    } catch {
      setError(isVi ? 'Sai mật khẩu hoặc lỗi đăng nhập.' : 'Invalid credentials or sign-in error.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await verifyAdminUser(cred.user.email);
    } catch {
      setError(isVi ? 'Không thể đăng nhập bằng Google.' : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#faf7f2] px-4 py-10 text-[#1c1917]">
      <div className="w-full max-w-sm rounded-2xl border border-[#e6dcc8] bg-white p-6 shadow-[0_12px_32px_rgba(28,25,23,0.06)]">
        <div className="mb-5 flex items-center justify-between">
          <a
            href={`/${locale}/`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716c] transition-colors hover:text-[#1c1917]"
          >
            <ArrowLeft size={14} />
            <span>{isVi ? 'Về phòng 3D' : 'Back to Room'}</span>
          </a>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#fff7ed] px-2.5 py-1 text-[11px] font-bold text-[#c2410c]">
            <Lock size={11} />
            ADMIN
          </span>
        </div>

        <h1 className="font-[var(--font-heading)] text-xl font-bold tracking-tight text-[#1c1917]">
          {isVi ? 'Đăng nhập Quản trị' : 'Admin Sign In'}
        </h1>
        <p className="mt-1 text-xs text-[#78716c]">
          {isVi ? 'Dành riêng cho chủ sở hữu hệ thống.' : 'Restricted to the site administrator.'}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#44403c]">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={ADMIN_EMAIL}
              className="w-full rounded-lg border border-[#d6cfc2] bg-[#faf7f2] px-3 py-2 text-sm text-[#1c1917] outline-none focus:border-[#ea580c] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#44403c]">
              {isVi ? 'Mật khẩu' : 'Password'}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#d6cfc2] bg-[#faf7f2] px-3 py-2 text-sm text-[#1c1917] outline-none focus:border-[#ea580c] focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#ea580c] px-4 py-2.5 font-[var(--font-heading)] text-sm font-bold text-white transition-colors hover:bg-[#c2410c] disabled:opacity-60"
          >
            {busy ? (isVi ? 'Đang xác thực...' : 'Signing in...') : isVi ? 'Đăng nhập' : 'Sign In'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-2 text-[11px] text-[#a8a29e]">
          <div className="h-px flex-1 bg-[#e6dcc8]" />
          <span>{isVi ? 'hoặc' : 'or'}</span>
          <div className="h-px flex-1 bg-[#e6dcc8]" />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#d6cfc2] bg-white px-4 py-2 text-xs font-semibold text-[#1c1917] transition-colors hover:bg-[#faf7f2] disabled:opacity-60"
        >
          <span>{isVi ? 'Tiếp tục với Google' : 'Continue with Google'}</span>
        </button>
      </div>
    </main>
  );
}
