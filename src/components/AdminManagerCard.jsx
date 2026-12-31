import { useState } from 'react';
import {
  Users,
  UserPlus,
  Mail,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  Ban,
} from 'lucide-react';

const ROLE_LABELS = {
  super_admin: { label: 'Super Admin', badge: 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  admin: { label: 'Admin', badge: 'bg-teal-500/16 text-teal-700 dark:text-teal-300 border-teal-500/30' },
  operator: { label: 'Operator', badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/30' },
};

function generateStrongPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#';
  const arr = new Uint32Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

export function AdminManagerCard({
  admins = {},
  allowPublicSignup = true,
  currentUser,
  onCreateAdmin,
  onUpdateAdmin,
  onRemoveAdmin,
  onSendPasswordReset,
  onTogglePublicSignup,
  onNotify,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [showPass, setShowPass] = useState(false);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const adminList = Object.entries(admins || {})
    .map(([uid, item]) => ({ uid, ...item }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

  const activeCount = adminList.filter((a) => a.active !== false).length;

  const handleCreate = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setCreating(true);
    try {
      await onCreateAdmin({ name, email, password, role });
      onNotify(`User admin "${name || email}" berhasil dibuat di Firebase Authentication!`);
      setName('');
      setEmail('');
      setPassword('');
      setRole('admin');
    } catch (err) {
      const code = err?.code || '';
      if (code.includes('operation-not-allowed')) {
        setErrorMsg(
          'Email/Password Authentication belum diaktifkan di Firebase Console. Aktifkan dulu di Firebase Console → Build → Authentication → Sign-in method → Email/Password.'
        );
      } else if (code.includes('email-already-in-use')) {
        setErrorMsg(
          'Email tersebut sudah terdaftar di Firebase Authentication. Gunakan email lain atau kirim Reset Sandi.'
        );
      } else if (code.includes('weak-password')) {
        setErrorMsg('Kata sandi terlalu lemah (minimal 6 karakter).');
      } else if (code.includes('invalid-email')) {
        setErrorMsg('Format alamat email tidak valid.');
      } else {
        setErrorMsg(err?.message || 'Gagal menambahkan user admin.');
      }
    } finally {
      setCreating(false);
    }
  };

  const currentHost =
    typeof window !== 'undefined' && window.location.hostname && window.location.hostname !== 'localhost'
      ? window.location.hostname
      : '<username>.github.io';

  return (
    <section className="xl:col-span-12 glass-card rounded-[24px] p-6 space-y-5">
      {/* Header + Public Signup Lock */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
                Manajemen User Admin (Firebase Auth)
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold font-mono-num bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                {activeCount} Admin Aktif
              </span>
            </div>
            <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60 mt-0.5">
              Tambahkan akun admin baru tanpa mengeluarkan sesi Anda, atur peran, atau kirim email reset sandi.
            </p>
          </div>
        </div>

        {/* Public Signup Toggle */}
        <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-emerald-950/[0.04] dark:bg-white/[0.04] border border-emerald-950/10 dark:border-emerald-300/12">
          <div className="text-xs">
            <p className="font-semibold text-[#0F2F26] dark:text-emerald-50">
              Pendaftaran Mandiri
            </p>
            <p className="text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
              {allowPublicSignup ? 'Terbuka di layar login' : 'Terkunci (hanya lewat Admin)'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={allowPublicSignup}
            onClick={async () => {
              await onTogglePublicSignup(!allowPublicSignup);
              onNotify(
                !allowPublicSignup
                  ? 'Tab pendaftaran mandiri dibuka di halaman login.'
                  : 'Pendaftaran publik dikunci — orang lain tidak bisa mendaftar sendiri.'
              );
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
              allowPublicSignup
                ? 'bg-emerald-500'
                : 'bg-emerald-950/20 dark:bg-white/20'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                allowPublicSignup ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 2-Column Body: Left = Add New Admin Form, Right = Existing Admin List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Add Admin Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 rounded-2xl p-5 bg-emerald-950/[0.04] dark:bg-black/25 border border-emerald-950/10 dark:border-emerald-300/12 space-y-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2F26] dark:text-emerald-100">
            <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Tambah User Admin Baru</span>
          </div>

          <div>
            <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Tahta Soraya"
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div>
            <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
              Email Login
            </label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-800/50 dark:text-emerald-200/50" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin2@smartgreen.id"
                className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] text-emerald-950/65 dark:text-emerald-200/65">
                Kata Sandi Awal (min. 6 karakter)
              </label>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateStrongPassword());
                  setShowPass(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                Buat Sandi Acak
              </button>
            </div>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-800/50 dark:text-emerald-200/50" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full pl-9 pr-9 py-2 rounded-xl text-xs font-mono-num bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-900/50 dark:text-emerald-200/50 cursor-pointer"
                aria-label="Tampilkan sandi"
              >
                {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
              Peran Akses
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-[#0b1914] border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="super_admin">Super Admin — Akses Penuh &amp; Kelola User</option>
              <option value="admin">Admin — Kontrol Pompa, Wi-Fi &amp; OTA</option>
              <option value="operator">Operator — Monitoring &amp; Kontrol Harian</option>
            </select>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F2E26] hover:bg-[#154034] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06140F] text-xs font-semibold shadow-md transition cursor-pointer disabled:opacity-55"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{creating ? 'Mendaftarkan ke Firebase...' : 'Tambahkan User Admin'}</span>
          </button>
        </form>

        {/* Registered Admins List */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-emerald-950/50 dark:text-emerald-200/50 px-1">
              <span>Daftar Admin Terdaftar ({adminList.length})</span>
              <span>Peran &amp; Tindakan</span>
            </div>

            {adminList.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-emerald-950/15 dark:border-emerald-300/15 text-center space-y-1.5">
                <ShieldCheck className="w-6 h-6 mx-auto text-emerald-600/70 dark:text-emerald-400/70" />
                <p className="text-xs font-semibold text-[#0F2F26] dark:text-emerald-100">
                  Belum ada user admin tercatat
                </p>
                <p className="text-[11px] text-emerald-950/55 dark:text-emerald-200/55 max-w-md mx-auto leading-relaxed">
                  Gunakan form di sebelah kiri untuk menambahkan admin pertama Anda, atau daftar
                  lewat halaman Login setelah mengaktifkan <strong>Email/Password</strong> di
                  Firebase Console.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {adminList.map((adm) => {
                  const isSelf = currentUser?.uid === adm.uid;
                  const isActive = adm.active !== false;
                  const roleMeta = ROLE_LABELS[adm.role] || ROLE_LABELS.admin;
                  const initials = (adm.name || adm.email || 'AD')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <div
                      key={adm.uid}
                      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl border transition ${
                        isActive
                          ? 'bg-emerald-950/[0.03] dark:bg-white/[0.04] border-emerald-950/10 dark:border-emerald-300/12'
                          : 'bg-rose-500/[0.05] border-rose-500/20 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#0F2E26] dark:bg-emerald-500/20 border border-emerald-400/25 text-emerald-100 dark:text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-[#0F2F26] dark:text-white truncate">
                              {adm.name || 'Admin'}
                            </span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                                Anda
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${roleMeta.badge}`}
                            >
                              {roleMeta.label}
                            </span>
                            {!isActive && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-300">
                                Nonaktif
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono-num text-emerald-950/60 dark:text-emerald-200/60 truncate">
                            {adm.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          aria-label={`Ubah peran ${adm.email}`}
                          value={adm.role || 'admin'}
                          disabled={isSelf}
                          onChange={async (e) => {
                            await onUpdateAdmin(adm.uid, { role: e.target.value });
                            onNotify(`Peran ${adm.name || adm.email} diubah.`);
                          }}
                          className="px-2 py-1 rounded-lg text-[11px] bg-white/80 dark:bg-[#0b1914] border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-emerald-100 disabled:opacity-50"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="admin">Admin</option>
                          <option value="operator">Operator</option>
                        </select>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateAdmin(adm.uid, { active: !isActive });
                              onNotify(
                                !isActive
                                  ? `Akses ${adm.email} diaktifkan kembali.`
                                  : `Akses ${adm.email} dinonaktifkan.`
                              );
                            }}
                            title={isActive ? 'Nonaktifkan akses' : 'Aktifkan akses'}
                            className={`p-1.5 rounded-lg cursor-pointer transition ${
                              isActive
                                ? 'text-amber-600 dark:text-amber-300 hover:bg-amber-500/15'
                                : 'text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15'
                            }`}
                          >
                            {isActive ? (
                              <Ban className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await onSendPasswordReset(adm.email);
                              onNotify(`Tautan reset kata sandi dikirim ke ${adm.email}.`);
                            } catch (err) {
                              onNotify(err?.message || 'Gagal mengirim email reset sandi.', 'error');
                            }
                          }}
                          title="Kirim email reset sandi"
                          className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 cursor-pointer transition"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await onRemoveAdmin(adm.uid, adm.email);
                                onNotify(`Admin ${adm.email} dihapus dari daftar.`);
                              } catch (err) {
                                onNotify(err?.message || 'Gagal menghapus admin.', 'error');
                              }
                            }}
                            title="Hapus dari daftar admin"
                            className="p-1.5 rounded-lg text-rose-600/80 dark:text-rose-300/80 hover:bg-rose-500/15 cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl p-3.5 bg-emerald-500/[0.08] border border-emerald-500/20 flex items-start gap-2.5 text-[11px] text-emerald-950/75 dark:text-emerald-200/80 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Keamanan Sandi:</strong> Kata sandi dikelola langsung secara terenkripsi oleh{' '}
              <strong>Firebase Authentication</strong> (tidak pernah disimpan di database). Pastikan
              metode <strong>Email/Password</strong> sudah aktif di Firebase Console dan domain{' '}
              <code className="font-mono-num">{currentHost}</code> terdaftar di{' '}
              <em>Authorized domains</em>.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
