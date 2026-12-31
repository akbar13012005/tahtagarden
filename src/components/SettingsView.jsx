import { useState } from 'react';
import {
  Database,
  Github,
  FlaskConical,
  ShieldCheck,
  RefreshCw,
  Save,
  LogIn,
  LogOut,
} from 'lucide-react';
import { firebaseConfig } from '../lib/firebase';
import { loadGitHubConfig, saveGitHubConfig } from '../lib/githubOta';
import { AdminManagerCard } from './AdminManagerCard';

export function SettingsView({
  data,
  fbConnected,
  user,
  allowPublicSignup,
  onSeedData,
  onSimulateSensors,
  onOpenAuth,
  onLogout,
  onCreateAdmin,
  onUpdateAdmin,
  onRemoveAdmin,
  onSendPasswordReset,
  onTogglePublicSignup,
  onNotify,
}) {
  const { sensors, control } = data;
  const [gh, setGh] = useState(() => loadGitHubConfig());
  const [simSoil, setSimSoil] = useState(sensors.soilPercent);
  const [simTemp, setSimTemp] = useState(sensors.temperature);
  const [simHum, setSimHum] = useState(sensors.humidity);
  const [busySim, setBusySim] = useState(false);

  const handleSaveGh = () => {
    const clean = saveGitHubConfig(gh);
    setGh(clean);
    onNotify('Konfigurasi GitHub OTA tersimpan lokal di browser.');
  };

  const handleRunSim = async (soil, temp, hum) => {
    setBusySim(true);
    setSimSoil(soil);
    setSimTemp(temp);
    setSimHum(hum);
    try {
      await onSimulateSensors({ soilPercent: soil, temperature: temp, humidity: hum });
      onNotify(
        control.mode === 'manual'
          ? `Simulasi dikirim (${soil}%). Karena Mode Manual aktif, status pompa TIDAK terpengaruh sensor.`
          : `Simulasi dikirim ke Firebase (${soil}%, ${temp}°C).`
      );
    } catch (err) {
      onNotify(`Gagal menulis ke Firebase: ${err?.message || 'Cek Rules RTDB'}`, 'error');
    } finally {
      setBusySim(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Admin User Management Panel (Full Width Top) */}
      <AdminManagerCard
        admins={data.admins}
        allowPublicSignup={allowPublicSignup}
        currentUser={user}
        onCreateAdmin={onCreateAdmin}
        onUpdateAdmin={onUpdateAdmin}
        onRemoveAdmin={onRemoveAdmin}
        onSendPasswordReset={onSendPasswordReset}
        onTogglePublicSignup={onTogglePublicSignup}
        onNotify={onNotify}
      />

      {/* Firebase Connection & Database Tools */}
      <section className="xl:col-span-6 glass-card rounded-[24px] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
              Firebase Realtime Database
            </h2>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              fbConnected
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {fbConnected ? 'Terhubung' : 'Offline'}
          </span>
        </div>

        <div className="space-y-2 text-xs font-mono-num p-4 rounded-2xl bg-emerald-950/[0.04] dark:bg-black/25 border border-emerald-950/8 dark:border-emerald-300/12">
          <div className="flex justify-between gap-2">
            <span className="text-emerald-950/55 dark:text-emerald-200/55">Project ID</span>
            <span className="text-[#0F2F26] dark:text-emerald-100">{firebaseConfig.projectId}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-emerald-950/55 dark:text-emerald-200/55">Region</span>
            <span className="text-[#0F2F26] dark:text-emerald-100">asia-southeast1</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-emerald-950/55 dark:text-emerald-200/55">Root Path</span>
            <span className="text-emerald-700 dark:text-emerald-300">/tahtagarden</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={async () => {
              await onSeedData();
              onNotify('Struktur data awal /tahtagarden berhasil ditulis ke Firebase RTDB.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2E26] hover:bg-[#154034] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06140F] text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Inisialisasi / Reset Data Awal RTDB
          </button>
        </div>

        {/* Auth Status Box */}
        <div className="pt-3 border-t border-emerald-950/10 dark:border-emerald-300/12 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-[#0F2F26] dark:text-emerald-100">
              {user ? `Login sebagai ${user.email}` : 'Aktif dalam Mode Pengujian (Tanpa Login)'}
            </span>
          </div>
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-300/20 text-xs font-semibold text-[#0F2F26] dark:text-emerald-100 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-800 dark:text-emerald-200 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Login Firebase Auth
            </button>
          )}
        </div>
      </section>

      {/* GitHub OTA Configuration */}
      <section className="xl:col-span-6 glass-card rounded-[24px] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Github className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
            Konfigurasi GitHub untuk Upload OTA (.bin)
          </h2>
        </div>
        <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65 leading-relaxed">
          Token GitHub hanya tersimpan di <strong>browser perangkat Anda</strong> (`localStorage`)
          dan tidak pernah ikut terunggah ke repositori publik.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
              GitHub Owner / Username
            </label>
            <input
              type="text"
              value={gh.owner}
              onChange={(e) => setGh({ ...gh, owner: e.target.value })}
              placeholder="username-github"
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
              Nama Repository
            </label>
            <input
              type="text"
              value={gh.repo}
              onChange={(e) => setGh({ ...gh, repo: e.target.value })}
              placeholder="tahtagarden"
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
              Branch
            </label>
            <input
              type="text"
              value={gh.branch}
              onChange={(e) => setGh({ ...gh, branch: e.target.value })}
              placeholder="main"
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
              Folder Firmware
            </label>
            <input
              type="text"
              value={gh.folder}
              onChange={(e) => setGh({ ...gh, folder: e.target.value })}
              placeholder="firmware"
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
            Personal Access Token (Fine-grained: Contents Read &amp; Write)
          </label>
          <input
            type="password"
            value={gh.token}
            onChange={(e) => setGh({ ...gh, token: e.target.value })}
            placeholder="github_pat_..."
            className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white"
          />
        </div>

        <button
          type="button"
          onClick={handleSaveGh}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2E26] dark:bg-emerald-500 text-white dark:text-[#06140F] text-xs font-semibold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Simpan Konfigurasi GitHub
        </button>
      </section>

      {/* Live Sensor Simulator (Test Auto vs Manual Mode before hardware is ready) */}
      <section className="xl:col-span-12 glass-card rounded-[24px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
              Simulator Sensor (Uji Coba Real-time ke Firebase)
            </h2>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-800 dark:text-emerald-300">
            Mode Aktif: <strong>{control.mode === 'manual' ? 'Manual (Abaikan Sensor)' : 'Otomatis'}</strong>
          </span>
        </div>

        <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65">
          Gunakan simulator ini untuk menguji perilaku <strong>Mode Otomatis</strong> (pompa otomatis
          ON saat tanah &lt; {control.dryThreshold}% dan OFF saat &gt;= {control.wetThreshold}%) maupun{' '}
          <strong>Mode Manual</strong> (pompa tetap tidak berubah walau angka sensor berubah).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Kelembapan Tanah (YL-69)</span>
              <span className="font-mono-num font-bold">{simSoil}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={simSoil}
              onChange={(e) => setSimSoil(Number(e.target.value))}
              className="w-full tg-slider bg-emerald-500/25"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Suhu Lingkungan (DHT11)</span>
              <span className="font-mono-num font-bold">{simTemp}°C</span>
            </div>
            <input
              type="range"
              min={18}
              max={38}
              step={0.5}
              value={simTemp}
              onChange={(e) => setSimTemp(Number(e.target.value))}
              className="w-full tg-slider bg-amber-500/25"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Kelembapan Udara (DHT11)</span>
              <span className="font-mono-num font-bold">{simHum}%</span>
            </div>
            <input
              type="range"
              min={30}
              max={95}
              value={simHum}
              onChange={(e) => setSimHum(Number(e.target.value))}
              className="w-full tg-slider bg-sky-500/25"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busySim}
            onClick={() => handleRunSim(simSoil, simTemp, simHum)}
            className="px-4 py-2 rounded-xl bg-[#0F2E26] dark:bg-emerald-500 text-white dark:text-[#06140F] text-xs font-semibold cursor-pointer"
          >
            Kirim Data Simulasi
          </button>
          <button
            type="button"
            disabled={busySim}
            onClick={() => handleRunSim(24, 31.2, 56)}
            className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-semibold cursor-pointer"
          >
            Preset: Tanah Kering (24%)
          </button>
          <button
            type="button"
            disabled={busySim}
            onClick={() => handleRunSim(76, 26.8, 72)}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold cursor-pointer"
          >
            Preset: Tanah Basah (76%)
          </button>
        </div>
      </section>
    </div>
  );
}
