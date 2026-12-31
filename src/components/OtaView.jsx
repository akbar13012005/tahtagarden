import { useState, useRef, useEffect } from 'react';
import {
  CloudUpload,
  CheckCircle2,
  ShieldAlert,
  RefreshCw,
  Github,
  Link2,
  FileCode2,
  Cpu,
  Wifi,
  Sparkles,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  loadGitHubConfig,
  saveGitHubConfig,
  computeFileSha256,
  uploadFirmwareToGitHub,
  listGitHubFirmwares,
  sanitizeVersionName,
} from '../lib/githubOta';

export function OtaView({ data, fbConnected, onDispatchOta, onResetOta, onNotify }) {
  const { device, ota, otaHistory } = data;
  const [sourceMode, setSourceMode] = useState('github'); // 'github' | 'url'
  const [ghConfig, setGhConfig] = useState(() => loadGitHubConfig());
  const [showGhForm, setShowGhForm] = useState(
    () => !(loadGitHubConfig().owner && loadGitHubConfig().repo && loadGitHubConfig().token)
  );

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileSha, setFileSha] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [targetVersion, setTargetVersion] = useState('v1.3.0');
  const [releaseNotes, setReleaseNotes] = useState(
    'Optimasi kalibrasi sensor YL-69 & kestabilan koneksi Wi-Fi ESP32-C3'
  );
  const [directUrl, setDirectUrl] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [cloudFiles, setCloudFiles] = useState([]);
  const [checkingCloud, setCheckingCloud] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    setGhConfig(loadGitHubConfig());
  }, []);

  const handleFileSelect = async (file) => {
    if (!file) return;
    setErrorMsg('');
    if (!file.name.toLowerCase().endsWith('.bin')) {
      setErrorMsg('Format file tidak valid. Harap pilih file firmware berekstensi .bin');
      return;
    }
    setSelectedFile(file);
    try {
      const hash = await computeFileSha256(file);
      setFileSha(hash);
    } catch {
      setFileSha('');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleSaveGhConfig = () => {
    const saved = saveGitHubConfig(ghConfig);
    setGhConfig(saved);
    setShowGhForm(false);
    onNotify('Konfigurasi GitHub OTA tersimpan lokal di browser Anda.');
  };

  const handleCheckCloud = async () => {
    setErrorMsg('');
    setCheckingCloud(true);
    try {
      const list = await listGitHubFirmwares(ghConfig);
      setCloudFiles(list);
      onNotify(
        list.length > 0
          ? `Ditemukan ${list.length} file firmware .bin di repositori GitHub.`
          : 'Folder firmware/ di repositori GitHub masih kosong.'
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memeriksa daftar firmware cloud.');
    } finally {
      setCheckingCloud(false);
    }
  };

  const handleStartOta = async () => {
    setErrorMsg('');
    const cleanVer = sanitizeVersionName(targetVersion);

    if (sourceMode === 'github') {
      if (!selectedFile) {
        setErrorMsg('Pilih atau tarik file firmware (.bin) terlebih dahulu.');
        return;
      }
      if (!ghConfig.owner || !ghConfig.repo || !ghConfig.token) {
        setShowGhForm(true);
        setErrorMsg(
          'Lengkapi konfigurasi Repository GitHub & Token (PAT) agar file .bin bisa langsung diunggah.'
        );
        return;
      }

      setUploading(true);
      try {
        const uploaded = await uploadFirmwareToGitHub({
          file: selectedFile,
          version: cleanVer,
          config: ghConfig,
          onStage: (msg) => setUploadStage(msg),
        });

        setUploadStage('Mengirim perintah Update OTA ke Firebase RTDB...');
        await onDispatchOta({
          targetVersion: uploaded.version,
          firmwareUrl: uploaded.firmwareUrl,
          fileName: uploaded.fileName,
          fileSizeKb: uploaded.fileSizeKb,
          sha256: uploaded.sha256,
          releaseNotes,
        });

        onNotify(`Firmware ${uploaded.fileName} berhasil diunggah & perintah OTA dikirim ke ESP32-C3!`);
        setSelectedFile(null);
        setFileSha('');
      } catch (err) {
        setErrorMsg(err?.message || 'Proses unggah & kirim OTA gagal.');
      } finally {
        setUploading(false);
        setUploadStage('');
      }
    } else {
      const url = directUrl.trim();
      if (!url || !url.startsWith('https://')) {
        setErrorMsg('Masukkan tautan HTTPS langsung ke file .bin (mis. raw GitHub / GitHub Releases).');
        return;
      }
      setUploading(true);
      setUploadStage('Mengirim perintah Update OTA ke Firebase RTDB...');
      try {
        const fileName = url.split('/').pop() || `tahtagarden_${cleanVer}.bin`;
        await onDispatchOta({
          targetVersion: cleanVer,
          firmwareUrl: url,
          fileName,
          fileSizeKb: 0,
          sha256: '',
          releaseNotes,
        });
        onNotify(`Perintah OTA (${cleanVer}) berhasil dikirim ke ESP32-C3!`);
      } catch (err) {
        setErrorMsg(err?.message || 'Gagal mengirim perintah OTA ke Firebase.');
      } finally {
        setUploading(false);
        setUploadStage('');
      }
    }
  };

  const handleDeployCloudItem = async (item) => {
    setErrorMsg('');
    const verMatch = item.name.match(/v\d+\.\d+(?:\.\d+)?/i);
    const inferredVer = verMatch ? verMatch[0] : targetVersion;
    try {
      await onDispatchOta({
        targetVersion: sanitizeVersionName(inferredVer),
        firmwareUrl: item.downloadUrl,
        fileName: item.name,
        fileSizeKb: item.sizeKb,
        sha256: '',
        releaseNotes: `Deploy ulang dari GitHub Cloud (${item.name})`,
      });
      onNotify(`Perintah OTA untuk ${item.name} dikirim ke ESP32-C3.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal mengirim perintah OTA.');
    }
  };

  const progressPct = Math.max(0, Math.min(100, Number(ota.progress || 0)));
  const otaStatus = ota.status || 'idle';
  const isBusyOta = ota.command || ['pending', 'downloading', 'flashing'].includes(otaStatus);

  const historyList = Object.entries(otaHistory || {})
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const ghConfigured = Boolean(ghConfig.owner && ghConfig.repo && ghConfig.token);

  return (
    <div className="space-y-5">
      {/* Top 3 Sleek Status Cards (exact Tahtagarden OTA layout) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Versi Terpasang</span>
            <FileCode2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-num text-[#0F2F26] dark:text-white">
            {device.firmwareVersion || 'v1.2.0'}
          </p>
          <p className="mt-1 text-xs text-emerald-950/60 dark:text-emerald-200/60">
            Stabil • Berjalan pada {device.board || 'ESP32-C3'}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Perangkat Target</span>
            <Cpu className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F2F26] dark:text-white">
            {device.board || 'ESP32-C3'}
          </p>
          <p className="mt-1 text-xs text-emerald-950/60 dark:text-emerald-200/60">
            Flash {device.flashSize || '4MB'} • Partisi OTA Siap
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-emerald-950/60 dark:text-emerald-200/60">
            <span>Status Koneksi</span>
            <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                isBusyOta
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                  : fbConnected
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isBusyOta
                    ? 'bg-amber-400 animate-pulse'
                    : fbConnected
                    ? 'bg-emerald-400'
                    : 'bg-rose-400'
                }`}
              />
              {isBusyOta
                ? 'Proses OTA Aktif'
                : fbConnected
                ? 'Siap Update'
                : 'RTDB Terputus'}
            </span>
          </div>
          <p className="mt-1.5 text-xs font-mono-num text-emerald-950/60 dark:text-emerald-200/60">
            Wi-Fi RSSI {device.rssi || -58} dBm • Firebase Live
          </p>
        </div>
      </div>

      {/* Main 2-Column Bento Grid: Left Upload/Deploy (60%), Right Version History (40%) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* LEFT UPLOAD & PROGRESS CARD */}
        <section className="xl:col-span-7 glass-card rounded-[24px] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
                Unggah Firmware Baru (.bin)
              </h2>
              <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60 mt-0.5">
                Upload file .bin gratis via GitHub → ESP32-C3 otomatis mengunduh &amp; memasang via Firebase RTDB
              </p>
            </div>

            {/* Source Method Switch */}
            <div className="inline-flex p-1 rounded-xl bg-emerald-950/[0.06] dark:bg-white/[0.06] text-xs">
              <button
                type="button"
                onClick={() => setSourceMode('github')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  sourceMode === 'github'
                    ? 'bg-[#0F2E26] text-white dark:bg-emerald-500 dark:text-[#06140F]'
                    : 'text-emerald-950/70 dark:text-emerald-200/70'
                }`}
              >
                <Github className="w-3.5 h-3.5" />
                Upload .bin
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('url')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  sourceMode === 'url'
                    ? 'bg-[#0F2E26] text-white dark:bg-emerald-500 dark:text-[#06140F]'
                    : 'text-emerald-950/70 dark:text-emerald-200/70'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                URL .bin
              </button>
            </div>
          </div>

          {sourceMode === 'github' ? (
            <>
              {/* Collapsible GitHub Repo Settings Banner */}
              <div className="rounded-2xl border border-emerald-950/10 dark:border-emerald-300/15 bg-emerald-950/[0.03] dark:bg-white/[0.03] p-3.5">
                <button
                  type="button"
                  onClick={() => setShowGhForm((s) => !s)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[#0F2F26] dark:text-emerald-100 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Github className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    {ghConfigured
                      ? `Tujuan GitHub: ${ghConfig.owner}/${ghConfig.repo} (${ghConfig.folder}/)`
                      : 'Atur Repository GitHub untuk Upload .bin Otomatis'}
                  </span>
                  {showGhForm ? (
                    <ChevronUp className="w-4 h-4 opacity-70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 opacity-70" />
                  )}
                </button>

                {showGhForm && (
                  <div className="mt-3 pt-3 border-t border-emerald-950/10 dark:border-emerald-300/10 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                          Username / Owner GitHub
                        </label>
                        <input
                          type="text"
                          value={ghConfig.owner}
                          onChange={(e) => setGhConfig({ ...ghConfig, owner: e.target.value })}
                          placeholder="mis. tahtasoraya"
                          className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                          Nama Repository (Publik)
                        </label>
                        <input
                          type="text"
                          value={ghConfig.repo}
                          onChange={(e) => setGhConfig({ ...ghConfig, repo: e.target.value })}
                          placeholder="mis. tahtagarden"
                          className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                          Branch
                        </label>
                        <input
                          type="text"
                          value={ghConfig.branch}
                          onChange={(e) => setGhConfig({ ...ghConfig, branch: e.target.value })}
                          placeholder="main"
                          className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-emerald-950/65 dark:text-emerald-200/65 mb-1">
                          GitHub Personal Access Token (disimpan lokal di browser, tidak di-commit)
                        </label>
                        <input
                          type="password"
                          value={ghConfig.token}
                          onChange={(e) => setGhConfig({ ...ghConfig, token: e.target.value })}
                          placeholder="ghp_... atau github_pat_... (izin Contents: Read & Write)"
                          className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                        File .bin akan diunggah ke folder <code className="font-mono-num">{ghConfig.folder || 'firmware'}/</code>.
                      </p>
                      <button
                        type="button"
                        onClick={handleSaveGhConfig}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0F2E26] dark:bg-emerald-500 text-white dark:text-[#06140F] text-xs font-semibold cursor-pointer hover:opacity-90"
                      >
                        Simpan Konfigurasi
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Dashed Emerald Drag-and-Drop Upload Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-2xl border-2 border-dashed p-7 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-emerald-400 bg-emerald-500/12 scale-[1.005]'
                    : 'border-emerald-700/25 dark:border-emerald-400/25 bg-emerald-500/[0.03] hover:bg-emerald-500/[0.07]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".bin"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                />
                <div className="mx-auto w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-3">
                  <CloudUpload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#0F2F26] dark:text-emerald-50">
                  Tarik &amp; lepas file firmware (<code className="font-mono-num">.bin</code>) di sini
                </p>
                <p className="text-xs text-emerald-950/55 dark:text-emerald-200/55 mt-1">
                  Hasil kompilasi Arduino IDE (Sketch → Export Compiled Binary) atau PlatformIO
                </p>
                <span className="inline-block mt-3.5 px-4 py-1.5 rounded-xl bg-emerald-950/8 dark:bg-white/10 border border-emerald-950/10 dark:border-emerald-300/15 text-xs font-semibold text-[#0F2F26] dark:text-emerald-100">
                  Pilih File .bin
                </span>
              </div>

              {/* Selected .bin File Chip */}
              {selectedFile && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="font-mono-num font-semibold text-[#0F2F26] dark:text-emerald-100 truncate">
                      {selectedFile.name}
                    </span>
                    <span className="text-emerald-950/60 dark:text-emerald-200/65 shrink-0 font-mono-num">
                      ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)
                    </span>
                  </div>
                  {fileSha && (
                    <span className="text-[11px] font-mono-num text-emerald-800/70 dark:text-emerald-300/70">
                      SHA256: {fileSha.slice(0, 12)}…
                    </span>
                  )}
                </div>
              )}
            </>
          ) : (
            <div>
              <label className="block text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75 mb-1.5">
                Tautan Langsung File Firmware (.bin HTTPS)
              </label>
              <input
                type="url"
                value={directUrl}
                onChange={(e) => setDirectUrl(e.target.value)}
                placeholder="https://raw.githubusercontent.com/username/tahtagarden/main/firmware/tahtagarden_v1.3.0.bin"
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-mono-num bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <p className="mt-1.5 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                Cocok jika file <code className="font-mono-num">.bin</code> sudah Anda unggah secara manual ke GitHub Releases atau folder repositori.
              </p>
            </div>
          )}

          {/* Version & Release Notes Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75 mb-1">
                Versi Firmware Baru
              </label>
              <input
                type="text"
                value={targetVersion}
                onChange={(e) => setTargetVersion(e.target.value)}
                placeholder="v1.3.0"
                className="w-full px-3 py-2 rounded-xl text-xs font-mono-num bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75 mb-1">
                Catatan Perubahan (Changelog)
              </label>
              <input
                type="text"
                value={releaseNotes}
                onChange={(e) => setReleaseNotes(e.target.value)}
                placeholder="Catatan pembaruan program..."
                className="w-full px-3 py-2 rounded-xl text-xs bg-white/85 dark:bg-black/30 border border-emerald-950/15 dark:border-emerald-300/15 text-[#0F2F26] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Real-Time OTA Progress Strip */}
          <div className="rounded-2xl p-4 bg-emerald-950/[0.04] dark:bg-black/25 border border-emerald-950/8 dark:border-emerald-300/12 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#0F2F26] dark:text-emerald-50">
                {uploadStage || ota.message || 'Menunggu perintah pembaruan OTA...'}
              </span>
              <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-300">
                {uploading ? '...' : `${progressPct}%`}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-emerald-950/10 dark:bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 ${
                  uploading || isBusyOta ? 'animate-pulse' : ''
                }`}
                style={{ width: `${uploading ? 38 : progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
              <span>Verifikasi → Unduh ({progressPct}%) → Flash &amp; Restart Otomatis</span>
              {otaStatus !== 'idle' && (
                <button
                  type="button"
                  onClick={onResetOta}
                  className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Status
                </button>
              )}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={uploading}
              onClick={handleStartOta}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2E26] hover:bg-[#154034] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#06150F] text-sm font-semibold shadow-lg shadow-emerald-900/20 transition cursor-pointer disabled:opacity-55"
            >
              <Sparkles className="w-4 h-4" />
              <span>{uploading ? 'Memproses OTA...' : 'Mulai Update OTA'}</span>
            </button>

            <button
              type="button"
              disabled={checkingCloud}
              onClick={handleCheckCloud}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-950/15 dark:border-emerald-300/20 bg-white/60 dark:bg-white/[0.05] hover:bg-emerald-500/10 text-[#0F2F26] dark:text-emerald-100 text-sm font-medium transition cursor-pointer disabled:opacity-55"
            >
              <RefreshCw className={`w-4 h-4 ${checkingCloud ? 'animate-spin' : ''}`} />
              <span>Cek Versi Cloud</span>
            </button>
          </div>

          {/* Cloud Firmware List from GitHub (shown after checking) */}
          {cloudFiles.length > 0 && (
            <div className="pt-2 space-y-2">
              <p className="text-xs font-semibold text-[#0F2F26] dark:text-emerald-100">
                File .bin Tersedia di GitHub Cloud ({cloudFiles.length})
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {cloudFiles.map((item) => (
                  <div
                    key={item.sha || item.name}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-950/[0.04] dark:bg-white/[0.04] border border-emerald-950/8 dark:border-emerald-300/10 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-mono-num font-medium text-[#0F2F26] dark:text-emerald-50 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-emerald-950/55 dark:text-emerald-200/55">
                        {item.sizeKb} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeployCloudItem(item)}
                      className="shrink-0 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Pasang
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT VERSION HISTORY & SAFETY CARD */}
        <section className="xl:col-span-5 glass-card rounded-[24px] p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-[#0F2F26] dark:text-white">
              Riwayat &amp; Catatan Versi
            </h2>
            <p className="text-xs text-emerald-950/60 dark:text-emerald-200/60 mt-0.5">
              Jejak rilis firmware yang pernah dikirim ke ESP32-C3
            </p>

            <div className="mt-5 relative pl-5 space-y-5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-emerald-800/20 dark:before:bg-emerald-300/20">
              {historyList.map((entry, idx) => {
                const isActiveVer =
                  entry.version === device.firmwareVersion || entry.status === 'active';
                const isQueued = entry.status === 'queued';
                return (
                  <div key={entry.id || idx} className="relative">
                    <span
                      className={`absolute -left-5 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#0d1c17] ${
                        isActiveVer
                          ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]'
                          : isQueued
                          ? 'bg-amber-400 shadow-[0_0_10px_#fbbf24]'
                          : 'bg-emerald-900/35 dark:bg-emerald-200/35'
                      }`}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold font-mono-num text-[#0F2F26] dark:text-white">
                        {entry.version}
                      </span>
                      {isActiveVer && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          Aktif
                        </span>
                      )}
                      {isQueued && !isActiveVer && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/18 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          Terkirim
                        </span>
                      )}
                      {entry.sizeKb > 0 && (
                        <span className="text-[11px] font-mono-num text-emerald-950/50 dark:text-emerald-200/50">
                          • {entry.sizeKb} KB
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-emerald-950/70 dark:text-emerald-100/70 leading-relaxed">
                      {entry.notes}
                    </p>
                    {entry.fileName && (
                      <p className="mt-0.5 text-[11px] font-mono-num text-emerald-950/45 dark:text-emerald-200/45 truncate">
                        {entry.fileName}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Safety Warning Box */}
          <div className="rounded-2xl p-4 bg-amber-500/[0.1] border border-amber-500/30 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-amber-950 dark:text-amber-200">
              <p className="font-semibold">Keamanan Pembaruan OTA</p>
              <p className="mt-0.5 opacity-90">
                Jangan matikan daya ESP32-C3 selama proses OTA berlangsung. Pompa otomatis
                dimatikan sebelum perangkat memulai *flashing* dan *restart*.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
