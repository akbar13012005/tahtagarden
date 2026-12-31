import { useState, useEffect } from 'react';
import { Sprout, Sliders, Cpu, Save, CheckCircle2 } from 'lucide-react';

export function PlantsView({ data, theme, onUpdateCalibration, onNotify }) {
  const { calibration, sensors } = data;
  const [form, setForm] = useState(calibration);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(calibration);
  }, [calibration]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdateCalibration({
        plantName: form.plantName.trim() || 'Peace Lily',
        location: form.location.trim() || 'Teras Kebun',
        sensorModel: form.sensorModel.trim() || 'YL-69',
        adcDry: Number(form.adcDry) || 3850,
        adcWet: Number(form.adcWet) || 1250,
      });
      onNotify('Profil tanaman & kalibrasi sensor YL-69 berhasil disimpan ke Firebase.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Plant Profile Card */}
      <section className="xl:col-span-5 glass-card rounded-[24px] overflow-hidden flex flex-col">
        <div className="h-56 relative overflow-hidden">
          <img
            src={theme === 'dark' ? './plant-dark.jpg' : './plant-light.jpg'}
            alt={form.plantName}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/85 dark:bg-[#091813]/80 text-[#0F2F26] dark:text-emerald-100 backdrop-blur-md">
            Sensor: {form.sensorModel || 'YL-69'}
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sprout className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
              Profil Tanaman Aktif
            </h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                Nama Tanaman
              </label>
              <input
                type="text"
                value={form.plantName}
                onChange={(e) => setForm({ ...form, plantName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                Lokasi Penempatan
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* YL-69 Calibration & Wiring Reference */}
      <div className="xl:col-span-7 space-y-5">
        <section className="glass-card rounded-[24px] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
                Kalibrasi ADC Sensor YL-69 (12-bit ESP32-C3)
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-mono-num bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">
              Pembacaan Live: ADC {sensors.soilRaw} ({sensors.soilPercent}%)
            </span>
          </div>

          <p className="text-xs text-emerald-950/65 dark:text-emerald-200/65 leading-relaxed">
            Pada modul YL-69 + LM393 (3.3V), tanah <strong>kering</strong> menghasilkan nilai ADC
            tinggi (mendekati 4095) sedangkan tanah <strong>basah</strong> menghasilkan nilai ADC
            rendah. Nilai kalibrasi di bawah otomatis dibaca oleh ESP32-C3.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-amber-500/[0.08] border border-amber-500/25 space-y-2.5">
              <label className="block text-xs font-semibold text-amber-900 dark:text-amber-300">
                Nilai ADC Kering (0% Kelembapan)
              </label>
              <input
                type="number"
                min={500}
                max={4095}
                value={form.adcDry}
                onChange={(e) => setForm({ ...form, adcDry: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl text-sm font-mono-num bg-white/85 dark:bg-black/30 border border-amber-500/30 text-[#0F2F26] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, adcDry: sensors.soilRaw })}
                className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
              >
                Gunakan ADC saat ini ({sensors.soilRaw})
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/[0.08] border border-emerald-500/25 space-y-2.5">
              <label className="block text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                Nilai ADC Basah (100% Kelembapan)
              </label>
              <input
                type="number"
                min={0}
                max={3500}
                value={form.adcWet}
                onChange={(e) => setForm({ ...form, adcWet: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl text-sm font-mono-num bg-white/85 dark:bg-black/30 border border-emerald-500/30 text-[#0F2F26] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, adcWet: sensors.soilRaw })}
                className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
              >
                Gunakan ADC saat ini ({sensors.soilRaw})
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2E26] hover:bg-[#154034] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06140F] text-sm font-semibold transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Profil & Kalibrasi'}</span>
          </button>
        </section>

        {/* Hardware Pin Mapping Summary */}
        <section className="glass-card rounded-[24px] p-6">
          <div className="flex items-center gap-2 mb-3">
            <Cpu className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-semibold text-[#0F2F26] dark:text-white">
              Pemetaan Pin Hardware ESP32-C3 (Sinkron Wiring)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-950/[0.04] dark:bg-white/[0.04] border border-emerald-950/8 dark:border-emerald-300/12">
              <div className="flex items-center gap-1.5 font-semibold text-[#0F2F26] dark:text-emerald-100">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                YL-69 (LM393)
              </div>
              <p className="mt-1 font-mono-num text-emerald-950/65 dark:text-emerald-200/65">
                AO → GPIO4 (ADC1)
              </p>
              <p className="text-[11px] text-emerald-950/50 dark:text-emerald-200/50">VCC → 3V3</p>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-950/[0.04] dark:bg-white/[0.04] border border-emerald-950/8 dark:border-emerald-300/12">
              <div className="flex items-center gap-1.5 font-semibold text-[#0F2F26] dark:text-emerald-100">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />
                KY-015 DHT11
              </div>
              <p className="mt-1 font-mono-num text-emerald-950/65 dark:text-emerald-200/65">
                S (DATA) → GPIO5
              </p>
              <p className="text-[11px] text-emerald-950/50 dark:text-emerald-200/50">
                Pin Tengah (+) → 3V3
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-950/[0.04] dark:bg-white/[0.04] border border-emerald-950/8 dark:border-emerald-300/12">
              <div className="flex items-center gap-1.5 font-semibold text-[#0F2F26] dark:text-emerald-100">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Relay 1 Ch + Pompa
              </div>
              <p className="mt-1 font-mono-num text-emerald-950/65 dark:text-emerald-200/65">
                IN → GPIO6
              </p>
              <p className="text-[11px] text-emerald-950/50 dark:text-emerald-200/50">
                COM–NO → Pompa 5V
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
