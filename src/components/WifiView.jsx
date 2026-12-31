import { useState } from 'react';
import {
  Wifi,
  RefreshCw,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Radio,
  Router,
  ShieldAlert,
  CheckCircle2,
  Send,
  X,
  Info,
} from 'lucide-react';
import { getSignalQuality, rssiToSignalPercent } from '../lib/defaultData';

function SignalBars({ rssi }) {
  const { bars, tone } = getSignalQuality(rssi);
  const activeColor =
    tone === 'emerald'
      ? 'bg-emerald-500 dark:bg-emerald-400'
      : tone === 'amber'
      ? 'bg-amber-500'
      : 'bg-rose-500';

  return (
    <div className="flex items-end gap-[2.5px] h-4" title={`${rssi} dBm`}>
      {[1, 2, 3, 4].map((level) => (
        <span
          key={level}
          style={{ height: `${level * 25}%` }}
          className={`w-[3.5px] rounded-xs transition-colors ${
            level <= bars ? activeColor : 'bg-emerald-950/15 dark:bg-white/15'
          }`}
        />
      ))}
    </div>
  );
}

export function WifiView({
  data,
  onRequestScan,
  onSwitchWifi,
  onCancelSwitch,
  onAddSavedWifi,
  onRemoveSavedWifi,
  onTriggerApMode,
  onNotify,
}) {
  const wifi = data.wifi || {};
  const device = data.device || {};

  const currentRssi = wifi.rssi ?? device.rssi ?? -58;
  const signalPct = rssiToSignalPercent(currentRssi);
  const signalInfo = getSignalQuality(currentRssi);

  const scannedList = Array.isArray(wifi.scannedNetworks) ? wifi.scannedNetworks : [];
  const savedEntries = Object.entries(wifi.savedNetworks || {})
    .map(([id, net]) => ({ id, ...net }))
    .sort((a, b) => (a.priority || 99) - (b.priority || 99));

  // Connect / Switch Wi-Fi form state
  const [selectedSsid, setSelectedSsid] = useState('');
  const [switchPassword, setSwitchPassword] = useState('');
  const [showSwitchPass, setShowSwitchPass] = useState(false);
  const [saveOnSwitch, setSaveOnSwitch] = useState(true);
  const [busySwitch, setBusySwitch] = useState(false);

  // Add to Saved List quick form state
  const [newSsid, setNewSsid] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [busyAdd, setBusyAdd] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [formError, setFormError] = useState('');

  const pending = wifi.pendingSwitch || {};
  const isSwitching = Boolean(pending.command);

  const handleScan = async () => {
    setScanning(true);
    try {
      await onRequestScan();
      onNotify('Perintah pindai Wi-Fi 2.4 GHz dikirim ke ESP32-C3.');
    } catch (err) {
      onNotify(`Gagal meminta scan Wi-Fi: ${err?.message || 'Cek koneksi Firebase'}`, 'error');
    } finally {
      setTimeout(() => setScanning(false), 1000);
    }
  };

  const handlePickScanned = (net) => {
    setFormError('');
    setSelectedSsid(net.ssid);
    setSwitchPassword('');
  };

  const handleSubmitSwitch = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!selectedSsid.trim()) {
      setFormError('Pilih jaringan dari daftar atau ketik nama SSID Wi-Fi tujuan.');
      return;
    }

    setBusySwitch(true);
    try {
      await onSwitchWifi({
        ssid: selectedSsid,
        password: switchPassword,
        saveToList: saveOnSwitch,
      });
      onNotify(`Perintah ganti Wi-Fi ke "${selectedSsid.trim()}" berhasil dikirim ke ESP32-C3!`);
      setSwitchPassword('');
    } catch (err) {
      setFormError(err?.message || 'Gagal mengirim perintah ganti Wi-Fi.');
    } finally {
      setBusySwitch(false);
    }
  };

  const handleQuickConnectSaved = async (net) => {
    setBusySwitch(true);
    try {
      await onSwitchWifi({
        ssid: net.ssid,
        password: net.password && net.password !== '••••••••' ? net.password : '',
        saveToList: false,
      });
      onNotify(`ESP32-C3 diperintahkan berpindah ke Wi-Fi "${net.ssid}".`);
    } catch (err) {
      onNotify(err?.message || 'Gagal mengirim perintah pindah Wi-Fi.', 'error');
    } finally {
      setBusySwitch(false);
    }
  };

  const handleAddSaved = async (e) => {
    e.preventDefault();
    if (!newSsid.trim()) return;
    setBusyAdd(true);
    try {
      await onAddSavedWifi({ ssid: newSsid, password: newPassword });
      onNotify(`Wi-Fi "${newSsid.trim()}" ditambahkan ke daftar cadangan ESP32-C3.`);
      setNewSsid('');
      setNewPassword('');
    } catch (err) {
      onNotify(err?.message || 'Gagal menyimpan jaringan Wi-Fi.', 'error');
    } finally {
      setBusyAdd(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top 3 Wi-Fi Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Wi-Fi Aktif Saat Ini</span>
            <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-xl font-bold text-[#0F2F26] dark:text-white truncate">
            {wifi.currentSsid || 'Belum Terhubung'}
          </p>
          <p className="mt-1 text-xs font-mono-num text-emerald-950/60 dark:text-emerald-200/60">
            IP: {wifi.ipAddress || device.ipAddress || '—'} • 2.4 GHz
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Kekuatan Sinyal</span>
            <SignalBars rssi={currentRssi} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-num text-[#0F2F26] dark:text-white">
              {signalPct}%
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              {signalInfo.label}
            </span>
          </div>
          <p className="mt-1 text-xs font-mono-num text-emerald-950/60 dark:text-emerald-200/60">
            RSSI: {currentRssi} dBm • MAC {wifi.macAddress || 'ESP32-C3'}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Portal Setup Darurat (AP)</span>
            <Router className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0F2F26] dark:text-white truncate">
                Tahtagarden-Setup
              </p>
              <p className="text-[11px] font-mono-num text-emerald-950/55 dark:text-emerald-200/55">
                Portal: 192.168.4.1
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onTriggerApMode();
                onNotify('Perintah Mode AP Setup dikirim ke ESP32-C3.');
              }}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-[11px] font-semibold cursor-pointer transition"
            >
              Aktifkan AP
            </button>
          </div>
        </div>
      </div>

      {/* Live Pending Switch Banner */}
      {isSwitching && (
        <div className="glass-card rounded-2xl px-4 py-3.5 border-emerald-500/40 bg-emerald-500/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Radio className="w-5 h-5 text-emerald-600 dark:text-emerald-400 animate-pulse shrink-0" />
            <div className="text-xs">
              <p className="font-semibold text-[#0F2F26] dark:text-emerald-50">
                Menunggu ESP32-C3 berpindah ke Wi-Fi &ldquo;{pending.ssid}&rdquo;...
              </p>
              <p className="text-emerald-950/65 dark:text-emerald-200/65 mt-0.5">
                ESP32-C3 akan mencoba menyambung ke jaringan baru. Jika gagal dalam 15 detik,
                perangkat otomatis kembali ke jaringan sebelumnya.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onCancelSwitch();
              onNotify('Perintah pindah Wi-Fi dibatalkan.');
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/75 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/20 text-xs font-semibold text-[#0F2F26] dark:text-emerald-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Batalkan
          </button>
        </div>
      )}

      {/* Main 2-Column Layout: Left = Scan & Switch Wi-Fi, Right = Saved Wi-Fi List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* LEFT CARD: Nearby Wi-Fi Scan + Switch Form */}
        <section className="xl:col-span-7 glass-card rounded-[24px] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
                Ganti Jaringan Wi-Fi ESP32-C3
              </h2>
              <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60 mt-0.5">
                Pilih jaringan sekitar hasil pindai ESP32-C3 atau ketik SSID secara manual
              </p>
            </div>
            <button
              type="button"
              disabled={scanning}
              onClick={handleScan}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-950/15 dark:border-emerald-300/20 bg-white/70 dark:bg-white/[0.06] hover:bg-emerald-500/12 text-xs font-semibold text-[#0F2F26] dark:text-emerald-100 transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning || wifi.scanCommand ? 'animate-spin' : ''}`} />
              <span>{scanning || wifi.scanCommand ? 'Memindai...' : 'Pindai Wi-Fi Sekitar'}</span>
            </button>
          </div>

          {/* Scanned Wi-Fi List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-emerald-950/50 dark:text-emerald-200/50 px-1">
              <span>Jaringan Terdeteksi ({scannedList.length})</span>
              <span>Sinyal</span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {scannedList.map((net) => {
                const isCurrent =
                  (net.ssid || '').toLowerCase() === (wifi.currentSsid || '').toLowerCase();
                const isSelected = selectedSsid === net.ssid;
                return (
                  <button
                    key={`${net.ssid}-${net.channel}`}
                    type="button"
                    onClick={() => handlePickScanned(net)}
                    className={`w-full text-left flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/45 shadow-sm'
                        : 'bg-emerald-950/[0.03] dark:bg-white/[0.03] border-emerald-950/8 dark:border-emerald-300/10 hover:border-emerald-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`p-2 rounded-xl ${
                          isCurrent
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-emerald-950/8 dark:bg-white/8 text-emerald-900/70 dark:text-emerald-100/70'
                        }`}
                      >
                        <Wifi className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#0F2F26] dark:text-white truncate">
                            {net.ssid}
                          </span>
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/18 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              Aktif
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-emerald-950/55 dark:text-emerald-200/55 flex items-center gap-2 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            {net.secure ? (
                              <Lock className="w-3 h-3" />
                            ) : (
                              <Unlock className="w-3 h-3" />
                            )}
                            {net.secure ? 'WPA2 / Terproteksi' : 'Terbuka'}
                          </span>
                          <span>• Ch {net.channel || 6}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs font-mono-num text-emerald-950/60 dark:text-emerald-200/60">
                        {net.rssi} dBm
                      </span>
                      <SignalBars rssi={net.rssi} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Switch / Connect Form */}
          <form
            onSubmit={handleSubmitSwitch}
            className="rounded-2xl p-4 bg-emerald-950/[0.04] dark:bg-black/25 border border-emerald-950/10 dark:border-emerald-300/12 space-y-3.5"
          >
            <p className="text-xs font-semibold text-[#0F2F26] dark:text-emerald-100">
              Sambungkan ESP32-C3 ke Jaringan Baru
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                  Nama Wi-Fi (SSID)
                </label>
                <input
                  type="text"
                  required
                  value={selectedSsid}
                  onChange={(e) => setSelectedSsid(e.target.value)}
                  placeholder="Pilih di atas atau ketik SSID..."
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                  Kata Sandi Wi-Fi
                </label>
                <div className="relative">
                  <input
                    type={showSwitchPass ? 'text' : 'password'}
                    value={switchPassword}
                    onChange={(e) => setSwitchPassword(e.target.value)}
                    placeholder="Kosongkan jika Wi-Fi terbuka"
                    className="w-full pl-3 pr-9 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSwitchPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-900/50 dark:text-emerald-200/50 hover:text-emerald-700 dark:hover:text-emerald-200 cursor-pointer"
                    aria-label="Tampilkan sandi"
                  >
                    {showSwitchPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {formError && (
              <p className="text-xs text-rose-600 dark:text-rose-300">{formError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-emerald-950/75 dark:text-emerald-100/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveOnSwitch}
                  onChange={(e) => setSaveOnSwitch(e.target.checked)}
                  className="rounded accent-emerald-600"
                />
                <span>Simpan juga ke Daftar Wi-Fi Cadangan</span>
              </label>

              <button
                type="submit"
                disabled={busySwitch}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2E26] hover:bg-[#154034] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06140F] text-xs font-semibold shadow-md transition cursor-pointer disabled:opacity-55"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{busySwitch ? 'Mengirim...' : 'Ganti Wi-Fi Sekarang'}</span>
              </button>
            </div>
          </form>

          {/* 2.4 GHz Hardware Tip */}
          <div className="flex items-start gap-2.5 text-[11px] text-emerald-950/60 dark:text-emerald-200/60">
            <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Catatan ESP32-C3:</strong> Mikrokontroler ESP32-C3 hanya mendukung jaringan
              Wi-Fi <strong>2.4 GHz</strong> (tidak dapat tersambung ke SSID khusus 5 GHz).
            </span>
          </div>
        </section>

        {/* RIGHT CARD: Saved Wi-Fi List (Multi-WiFi Fallback) */}
        <section className="xl:col-span-5 glass-card rounded-[24px] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
                Daftar Wi-Fi Tersimpan ({savedEntries.length})
              </h2>
              <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60 mt-0.5">
                ESP32-C3 otomatis berpindah ke jaringan lain di daftar ini jika Wi-Fi utama terputus
              </p>
            </div>

            <div className="space-y-2.5">
              {savedEntries.length === 0 ? (
                <div className="p-5 rounded-2xl border border-dashed border-emerald-950/15 dark:border-emerald-300/15 text-center text-xs text-emerald-950/55 dark:text-emerald-200/55">
                  Belum ada Wi-Fi cadangan tersimpan. Tambahkan di bawah agar alat mudah berpindah jaringan.
                </div>
              ) : (
                savedEntries.map((net, idx) => {
                  const isActive =
                    (net.ssid || '').toLowerCase() === (wifi.currentSsid || '').toLowerCase();
                  return (
                    <div
                      key={net.id}
                      className="flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl bg-emerald-950/[0.04] dark:bg-white/[0.04] border border-emerald-950/10 dark:border-emerald-300/12"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono-num font-bold flex items-center justify-center shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F2F26] dark:text-white truncate">
                            {net.ssid}
                          </p>
                          <p className="text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                            {isActive ? 'Sedang digunakan ESP32-C3' : 'Siap dihubungkan'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isActive && (
                          <button
                            type="button"
                            disabled={busySwitch}
                            onClick={() => handleQuickConnectSaved(net)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer transition"
                          >
                            Pakai
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await onRemoveSavedWifi(net.id, net.ssid);
                            onNotify(`Wi-Fi "${net.ssid}" dihapus dari daftar tersimpan.`);
                          }}
                          className="p-1.5 rounded-lg text-rose-600/75 dark:text-rose-300/75 hover:bg-rose-500/12 cursor-pointer transition"
                          title="Hapus dari daftar"
                          aria-label={`Hapus ${net.ssid}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Add Saved Wi-Fi Form */}
            <form
              onSubmit={handleAddSaved}
              className="pt-4 border-t border-emerald-950/10 dark:border-emerald-300/12 space-y-2.5"
            >
              <p className="text-xs font-semibold text-[#0F2F26] dark:text-emerald-100">
                Tambah Wi-Fi Cadangan Baru
              </p>
              <input
                type="text"
                required
                value={newSsid}
                onChange={(e) => setNewSsid(e.target.value)}
                placeholder="Nama SSID (mis. Hotspot_HP_Saya)"
                className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <div className="relative">
                <input
                  type={showNewPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kata sandi Wi-Fi"
                  className="w-full pl-3 pr-9 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-900/50 dark:text-emerald-200/50 cursor-pointer"
                >
                  {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={busyAdd}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{busyAdd ? 'Menyimpan...' : 'Tambahkan ke Daftar Wi-Fi'}</span>
              </button>
            </form>
          </div>

          {/* Failsafe Explanation Card */}
          <div className="rounded-2xl p-4 bg-amber-500/[0.09] border border-amber-500/25 flex items-start gap-3">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-amber-950 dark:text-amber-200">
              <strong>Auto-Fallback Aman:</strong> Jika alat dibawa ke tempat baru tanpa Wi-Fi yang
              dikenal, ESP32-C3 otomatis membuka hotspot{' '}
              <code className="font-mono-num">Tahtagarden-Setup</code> agar Anda tetap bisa
              mengganti Wi-Fi dari HP.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
