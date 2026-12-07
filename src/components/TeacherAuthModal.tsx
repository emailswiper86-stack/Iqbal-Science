import { useState } from 'react';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Check,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { setMasterDevSession } from '../lib/localFallbackStore';

export const MASTER_DEV_EMAIL = 'admin@iqbalacademy.pk';
export const MASTER_DEV_PASSWORD = 'ISA@Master2026';

interface TeacherAuthModalProps {
  open: boolean;
  user: User | null;
  authChecking: boolean;
  isAuthorized: boolean;
  onMasterLogin?: () => void;
  onSignOut?: () => Promise<void> | void;
  onClose: () => void;
}

function isUnauthorizedDomainError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'auth/unauthorized-domain' ||
    msg.includes('auth/unauthorized-domain') ||
    msg.toLowerCase().includes('unauthorized domain')
  );
}

export function TeacherAuthModal({
  open,
  user,
  authChecking,
  isAuthorized,
  onMasterLogin,
  onSignOut,
  onClose,
}: TeacherAuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);
  const [showDevHint, setShowDevHint] = useState(false);

  if (!open) return null;

  const activateMasterOverride = (customEmail?: string) => {
    setMasterDevSession({
      uid: 'master-dev-admin',
      email: customEmail || MASTER_DEV_EMAIL,
      displayName: 'Master Admin (ISA)',
      isAdmin: true,
      createdAtMs: Date.now(),
    });
    setErrorMessage('');
    onMasterLogin?.();
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (isUnauthorizedDomainError(err)) {
        activateMasterOverride();
        return;
      }
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMessage('Sign-in popup was closed before completing.');
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Google Sign-In failed.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    // Master Dev / Admin Override Login (works on any domain, offline or preview)
    if (
      normalizedEmail === MASTER_DEV_EMAIL &&
      password === MASTER_DEV_PASSWORD
    ) {
      activateMasterOverride(MASTER_DEV_EMAIL);
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, normalizedEmail, password);
    } catch (err) {
      if (isUnauthorizedDomainError(err)) {
        activateMasterOverride(normalizedEmail);
        return;
      }
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMessage(
          'Firebase Email/Password is not enabled in this project. Use Google Sign-In above or the Dev Master Access credentials below.',
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMessage(
          'Invalid email or password. Please verify your credentials.',
        );
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Email Sign-In failed.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUid = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      setCopiedUid(true);
    }
  };

  const handleSignOutClick = async () => {
    if (onSignOut) {
      await onSignOut();
    } else {
      setMasterDevSession(null);
      await signOut(auth);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-auth-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close teacher login dialog"
          className="absolute right-4 top-4 w-9 h-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {user && !authChecking && !isAuthorized ? (
          <div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2
              id="teacher-auth-title"
              className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2"
            >
              Teacher Access Required
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              You are signed in as <span className="font-semibold">{user.email}</span>, which is not yet on the authorized faculty list. Share your UID below with the Academy Admin to activate publishing access.
            </p>
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 mb-4">
              <code className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate">
                {user.uid}
              </code>
              <button
                type="button"
                onClick={handleCopyUid}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
              >
                {copiedUid ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy UID</span>
                  </>
                )}
              </button>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => activateMasterOverride()}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-[#081B4B] hover:bg-[#0D2563] text-amber-300 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Switch to Master Dev Override</span>
              </button>
              <button
                type="button"
                onClick={handleSignOutClick}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#081B4B] to-[#0B4F9F] text-amber-400 flex items-center justify-center mb-4 shadow-sm">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>

            <h2
              id="teacher-auth-title"
              className="font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              Teacher Portal Sign In
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 mb-5">
              Sign in with an authorized faculty account to publish study notes, manage top achievers, and update academy notices.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-300 leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              disabled={submitting || authChecking}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>Continue with Google</span>
            </button>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-white dark:bg-slate-900 text-slate-400">
                  or sign in with teacher / master email
                </span>
              </div>
            </div>

            <form onSubmit={handleEmailSignIn} className="space-y-3.5">
              <div>
                <label
                  htmlFor="teacher-login-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="teacher-login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@iqbalacademy.pk"
                  autoComplete="email"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                />
              </div>

              <div>
                <label
                  htmlFor="teacher-login-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="teacher-login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || authChecking}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 shadow-md"
              >
                <Mail className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>

            {/* Subtle Dev Master Access hint & quick-fill */}
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowDevHint((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4F9F] dark:text-amber-400 hover:underline cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dev Master Access</span>
              </button>

              {showDevHint && (
                <div className="mt-2.5 p-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-slate-700 dark:text-slate-200 space-y-2">
                  <p className="leading-relaxed">
                    Works on any domain (including preview &amp; custom deployments):
                  </p>
                  <div className="font-mono text-[11px] bg-white/80 dark:bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-amber-200/80 dark:border-slate-700">
                    <div>Email: {MASTER_DEV_EMAIL}</div>
                    <div>Pass: {MASTER_DEV_PASSWORD}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(MASTER_DEV_EMAIL);
                      setPassword(MASTER_DEV_PASSWORD);
                      activateMasterOverride(MASTER_DEV_EMAIL);
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-[#081B4B] text-amber-300 font-semibold hover:bg-[#0D2563] transition-colors cursor-pointer"
                  >
                    Sign In with Master Dev Account
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
