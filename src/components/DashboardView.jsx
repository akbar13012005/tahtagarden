import {
  Thermometer,
  Droplets,
  Clock,
  Power,
  Database,
  Hand,
  Cpu,
  AlertTriangle,
} from 'lucide-react';
import { getMoistureStatus, getEnvironmentStatus } from '../lib/defaultData';
import { WeeklyChart } from './WeeklyChart';

function formatElapsed(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function DashboardView({
  data,
  theme,
  hasRemoteData,
  dbError,
  pumpElapsedSec,
  onSeedData,
  onSetMode,
  onSetManualPump,
  onNavigate,
}) {
  const { sensors, control, calibration, weekly } = data;
  const isManual = control.mode === 'manual';
  const isPumpOn = Boolean(control.pumpState);

  const moistureInfo = getMoistureStatus(
    sensors.soilPercent,
    control.dryThreshold,
    control.wetThreshold
  );
  const envInfo = getEnvironmentStatus(sensors.temperature, sensors.humidity);

  const avgMoisture = weekly.length
    ? Math.round(weekly.reduce((acc, w) => acc + (w.moisture || 0), 0) / weekly.length)
    : sensors.soilPercent;
  const avgTemp = weekly.length
    ? (weekly.reduce((acc, w) => acc + (w.temp || 0), 0) / weekly.length).toFixed(1)
    : sensors.temperature.toFixed(1);

  const handlePumpToggleClick = () => {
    // Switching toggle turns pump ON/OFF directly in Manual Mode (ignores sensor)
    onSetManualPump(!isPumpOn);
  };

  return (
    <div className="space-y-5">
      {/* First-time Firebase RTDB initialization helper banner */}
      {!hasRemoteData && !dbError && (
        <div className="glass-card rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-emerald-500/35">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#0F2F26] dark:text-white">
                Node <code className="font-mono-num">/tahtagarden</code> di Firebase RTDB masih kosong
              </p>
              <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65">
                Klik tombol di samping untuk menginisialisasi struktur data awal ke database Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSeedData}
            className="px-4 py-2 rounded-xl bg-[#0F2E26] hover:bg-[#164236] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06150F] text-xs font-semibold transition cursor-pointer"
          >
            Inisialisasi Firebase RTDB
          </button>
        </div>
      )}

      {dbError && (
        <div className="glass-card rounded-2xl px-4 py-3.5 flex items-start gap-3 border-amber-500/40 bg-amber-500/[0.07]">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-amber-950 dark:text-amber-200">
            <p className="font-semibold">Akses Firebase RTDB Dibatasi</p>
            <p className="mt-0.5 opacity-85">
              {dbError} — Pastikan aturan (Rules) di Firebase Console mengizinkan baca/tulis atau
              masuk menggunakan akun Firebase Auth Anda.
            </p>
          </div>
        </div>
      )}

      {/* Main Asymmetric Bento Grid (matches Tahtagarden approved layout) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* LEFT TALL HERO CARD: Plant Visual + Soil Moisture YL-69 */}
        <section className="xl:col-span-4 glass-card rounded-[24px] overflow-hidden flex flex-col">
          <div className="relative h-64 sm:h-72 xl:h-68 overflow-hidden bg-[#dce6df] dark:bg-[#142520]">
            <img
              src={theme === 'dark' ? './plant-dark.jpg' : './plant-light.jpg'}
              alt={calibration.plantName || 'Tanaman Tahtagarden'}
              className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
            />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
            <span
              title={`Nilai ADC Mentah: ${sensors.soilRaw} (GPIO4)`}
              className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/82 dark:bg-[#091813]/78 text-[#103027] dark:text-emerald-100 backdrop-blur-md border border-emerald-950/10 dark:border-emerald-300/20 shadow-xs"
            >
              Sensor: {calibration.sensorModel || 'YL-69'}
            </span>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[#0F2F26] dark:text-white">
                  Kondisi Media Tanam
                </h2>
                <span className="text-[11px] font-mono-num text-emerald-950/50 dark:text-emerald-200/50">
                  ADC {sensors.soilRaw}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="text-4xl font-bold tracking-tight font-mono-num text-[#0E2C24] dark:text-white">
                  {sensors.soilPercent}%
                </span>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    moistureInfo.tone === 'amber'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {moistureInfo.short}
                </span>
              </div>

              {/* Progress Bar with Dry / Wet Threshold Markers */}
              <div className="mt-3.5">
                <div className="relative h-2.5 w-full rounded-full bg-emerald-950/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      moistureInfo.tone === 'amber'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                        : 'bg-gradient-to-r from-emerald-600 to-emerald-400 dark:from-emerald-500 dark:to-teal-300'
                    }`}
                    style={{ width: `${Math.max(2, Math.min(100, sensors.soilPercent))}%` }}
                  />
                  {/* Dry threshold tick */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-amber-500/80"
                    style={{ left: `${control.dryThreshold}%` }}
                    title={`Batas Kering: ${control.dryThreshold}%`}
                  />
                  {/* Wet threshold tick */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-emerald-700/80 dark:bg-emerald-200/80"
                    style={{ left: `${control.wetThreshold}%` }}
                    title={`Batas Basah: ${control.wetThreshold}%`}
                  />
                </div>
                <p className="mt-2 text-xs text-emerald-950/65 dark:text-emerald-200/65">
                  {sensors.soilPercent}% — {moistureInfo.label}
                </p>
              </div>
            </div>

            {/* Automatic Rule Pills */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium bg-amber-500/[0.11] dark:bg-amber-500/[0.14] border border-amber-500/25 text-amber-800 dark:text-amber-200">
                <span>Kering &lt; {control.dryThreshold}% → Pompa ON</span>
                {isManual && (
                  <span className="text-[10px] uppercase tracking-wider opacity-75">Jeda</span>
                )}
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium bg-emerald-500/[0.11] dark:bg-emerald-500/[0.14] border border-emerald-500/25 text-emerald-800 dark:text-emerald-200">
                <span>Basah &gt;= {control.wetThreshold}% → Pompa OFF</span>
                <button
                  type="button"
                  onClick={() => onNavigate('automation')}
                  className="text-[11px] underline underline-offset-2 opacity-80 hover:opacity-100 cursor-pointer"
                >
                  Ubah
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT 8 COLUMNS: Top 2 Cards + Bottom Weekly Chart */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* CENTER-TOP CARD: DHT11 Environmental Monitoring */}
            <section className="glass-card rounded-[24px] p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#0F2F26] dark:text-white leading-snug">
                    Lingkungan Sekitar
                  </h2>
                  <p className="text-xs text-emerald-950/55 dark:text-emerald-200/55 mt-0.5">
                    Sensor DHT11 • Pemantauan Udara
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/14 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 shrink-0">
                  {envInfo.label}
                </span>
              </div>

              <div className="grid grid-cols-2 divide-x divide-emerald-950/10 dark:divide-emerald-300/12 my-6">
                <div className="pr-4 flex flex-col items-center text-center">
                  <div className="mb-2.5 p-2.5 rounded-2xl bg-emerald-500/10 text-[#14523E] dark:text-emerald-300">
                    <Thermometer className="w-5 h-5" />
                  </div>
                  <span className="text-[30px] leading-none font-bold font-mono-num text-[#0E2C24] dark:text-white">
                    {Number(sensors.temperature).toFixed(1)}°C
                  </span>
                  <span className="mt-1.5 text-xs text-emerald-950/60 dark:text-emerald-200/60">
                    Suhu Udara
                  </span>
                </div>

                <div className="pl-4 flex flex-col items-center text-center">
                  <div className="mb-2.5 p-2.5 rounded-2xl bg-teal-500/10 text-[#14523E] dark:text-teal-300">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <span className="text-[30px] leading-none font-bold font-mono-num text-[#0E2C24] dark:text-white">
                    {sensors.humidity}%
                  </span>
                  <span className="mt-1.5 text-xs text-emerald-950/60 dark:text-emerald-200/60">
                    Kelembapan
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-emerald-950/8 dark:border-emerald-300/10 flex items-center justify-between text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                <span>Pin Data: GPIO5 (KY-015)</span>
                <span>Hanya pemantauan suhu</span>
              </div>
            </section>

            {/* RIGHT-TOP CARD: Actuator DC 5V Pump — Automatic & Manual Override */}
            <section className="glass-card rounded-[24px] p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#0F2F26] dark:text-white leading-snug">
                    Aktuator Pompa DC 5V
                  </h2>
                  <p className="text-xs text-emerald-950/55 dark:text-emerald-200/55 mt-0.5">
                    Relay 1 Channel • GPIO6
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    isManual
                      ? 'bg-sky-500/14 border-sky-400/30 text-sky-800 dark:text-sky-200'
                      : 'bg-emerald-500/14 border-emerald-500/25 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {isManual ? <Hand className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
                  {isManual ? 'Manual' : 'Otomatis'}
                </span>
              </div>

              {/* Big Interactive Pump Switch + State */}
              <div className="my-4 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isPumpOn}
                      onClick={handlePumpToggleClick}
                      title={
                        isManual
                          ? 'Klik untuk hidupkan/matikan pompa secara manual'
                          : 'Klik untuk mengambil alih pompa ke Mode Manual'
                      }
                      className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                        isPumpOn
                          ? 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                          : 'bg-emerald-950/15 dark:bg-white/15'
                      }`}
                    >
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-md transform transition-transform duration-300 ${
                          isPumpOn ? 'translate-x-7 text-emerald-600' : 'translate-x-0 text-slate-400'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold tracking-tight text-[#0E2C24] dark:text-white">
                          {isPumpOn ? 'ON' : 'OFF'}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isPumpOn
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-emerald-950/8 dark:bg-white/10 text-emerald-950/65 dark:text-emerald-100/65'
                          }`}
                        >
                          {isPumpOn ? 'Menyiram' : 'Standby'}
                        </span>
                      </div>
                      {isPumpOn && (
                        <p className="text-[11px] font-mono-num text-emerald-700 dark:text-emerald-300 mt-0.5">
                          Durasi berjalan: {formatElapsed(pumpElapsedSec)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Segmented Mode Switcher: Otomatis | Manual */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-emerald-950/[0.06] dark:bg-white/[0.06] border border-emerald-950/8 dark:border-emerald-300/12">
                  <button
                    type="button"
                    onClick={() => onSetMode('auto')}
                    className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      !isManual
                        ? 'bg-[#0F2E26] text-white dark:bg-emerald-500 dark:text-[#06140F] shadow-sm'
                        : 'text-emerald-950/70 dark:text-emerald-100/65 hover:text-[#0F2F26] dark:hover:text-white'
                    }`}
                  >
                    Otomatis
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetMode('manual')}
                    className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isManual
                        ? 'bg-[#0F2E26] text-white dark:bg-emerald-500 dark:text-[#06140F] shadow-sm'
                        : 'text-emerald-950/70 dark:text-emerald-100/65 hover:text-[#0F2F26] dark:hover:text-white'
                    }`}
                  >
                    Manual
                  </button>
                </div>

                {/* Clear feedback note explaining current mode behavior */}
                {isManual ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-500/[0.1] border border-sky-400/25 text-[11px] text-sky-900 dark:text-sky-200">
                    <span>Bebas kontrol ON/OFF — tidak dipengaruhi sensor YL-69.</span>
                    <button
                      type="button"
                      onClick={() => onSetManualPump(!isPumpOn)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition ${
                        isPumpOn
                          ? 'bg-rose-500/85 hover:bg-rose-500 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {isPumpOn ? 'Matikan' : 'Hidupkan'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-950/60 dark:text-emerald-200/60">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Penyiraman Terakhir: {control.lastWateredAt || '07:30 WIB'} (
                      {control.lastDurationSec || 40} dtk)
                    </span>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* BOTTOM WIDE CARD: Weekly Moisture & Temperature Trend */}
          <section className="glass-card rounded-[24px] p-6 flex-1 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0F2F26] dark:text-white">
                  Tren Kelembapan &amp; Suhu Mingguan
                </h2>
                <div className="mt-1.5 flex items-center gap-4 text-xs text-emerald-950/65 dark:text-emerald-200/65">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                    Kelembapan Tanah (%)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D97742]" />
                    Suhu Udara (°C)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono-num">
                <span className="px-3 py-1 rounded-full bg-emerald-950/[0.05] dark:bg-white/[0.06] border border-emerald-950/10 dark:border-emerald-300/15 text-[#0F2F26] dark:text-emerald-100">
                  Rata-rata: {avgMoisture}%
                </span>
                <span className="px-3 py-1 rounded-full bg-[#D97742]/12 border border-[#D97742]/30 text-[#A85426] dark:text-amber-300">
                  {avgTemp}°C
                </span>
              </div>
            </div>

            <WeeklyChart weekly={weekly} />
          </section>
        </div>
      </div>
    </div>
  );
}
