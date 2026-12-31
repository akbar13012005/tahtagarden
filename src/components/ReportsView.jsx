import { Download, Thermometer, Droplets, Sprout, Activity } from 'lucide-react';
import { WeeklyChart } from './WeeklyChart';

export function ReportsView({ data, onNotify }) {
  const { weekly, sensors, logs } = data;

  const avgMoisture = weekly.length
    ? Math.round(weekly.reduce((a, b) => a + b.moisture, 0) / weekly.length)
    : sensors.soilPercent;
  const avgTemp = weekly.length
    ? (weekly.reduce((a, b) => a + b.temp, 0) / weekly.length).toFixed(1)
    : sensors.temperature.toFixed(1);
  const avgHumidity = weekly.length
    ? Math.round(weekly.reduce((a, b) => a + (b.humidity ?? sensors.humidity), 0) / weekly.length)
    : sensors.humidity;

  const wateringEvents = Object.values(logs || {}).filter((l) => l.type === 'water_on').length;

  const handleExportCsv = () => {
    const header = 'Hari,Kelembapan_Tanah_Persen,Suhu_DHT11_C,Kelembapan_Udara_Persen\n';
    const rows = weekly
      .map((w) => `${w.day},${w.moisture},${w.temp},${w.humidity ?? sensors.humidity}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-tahtagarden-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Laporan lingkungan berhasil diunduh dalam format CSV.');
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Rata-rata Tanah</span>
            <Sprout className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-num text-[#0F2F26] dark:text-white">
            {avgMoisture}%
          </p>
          <p className="mt-1 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
            Sensor YL-69 (7 hari)
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Rata-rata Suhu</span>
            <Thermometer className="w-4 h-4 text-[#D97742]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-num text-[#0F2F26] dark:text-white">
            {avgTemp}°C
          </p>
          <p className="mt-1 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
            Sensor DHT11 lingkungan
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Kelembapan Udara</span>
            <Droplets className="w-4 h-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-num text-[#0F2F26] dark:text-white">
            {avgHumidity}%
          </p>
          <p className="mt-1 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
            Sensor DHT11 (RH)
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Siklus Penyiraman</span>
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-num text-[#0F2F26] dark:text-white">
            {wateringEvents}x
          </p>
          <p className="mt-1 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
            Tercatat di log Firebase
          </p>
        </div>
      </div>

      {/* Chart + Export */}
      <section className="glass-card rounded-[24px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
              Grafik Komparasi Kelembapan Tanah &amp; Suhu Udara
            </h2>
            <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60">
              Arahkan kursor ke batang grafik untuk melihat angka rinci per hari
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2E26] hover:bg-[#154034] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06140F] text-xs font-semibold cursor-pointer transition"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV
          </button>
        </div>

        <WeeklyChart weekly={weekly} />
      </section>

      {/* Data Table */}
      <section className="glass-card rounded-[24px] p-6 overflow-x-auto">
        <h3 className="text-sm font-semibold text-[#0F2F26] dark:text-white mb-3">
          Ringkasan Harian
        </h3>
        <table className="w-full text-left text-xs min-w-[440px]">
          <thead>
            <tr className="border-b border-emerald-950/10 dark:border-emerald-300/15 text-emerald-950/60 dark:text-emerald-200/60">
              <th className="py-2.5 font-semibold">Hari</th>
              <th className="py-2.5 font-semibold">Kelembapan Tanah (YL-69)</th>
              <th className="py-2.5 font-semibold">Suhu Udara (DHT11)</th>
              <th className="py-2.5 font-semibold">Kelembapan Udara</th>
              <th className="py-2.5 font-semibold">Status Media</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-950/8 dark:divide-emerald-300/10 font-mono-num">
            {weekly.map((w) => (
              <tr key={w.day}>
                <td className="py-2.5 font-sans font-semibold text-[#0F2F26] dark:text-white">
                  {w.day}
                </td>
                <td className="py-2.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                  {w.moisture}%
                </td>
                <td className="py-2.5 text-[#A85426] dark:text-amber-300">{w.temp}°C</td>
                <td className="py-2.5 text-emerald-950/75 dark:text-emerald-100/75">
                  {w.humidity ?? sensors.humidity}%
                </td>
                <td className="py-2.5 font-sans">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      w.moisture < 35
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {w.moisture < 35 ? 'Kering' : w.moisture >= 70 ? 'Basah Ideal' : 'Lembap'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
