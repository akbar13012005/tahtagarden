import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Bell, Menu, Droplets, Radio } from 'lucide-react';

const PAGE_META = {
  dashboard: {
    title: 'Kebun Pintar — Monitoring',
    subtitle: 'Sistem Penyiraman Otomatis Berbasis ESP32-C3',
  },
  plants: {
    title: 'Tanaman & Kalibrasi Sensor',
    subtitle: 'Profil Media Tanam & Kalibrasi ADC Sensor YL-69',
  },
  automation: {
    title: 'Jadwal & Otomasi Penyiraman',
    subtitle: 'Kontrol Mode Otomatis / Manual & Ambang Batas Pompa 5V',
  },
  reports: {
    title: 'Laporan Lingkungan',
    subtitle: 'Riwayat Kelembapan Tanah YL-69 & Suhu Lingkungan DHT11',
  },
  wifi: {
    title: 'Jaringan Wi-Fi ESP32-C3',
    subtitle: 'Pindai, Ganti Wi-Fi & Kelola Daftar Jaringan Tersimpan',
  },
  ota: {
    title: 'Pembaruan Firmware OTA',
    subtitle: 'Update Program ESP32-C3 Jarak Jauh Melalui IoT',
  },
  settings: {
    title: 'Pengaturan IoT & Cloud',
    subtitle: 'Integrasi Firebase Realtime Database & GitHub OTA',
  },
};

export function Header({
  activeTab,
  theme,
  onToggleTheme,
  onOpenMobile,
  data,
  fbConnected,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const meta = PAGE_META[activeTab] || PAGE_META.dashboard;
  const { control, sensors } = data;
  const logsList = Object.values(data.logs || {})
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, 6);

  let statusText = 'Status: Semua Normal';
  let statusDot = 'bg-emerald-500';
  if (!fbConnected) {
    statusText = 'Menghubungkan Firebase...';
    statusDot = 'bg-amber-400 animate-pulse';
  } else if (control.pumpState) {
    statusText =
      control.mode === 'manual' ? 'Pompa Aktif (Manual)' : 'Pompa Aktif (Menyiram)';
    statusDot = 'bg-emerald-400 animate-pulse';
  } else if (control.mode === 'manual') {
    statusText = 'Mode Manual Aktif';
    statusDot = 'bg-sky-400';
  } else if (sensors.soilPercent < control.dryThreshold) {
    statusText = 'Tanah Kering Terdeteksi';
    statusDot = 'bg-amber-500 animate-pulse';
  }

  return (
    <header className="relative z-20 flex flex-wrap items-center justify-between gap-4 pb-6">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden mt-1 p-2 rounded-xl glass-card text-emerald-950 dark:text-emerald-100 cursor-pointer"
          aria-label="Buka navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-editorial text-2xl sm:text-[31px] leading-tight font-semibold tracking-tight text-[#0F2F26] dark:text-white">
            {meta.title}
          </h1>
          <p className="mt-0.5 text-sm text-emerald-950/60 dark:text-emerald-100/60">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {/* Right Controls: Light/Dark Switch + Status Pill + Bell */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Light / Dark Segmented Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
          title={theme === 'dark' ? 'Mode Gelap aktif — klik untuk Mode Terang' : 'Mode Terang aktif — klik untuk Mode Gelap'}
          className="relative flex items-center p-1 rounded-full glass-card cursor-pointer"
        >
          <span
            className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300 ${
              theme === 'light'
                ? 'bg-emerald-900/10 text-emerald-900 shadow-xs'
                : 'text-emerald-200/45 hover:text-emerald-100'
            }`}
          >
            <Sun className="w-4 h-4" />
          </span>
          <span
            className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300 ${
              theme === 'dark'
                ? 'bg-emerald-500/25 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'text-emerald-900/45 hover:text-emerald-900'
            }`}
          >
            <Moon className="w-4 h-4" />
          </span>
        </button>

        {/* System Status Pill */}
        <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full glass-card text-xs font-medium text-[#113128] dark:text-emerald-50">
          <span className={`w-2 h-2 rounded-full ${statusDot}`} />
          <span>{statusText}</span>
        </div>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative flex items-center justify-center w-10 h-10 rounded-full glass-card text-[#113128] dark:text-emerald-100 hover:scale-[1.03] transition cursor-pointer"
            aria-label="Aktivitas terbaru"
          >
            <Bell className="w-[18px] h-[18px]" />
            {control.pumpState && (
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#0c1a15]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl glass-card p-4 shadow-2xl z-40">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-emerald-950/10 dark:border-emerald-300/10">
                <span className="text-sm font-semibold text-[#0F2F26] dark:text-white">
                  Aktivitas Terbaru
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  Firebase Live
                </span>
              </div>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {logsList.length === 0 ? (
                  <p className="text-xs text-emerald-950/60 dark:text-emerald-100/60 py-4 text-center">
                    Belum ada log aktivitas.
                  </p>
                ) : (
                  logsList.map((log, i) => (
                    <div
                      key={`${log.timestamp || i}-${i}`}
                      className="flex items-start gap-2.5 p-2 rounded-xl bg-emerald-950/[0.03] dark:bg-white/[0.03]"
                    >
                      <div className="mt-0.5 p-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        {log.type === 'water_on' || log.type === 'water_off' ? (
                          <Droplets className="w-3.5 h-3.5" />
                        ) : (
                          <Radio className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#0F2F26] dark:text-emerald-50 truncate">
                            {log.title}
                          </p>
                          <span className="text-[11px] text-emerald-950/50 dark:text-emerald-200/50 shrink-0 font-mono-num">
                            {log.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-950/65 dark:text-emerald-100/60 mt-0.5 leading-snug">
                          {log.detail}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
