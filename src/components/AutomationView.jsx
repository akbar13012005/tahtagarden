import { useState, useEffect } from 'react';
import {
  Hand,
  Cpu,
  Power,
  Sliders,
  ShieldCheck,
  Save,
  Droplets,
  Radio,
} from 'lucide-react';

export function AutomationView({
  data,
  pumpElapsedSec,
  onSetMode,
  onSetManualPump,
  onUpdateThresholds,
  onNotify,
}) {
  const { control, sensors, logs } = data;
  const isManual = control.mode === 'manual';
  const isPumpOn = Boolean(control.pumpState);

  const [dryVal, setDryVal] = useState(control.dryThreshold);
  const [wetVal, setWetVal] = useState(control.wetThreshold);
  const [maxSec, setMaxSec] = useState(control.maxRunSeconds || 120);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDryVal(control.dryThreshold);
    setWetVal(control.wetThreshold);
    setMaxSec(control.maxRunSeconds || 120);
  }, [control.dryThreshold, control.wetThreshold, control.maxRunSeconds]);

  const handleDryChange = (val) => {
    const n = Number(val);
    setDryVal(n);
    if (wetVal < n + 10) setWetVal(Math.min(95, n + 10));
  };

  const handleWetChange = (val) => {
    const n = Number(val);
    setWetVal(Math.max(dryVal + 10, n));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdateThresholds({
        dryThreshold: dryVal,
        wetThreshold: wetVal,
        maxRunSeconds: maxSec,
      });
      onNotify('Parameter otomatisasi berhasil disimpan ke Firebase RTDB.');
    } finally {
      setSaving(false);
    }
  };

  const logEntries = Object.values(logs || {})
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, 12);

  return (
    <div className="space-y-5">
      {/* Mode Selection & Independent Manual Pump Controller */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 glass-card rounded-[24px] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
                Mode Kendali Pompa DC 5V
              </h2>
              <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60 mt-0.5">
                Pilih otomatisasi berbasis sensor YL-69 atau kontrol langsung penuh secara manual
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                isPumpOn
                  ? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300'
                  : 'bg-emerald-950/8 dark:bg-white/10 text-emerald-950/65 dark:text-emerald-200/65'
              }`}
            >
              Pompa Saat Ini: {isPumpOn ? `AKTIF (${pumpElapsedSec} dtk)` : 'MATI'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* AUTO MODE CARD */}
            <button
              type="button"
              onClick={() => onSetMode('auto')}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                !isManual
                  ? 'bg-emerald-500/14 border-emerald-500/45 shadow-[0_8px_24px_rgba(16,185,129,0.16)]'
                  : 'bg-emerald-950/[0.03] dark:bg-white/[0.03] border-emerald-950/10 dark:border-emerald-300/12 hover:border-emerald-500/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  <Cpu className="w-4 h-4" />
                </span>
                {!isManual && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                    Aktif
                  </span>
                )}
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#0F2F26] dark:text-white">
                Mode Otomatis (Sensor YL-69)
              </h3>
              <p className="mt-1 text-xs text-emerald-950/65 dark:text-emerald-200/65 leading-relaxed">
                Pompa menyala otomatis saat tanah kering (&lt; {dryVal}%) dan mati sendiri saat
                basah (&gt;= {wetVal}%).
              </p>
            </button>

            {/* MANUAL MODE CARD */}
            <button
              type="button"
              onClick={() => onSetMode('manual')}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                isManual
                  ? 'bg-sky-500/14 border-sky-400/45 shadow-[0_8px_24px_rgba(56,189,248,0.16)]'
                  : 'bg-emerald-950/[0.03] dark:bg-white/[0.03] border-emerald-950/10 dark:border-emerald-300/12 hover:border-sky-400/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300">
                  <Hand className="w-4 h-4" />
                </span>
                {isManual && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500 text-white">
                    Aktif
                  </span>
                )}
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#0F2F26] dark:text-white">
                Mode Manual (Kontrol Penuh)
              </h3>
              <p className="mt-1 text-xs text-emerald-950/65 dark:text-emerald-200/65 leading-relaxed">
                Hidupkan dan matikan pompa DC 5V kapan saja secara langsung <strong>tanpa dipengaruhi data sensor</strong>.
              </p>
            </button>
          </div>

          {/* Direct Manual Control Bar */}
          <div
            className={`rounded-2xl p-4 border transition-all ${
              isManual
                ? 'bg-sky-500/[0.08] border-sky-400/30'
                : 'bg-emerald-950/[0.03] dark:bg-white/[0.03] border-emerald-950/10 dark:border-emerald-300/12'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0F2F26] dark:text-white">
                  Sakelar Pompa Manual (Relay GPIO6)
                </p>
                <p className="text-[11px] text-emerald-950/60 dark:text-emerald-200/60 mt-0.5">
                  {isManual
                    ? `Data sensor saat ini (${sensors.soilPercent}%) diabaikan. Pompa 100% mengikuti tombol di samping.`
                    : 'Klik tombol di samping jika ingin langsung mengambil alih kontrol ke Mode Manual.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSetManualPump(true)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isManual && isPumpOn
                      ? 'bg-emerald-500 text-white shadow-[0_0_16px_rgba(16,185,129,0.45)]'
                      : 'bg-emerald-600/90 hover:bg-emerald-500 text-white'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  Hidupkan Pompa
                </button>
                <button
                  type="button"
                  onClick={() => onSetManualPump(false)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isManual && !isPumpOn
                      ? 'bg-rose-600 text-white shadow-[0_0_16px_rgba(225,29,72,0.35)]'
                      : 'bg-rose-500/80 hover:bg-rose-500 text-white'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  Matikan Pompa
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* HYSTERESIS THRESHOLDS CARD */}
        <section className="lg:col-span-5 glass-card rounded-[24px] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
                Ambang Batas Otomatis
              </h2>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-amber-800 dark:text-amber-300">
                  Batas Kering — Pompa ON (&lt;)
                </span>
                <span className="font-mono-num font-bold text-sm text-[#0F2F26] dark:text-white">
                  {dryVal}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={75}
                value={dryVal}
                onChange={(e) => handleDryChange(e.target.value)}
                className="w-full tg-slider bg-amber-500/25"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-emerald-800 dark:text-emerald-300">
                  Batas Basah — Pompa OFF (&gt;=)
                </span>
                <span className="font-mono-num font-bold text-sm text-[#0F2F26] dark:text-white">
                  {wetVal}%
                </span>
              </div>
              <input
                type="range"
                min={Math.min(85, dryVal + 10)}
                max={95}
                value={wetVal}
                onChange={(e) => handleWetChange(e.target.value)}
                className="w-full tg-slider bg-emerald-500/25"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-emerald-950/75 dark:text-emerald-100/75 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Batas Durasi Aman Pompa
                </span>
                <span className="font-mono-num font-bold text-sm text-[#0F2F26] dark:text-white">
                  {maxSec} detik
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={300}
                step={5}
                value={maxSec}
                onChange={(e) => setMaxSec(Number(e.target.value))}
                className="w-full tg-slider bg-emerald-950/15 dark:bg-white/15"
              />
              <p className="mt-1 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                Jarak *hysteresis* minimal 10% mencegah relay berbunyi cetak-cetek saat nilai di ambang batas.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F2E26] hover:bg-[#154034] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06140F] text-sm font-semibold transition cursor-pointer disabled:opacity-55"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Parameter ke Firebase'}</span>
          </button>
        </section>
      </div>

      {/* Activity Logs Table */}
      <section className="glass-card rounded-[24px] p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
              Log Aktivitas Penyiraman &amp; Sistem
            </h2>
            <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60">
              Tersinkronisasi real-time dari node <code className="font-mono-num">/tahtagarden/logs</code>
            </p>
          </div>
          <span className="text-xs font-mono-num text-emerald-950/55 dark:text-emerald-200/55">
            {logEntries.length} catatan terbaru
          </span>
        </div>

        <div className="divide-y divide-emerald-950/8 dark:divide-emerald-300/10">
          {logEntries.map((log, i) => (
            <div key={`${log.timestamp || i}-${i}`} className="py-3 flex items-start gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 shrink-0">
                {log.type === 'water_on' || log.type === 'water_off' ? (
                  <Droplets className="w-4 h-4" />
                ) : (
                  <Radio className="w-4 h-4" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F2F26] dark:text-emerald-50">
                    {log.title}
                  </p>
                  <span className="text-xs font-mono-num text-emerald-950/55 dark:text-emerald-200/55">
                    {log.time}
                  </span>
                </div>
                <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65 mt-0.5">
                  {log.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
