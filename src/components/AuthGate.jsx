import { useState } from 'react';
import {
  Lock,
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
  Sun,
  Moon,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import { AuroraBackground } from './AuroraBackground';

export function AuthGate({
  theme,
  allowPublicSignup = true,
  onToggleTheme,
  onLogin,
  onRegister,
  onSendPasswordReset,
  onGuestContinue,
}) {
  const [mode, setMode] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const effectiveMode = allowPublicSignup ? mode : 'login';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setBusy(true);
    try {
      if (effectiveMode === 'login') {
        await onLogin(email, password);
      } else {
        await onRegister(email, password, displayName);
      }
    } catch (err) {
      const code = err?.code || '';
      if (code.includes('operation-not-allowed')) {
        setError(
          'Email/Password Authentication belum diaktifkan di Firebase Console. Aktifkan di Firebase Console → Build → Authentication → Sign-in method, atau klik "Lanjut Tanpa Login" di bawah.'
        );
      } else if (code.includes('invalid-credential') || code.includes('wrong-password')) {
        setError('Email atau kata sandi tidak sesuai.');
      } else if (code.includes('weak-password')) {
        setError('Kata sandi minimal 6 karakter.');
      } else if (code.includes('email-already-in-use')) {
        setError('Email sudah terdaftar. Silakan pindah ke tab Masuk Admin.');
      } else {
        setError(err?.message || 'Gagal autentikasi dengan Firebase.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfoMsg('');
    if (!email.trim()) {
      setError('Ketik alamat email Anda terlebih dahulu lalu klik Lupa kata sandi.');
      return;
    }
    setBusy(true);
    try {
      await onSendPasswordReset(email);
      setInfoMsg(`Tautan reset kata sandi telah dikirim ke ${email.trim()}. Periksa kotak masuk/spam Anda.`);
    } catch (err) {
      setError(err?.message || 'Gagal mengirim email reset kata sandi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6">
      <AuroraBackground />

      <button
        type="button"
        onClick={onToggleTheme}
        className="fixed top-5 right-5 z-20 flex items-center p-1 rounded-full glass-card cursor-pointer"
        aria-label="Ubah tema"
      >
        <span
          className={`flex items-center justify-center w-8 h-8 rounded-full ${
            theme === 'light'
              ? 'bg-emerald-900/10 text-emerald-900'
              : 'text-emerald-200/45'
          }`}
        >
          <Sun className="w-4 h-4" />
        </span>
        <span
          className={`flex items-center justify-center w-8 h-8 rounded-full ${
            theme === 'dark'
              ? 'bg-emerald-500/25 text-emerald-300'
              : 'text-emerald-900/45'
          }`}
        >
          <Moon className="w-4 h-4" />
        </span>
      </button>

      <div className="relative z-10 w-full max-w-md glass-card rounded-3xl p-7 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F2E26] border border-emerald-400/25 shadow-lg">
            <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
              <path
                d="M25 7C16.5 7 9.5 12 9.5 22C9.5 23.4 9.8 24.5 10.1 25.4C11.6 25.1 13.2 24.8 14.5 24.4C21.5 22.5 25 16 25 7Z"
                stroke="#6EE7B7"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="#10B981"
                fillOpacity="0.24"
              />
              <path
                d="M8.5 25.5C12.2 21.3 16.5 16.5 22 11.5"
                stroke="#A7F3D0"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-[#0F2F26] dark:text-white leading-none">
              Tahtagarden
            </h1>
            <p className="text-xs text-emerald-950/60 dark:text-emerald-200/65 mt-1">
              Portal IoT Penyiraman Otomatis • ESP32-C3
            </p>
          </div>
        </div>

        {/* Mode Tabs (only show Register tab when allowPublicSignup is enabled) */}
        {allowPublicSignup ? (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-emerald-950/[0.06] dark:bg-white/[0.05] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfoMsg('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                effectiveMode === 'login'
                  ? 'bg-[#0F2E26] text-white dark:bg-emerald-500 dark:text-[#06140F] shadow-xs'
                  : 'text-emerald-950/70 dark:text-emerald-100/70'
              }`}
            >
              Masuk Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setInfoMsg('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                effectiveMode === 'register'
                  ? 'bg-[#0F2E26] text-white dark:bg-emerald-500 dark:text-[#06140F] shadow-xs'
                  : 'text-emerald-950/70 dark:text-emerald-100/70'
              }`}
            >
              Daftar Admin Baru
            </button>
          </div>
        ) : (
          <div className="mb-5 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-900 dark:text-emerald-200">
            Pendaftaran mandiri dikunci oleh Admin. Masuk menggunakan akun yang telah didaftarkan.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {effectiveMode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75 mb-1.5">
                Nama Lengkap Admin
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700/60 dark:text-emerald-300/60" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="mis. Tahta Soraya"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-black/25 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white placeholder:text-emerald-950/35 dark:placeholder:text-emerald-200/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75 mb-1.5">
              Email Firebase Admin
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700/60 dark:text-emerald-300/60" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@tahtagarden.id"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-black/25 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white placeholder:text-emerald-950/35 dark:placeholder:text-emerald-200/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75">
                Kata Sandi
              </label>
              {effectiveMode === 'login' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  Lupa sandi?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700/60 dark:text-emerald-300/60" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-black/25 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white placeholder:text-emerald-950/35 dark:placeholder:text-emerald-200/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              {error}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F2E26] hover:bg-[#143D32] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06150F] text-sm font-semibold shadow-lg shadow-emerald-950/15 transition cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {busy
                ? 'Memverifikasi...'
                : effectiveMode === 'login'
                ? 'Masuk ke Dashboard'
                : 'Buat Akun Admin Pertama'}
            </span>
          </button>
        </form>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-emerald-950/10 dark:border-emerald-300/10" />
          </div>
          <div className="relative flex justify-center text-[11px]">
            <span className="px-2.5 bg-white/80 dark:bg-[#0d1c17] text-emerald-950/55 dark:text-emerald-200/55 rounded-full">
              atau untuk uji coba cepat
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onGuestContinue}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-emerald-800/20 dark:border-emerald-400/25 bg-emerald-500/[0.08] hover:bg-emerald-500/[0.15] text-[#0F2F26] dark:text-emerald-200 text-xs font-semibold transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Lanjut Tanpa Login (Firebase Test Mode)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <p className="mt-4 text-[11px] text-center text-emerald-950/50 dark:text-emerald-200/45 leading-relaxed">
          Terhubung ke proyek <span className="font-mono-num">tahtagarden-iot</span> (Asia Southeast).
        </p>
      </div>
    </div>
  );
}
