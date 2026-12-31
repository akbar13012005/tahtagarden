import {
  Home,
  Sprout,
  CalendarClock,
  FileBarChart2,
  CloudUpload,
  Wifi,
  Settings,
  X,
  LogOut,
  LogIn,
} from 'lucide-react';
import { rssiToSignalPercent } from '../lib/defaultData';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Beranda', icon: Home },
  { id: 'plants', label: 'Tanaman Saya', icon: Sprout },
  { id: 'automation', label: 'Jadwal & Otomasi', icon: CalendarClock },
  { id: 'reports', label: 'Laporan Lingkungan', icon: FileBarChart2 },
  { id: 'wifi', label: 'Jaringan Wi-Fi', icon: Wifi },
  { id: 'ota', label: 'Update OTA', icon: CloudUpload, showVersion: true },
  { id: 'settings', label: 'Pengaturan IoT', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  device,
  wifi,
  fbConnected,
  mobileOpen,
  onCloseMobile,
  user,
  onLogout,
  onOpenAuth,
}) {
  const signalPct = rssiToSignalPercent(wifi?.rssi ?? device.rssi);
  const shortVer = (device.firmwareVersion || 'v1.2.0').split('.').slice(0, 2).join('.');

  const content = (
    <aside className="relative flex flex-col h-full w-[264px] shrink-0 overflow-hidden bg-[#0E2C24] dark:bg-[#081511]/95 text-emerald-50 border-r border-emerald-200/10 select-none">
      {/* Subtle slowly breathing emerald aurora glow inside sidebar */}
      <div
        className="sidebar-aurora-blob pointer-events-none absolute -top-20 -left-16 w-64 h-64 rounded-full bg-emerald-400/20"
        aria-hidden="true"
      />
      <div
        className="sidebar-aurora-blob pointer-events-none absolute -bottom-24 -right-12 w-56 h-56 rounded-full bg-teal-400/15"
        style={{ animationDelay: '-7s' }}
        aria-hidden="true"
      />

      {/* Brand Header */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-7 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 border border-emerald-300/25 shadow-inner">
            <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
              <path
                d="M25 7C16.5 7 9.5 12 9.5 22C9.5 23.4 9.8 24.5 10.1 25.4C11.6 25.1 13.2 24.8 14.5 24.4C21.5 22.5 25 16 25 7Z"
                stroke="#6EE7B7"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="#10B981"
                fillOpacity="0.22"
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
            <span className="font-editorial text-[22px] leading-none font-semibold tracking-tight text-white">
              Tahtagarden
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-emerald-200/80 hover:bg-white/10"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="relative z-10 flex-1 px-3.5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`group w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-emerald-400/18 text-white border border-emerald-300/28 shadow-[0_4px_18px_rgba(16,185,129,0.18)]'
                  : 'text-emerald-100/75 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`w-[18px] h-[18px] transition-colors ${
                    isActive ? 'text-emerald-300' : 'text-emerald-200/65 group-hover:text-emerald-200'
                  }`}
                />
                <span>{item.label}</span>
              </span>

              {item.showVersion ? (
                <span
                  className={`text-[11px] font-mono-num px-2 py-0.5 rounded-full border ${
                    isActive
                      ? 'bg-emerald-400/25 border-emerald-300/40 text-emerald-100'
                      : 'bg-emerald-400/12 border-emerald-400/20 text-emerald-300'
                  }`}
                >
                  {shortVer}
                </span>
              ) : isActive ? (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Bottom ESP32-C3 Node & Account Card */}
      <div className="relative z-10 p-3.5 space-y-2.5">
        <div className="rounded-xl bg-white/[0.05] border border-emerald-300/15 p-3.5 backdrop-blur-md">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[13px] font-semibold text-white">
              Node: {device.board || 'ESP32-C3'}
            </span>
            <span
              className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md ${
                fbConnected
                  ? 'bg-emerald-400/20 text-emerald-200'
                  : 'bg-amber-400/20 text-amber-200'
              }`}
            >
              {fbConnected ? 'RTDB Live' : 'Offline'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[12px] text-emerald-200/80">
            <span
              className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                device.online && fbConnected
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : 'bg-amber-400'
              }`}
            />
            <span className="truncate">
              {wifi?.currentSsid || (device.online ? 'Terhubung' : 'Menunggu Node')} • {signalPct}%
            </span>
          </div>
          <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-emerald-200/65 font-mono-num">
            <span>Firmware {device.firmwareVersion || 'v1.2.0'}</span>
            <span className="text-emerald-300">OTA Siap</span>
          </div>
        </div>

        {/* Compact Auth Status Action */}
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-black/15 border border-white/[0.06] text-[12px]">
          <button
            type="button"
            onClick={() => {
              onSelectTab('settings');
              onCloseMobile();
            }}
            className="truncate text-emerald-100/80 hover:text-white max-w-[165px] text-left cursor-pointer"
            title="Kelola User Admin di Pengaturan IoT"
          >
            {user ? user.email : 'Mode Pengujian • Admin'}
          </button>
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1 text-emerald-300 hover:text-white cursor-pointer shrink-0"
              title="Keluar akun"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1 text-emerald-300 hover:text-white cursor-pointer shrink-0"
              title="Masuk akun Firebase"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen">{content}</div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
