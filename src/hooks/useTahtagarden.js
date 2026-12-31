import { useEffect, useState, useCallback, useRef } from 'react';
import { ref, onValue, update, set, push } from 'firebase/database';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { db, auth, getSecondaryAuth, DB_ROOT } from '../lib/firebase';
import { createInitialFirebaseData, formatTimeWib } from '../lib/defaultData';

const FALLBACK_DATA = createInitialFirebaseData();

function mergeWithDefaults(remote) {
  if (!remote || typeof remote !== 'object') return createInitialFirebaseData();
  const base = createInitialFirebaseData();
  return {
    device: { ...base.device, ...(remote.device || {}) },
    sensors: { ...base.sensors, ...(remote.sensors || {}) },
    calibration: { ...base.calibration, ...(remote.calibration || {}) },
    control: { ...base.control, ...(remote.control || {}) },
    ota: { ...base.ota, ...(remote.ota || {}) },
    wifi: {
      ...base.wifi,
      ...(remote.wifi || {}),
      pendingSwitch: {
        ...base.wifi.pendingSwitch,
        ...(remote.wifi?.pendingSwitch || {}),
      },
      scannedNetworks: Array.isArray(remote.wifi?.scannedNetworks)
        ? remote.wifi.scannedNetworks
        : base.wifi.scannedNetworks,
      savedNetworks:
        remote.wifi && 'savedNetworks' in remote.wifi
          ? remote.wifi.savedNetworks || {}
          : base.wifi.savedNetworks,
    },
    weekly: Array.isArray(remote.weekly) && remote.weekly.length ? remote.weekly : base.weekly,
    otaHistory: remote.otaHistory || base.otaHistory,
    admins: remote.admins || {},
    security: { ...base.security, ...(remote.security || {}) },
    logs: remote.logs || base.logs,
    history: remote.history || {},
  };
}

export function useTahtagarden() {
  const [data, setData] = useState(FALLBACK_DATA);
  const [fbConnected, setFbConnected] = useState(false);
  const [hasRemoteData, setHasRemoteData] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastSyncAt, setLastSyncAt] = useState(null);

  // Firebase Auth state
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState(() => {
    try {
      return localStorage.getItem('tahtagarden_guest_mode') === 'true';
    } catch {
      return false;
    }
  });

  // Live manual/pump timer
  const pumpStartedAtRef = useRef(null);
  const [pumpElapsedSec, setPumpElapsedSec] = useState(0);

  // Listen to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Listen to Firebase RTDB connection state
  useEffect(() => {
    const connRef = ref(db, '.info/connected');
    const unsub = onValue(connRef, (snap) => {
      setFbConnected(Boolean(snap.val()));
    });
    return () => unsub();
  }, []);

  // Listen to /tahtagarden Realtime Database node
  useEffect(() => {
    if (!authReady) return;
    if (!user && !guestMode) {
      setLoading(false);
      return;
    }

    const rootRef = ref(db, DB_ROOT);
    const unsub = onValue(
      rootRef,
      (snap) => {
        const val = snap.val();
        setDbError(null);
        setLoading(false);
        setLastSyncAt(new Date());
        if (!val) {
          setHasRemoteData(false);
          setData(createInitialFirebaseData());
        } else {
          setHasRemoteData(true);
          setData(mergeWithDefaults(val));
        }
      },
      (err) => {
        setLoading(false);
        setDbError(err?.message || 'Gagal membaca Firebase Realtime Database.');
      }
    );

    return () => unsub();
  }, [authReady, user, guestMode]);

  // Pump active timer display
  useEffect(() => {
    if (data.control.pumpState) {
      if (!pumpStartedAtRef.current) {
        pumpStartedAtRef.current = Date.now();
      }
      const interval = setInterval(() => {
        setPumpElapsedSec(Math.floor((Date.now() - pumpStartedAtRef.current) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    } else {
      pumpStartedAtRef.current = null;
      setPumpElapsedSec(0);
    }
  }, [data.control.pumpState]);

  const enterGuestMode = useCallback(() => {
    localStorage.setItem('tahtagarden_guest_mode', 'true');
    setGuestMode(true);
  }, []);

  const exitGuestMode = useCallback(() => {
    localStorage.removeItem('tahtagarden_guest_mode');
    setGuestMode(false);
  }, []);

  const loginWithEmail = useCallback(async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    localStorage.removeItem('tahtagarden_guest_mode');
    setGuestMode(false);
    return cred.user;
  }, []);

  // Listen to /tahtagarden/security even before login so AuthGate knows if public signup is open
  const [allowPublicSignup, setAllowPublicSignupState] = useState(true);
  useEffect(() => {
    const secRef = ref(db, `${DB_ROOT}/security/allowPublicSignup`);
    const unsub = onValue(
      secRef,
      (snap) => {
        const val = snap.val();
        if (typeof val === 'boolean') setAllowPublicSignupState(val);
      },
      () => {
        // Ignore permission error before auth when rules require auth != null
      }
    );
    return () => unsub();
  }, []);

  // Auto-register the very first logged-in Firebase Auth user as Super Admin if /admins is empty
  useEffect(() => {
    if (!user || loading || !hasRemoteData) return;
    const adminsMap = data.admins || {};
    if (Object.keys(adminsMap).length === 0) {
      const firstAdmin = {
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Admin Utama',
        email: user.email || '',
        role: 'super_admin',
        active: true,
        addedBy: 'Sistem (Admin Pertama)',
        createdAt: Date.now(),
      };
      set(ref(db, `${DB_ROOT}/admins/${user.uid}`), firstAdmin).catch(() => {});
    }
  }, [user, loading, hasRemoteData, data.admins]);

  const registerWithEmail = useCallback(async (email, password, displayName = '') => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanName = displayName.trim() || email.trim().split('@')[0];
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    }
    const now = Date.now();
    await set(ref(db, `${DB_ROOT}/admins/${cred.user.uid}`), {
      uid: cred.user.uid,
      name: cleanName,
      email: cred.user.email || email.trim(),
      role: Object.keys(data.admins || {}).length === 0 ? 'super_admin' : 'admin',
      active: true,
      addedBy: 'Pendaftaran Mandiri',
      createdAt: now,
    }).catch(() => {});
    localStorage.removeItem('tahtagarden_guest_mode');
    setGuestMode(false);
    return cred.user;
  }, [data.admins]);

  const sendPasswordReset = useCallback(async (email) => {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) throw new Error('Masukkan alamat email terlebih dahulu.');
    await sendPasswordResetEmail(auth, cleanEmail);
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem('tahtagarden_guest_mode');
    setGuestMode(false);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, []);

  const appendLog = useCallback(async (type, title, detail) => {
    const entry = {
      time: formatTimeWib(),
      type,
      title,
      detail,
      timestamp: Date.now(),
    };
    try {
      await push(ref(db, `${DB_ROOT}/logs`), entry);
    } catch {
      // Fallback update local state if write blocked
      setData((prev) => ({
        ...prev,
        logs: {
          ...prev.logs,
          [`local_${Date.now()}`]: entry,
        },
      }));
    }
  }, []);

  const seedInitialData = useCallback(async () => {
    const fresh = createInitialFirebaseData();
    await set(ref(db, DB_ROOT), fresh);
    setHasRemoteData(true);
    setDbError(null);
    return fresh;
  }, []);

  /**
   * Switch between Automatic (YL-69 sensor-driven) and Manual (ignores sensor data).
   */
  const setControlMode = useCallback(
    async (nextMode) => {
      if (nextMode !== 'auto' && nextMode !== 'manual') return;
      const updates = { mode: nextMode };

      if (nextMode === 'auto') {
        const { soilPercent } = data.sensors;
        const { dryThreshold, wetThreshold, pumpState } = data.control;
        let autoPump = pumpState;
        if (soilPercent < dryThreshold) autoPump = true;
        else if (soilPercent >= wetThreshold) autoPump = false;
        updates.manualPump = false;
        updates.pumpState = autoPump;
      }

      setData((prev) => ({
        ...prev,
        control: { ...prev.control, ...updates },
      }));

      await update(ref(db, `${DB_ROOT}/control`), updates);
      await appendLog(
        'mode',
        nextMode === 'manual' ? 'Beralih ke Mode Manual' : 'Beralih ke Mode Otomatis',
        nextMode === 'manual'
          ? 'Pompa kini dikontrol langsung dari web tanpa dipengaruhi data sensor YL-69'
          : `Pompa kembali mengikuti sensor YL-69 (Kering < ${data.control.dryThreshold}%, Basah >= ${data.control.wetThreshold}%)`
      );
    },
    [data.sensors, data.control, appendLog]
  );

  /**
   * Turn DC 5V Pump ON or OFF directly in Manual Mode — completely independent of sensor data.
   */
  const setManualPump = useCallback(
    async (turnOn) => {
      const nextState = Boolean(turnOn);
      const nowTime = formatTimeWib();
      const durationSec =
        !nextState && pumpStartedAtRef.current
          ? Math.max(1, Math.round((Date.now() - pumpStartedAtRef.current) / 1000))
          : data.control.lastDurationSec;

      const updates = {
        mode: 'manual',
        manualPump: nextState,
        pumpState: nextState,
        ...(nextState
          ? {}
          : {
              lastWateredAt: nowTime,
              lastDurationSec: durationSec,
            }),
      };

      setData((prev) => ({
        ...prev,
        control: { ...prev.control, ...updates },
      }));

      await update(ref(db, `${DB_ROOT}/control`), updates);
      await appendLog(
        nextState ? 'water_on' : 'water_off',
        nextState ? 'Pompa Dihidupkan (Manual)' : 'Pompa Dimatikan (Manual)',
        nextState
          ? 'Kontrol langsung dari website — mengabaikan pembacaan sensor kelembapan'
          : `Pompa dimatikan manual setelah berjalan ${durationSec} detik`
      );
    },
    [data.control.lastDurationSec, appendLog]
  );

  const updateThresholds = useCallback(
    async ({ dryThreshold, wetThreshold, maxRunSeconds }) => {
      const safeDry = Math.max(10, Math.min(80, Number(dryThreshold)));
      const safeWet = Math.max(safeDry + 10, Math.min(95, Number(wetThreshold)));
      const safeMax = Math.max(15, Math.min(600, Number(maxRunSeconds ?? data.control.maxRunSeconds)));

      const updates = {
        dryThreshold: safeDry,
        wetThreshold: safeWet,
        maxRunSeconds: safeMax,
      };

      // Re-evaluate pump immediately if currently in auto mode
      if (data.control.mode === 'auto') {
        if (data.sensors.soilPercent < safeDry) updates.pumpState = true;
        else if (data.sensors.soilPercent >= safeWet) updates.pumpState = false;
      }

      setData((prev) => ({
        ...prev,
        control: { ...prev.control, ...updates },
      }));

      await update(ref(db, `${DB_ROOT}/control`), updates);
      await appendLog(
        'system',
        'Ambang Batas Otomasi Diperbarui',
        `Batas kering < ${safeDry}% (Pompa ON) • Batas basah >= ${safeWet}% (Pompa OFF)`
      );
    },
    [data.control, data.sensors.soilPercent, appendLog]
  );

  const updateCalibration = useCallback(async (calibrationPatch) => {
    setData((prev) => ({
      ...prev,
      calibration: { ...prev.calibration, ...calibrationPatch },
    }));
    await update(ref(db, `${DB_ROOT}/calibration`), calibrationPatch);
  }, []);

  /**
   * Simulate sensor readings to test Auto vs Manual behavior directly against Firebase RTDB.
   */
  const simulateSensors = useCallback(
    async ({ soilPercent, temperature, humidity }) => {
      const clampedSoil = Math.max(0, Math.min(100, Math.round(soilPercent)));
      const { adcDry, adcWet } = data.calibration;
      const soilRaw = Math.round(adcDry - (clampedSoil / 100) * (adcDry - adcWet));

      const sensorUpdates = {
        soilRaw,
        soilPercent: clampedSoil,
        temperature: Number(Number(temperature).toFixed(1)),
        humidity: Math.max(0, Math.min(100, Math.round(humidity))),
      };

      const rootUpdates = {
        [`${DB_ROOT}/sensors`]: sensorUpdates,
        [`${DB_ROOT}/device/lastSeen`]: Date.now(),
        [`${DB_ROOT}/device/online`]: true,
      };

      // ONLY evaluate pump automatically when mode === 'auto'!
      // In 'manual' mode, sensor readings NEVER override pumpState!
      let autoActionLog = null;
      if (data.control.mode === 'auto') {
        if (clampedSoil < data.control.dryThreshold && !data.control.pumpState) {
          rootUpdates[`${DB_ROOT}/control/pumpState`] = true;
          autoActionLog = [
            'water_on',
            'Pompa Aktif (Otomatis)',
            `Sensor YL-69 mendeteksi tanah kering (${clampedSoil}% < ${data.control.dryThreshold}%)`,
          ];
        } else if (clampedSoil >= data.control.wetThreshold && data.control.pumpState) {
          rootUpdates[`${DB_ROOT}/control/pumpState`] = false;
          rootUpdates[`${DB_ROOT}/control/lastWateredAt`] = formatTimeWib();
          autoActionLog = [
            'water_off',
            'Tanah Basah — Pompa Mati',
            `Sensor YL-69 mencapai ${clampedSoil}% (>= ${data.control.wetThreshold}%)`,
          ];
        }
      }

      await update(ref(db), rootUpdates);
      if (autoActionLog) {
        await appendLog(autoActionLog[0], autoActionLog[1], autoActionLog[2]);
      }
    },
    [data.calibration, data.control, appendLog]
  );

  /**
   * Dispatches OTA update payload to Firebase RTDB so ESP32-C3 automatically downloads & flashes .bin.
   */
  const dispatchOtaUpdate = useCallback(
    async ({ targetVersion, firmwareUrl, fileName, fileSizeKb, sha256, releaseNotes }) => {
      const now = Date.now();
      const otaPayload = {
        command: true,
        targetVersion,
        firmwareUrl,
        fileName: fileName || `${targetVersion}.bin`,
        fileSizeKb: fileSizeKb || 0,
        sha256: sha256 || '',
        status: 'pending',
        progress: 5,
        message: 'Perintah OTA terkirim ke Firebase — menunggu ESP32-C3 mengunduh firmware...',
        updatedAt: now,
      };

      const historyKey = `${targetVersion.replace(/[^a-zA-Z0-9]/g, '_')}_${now}`;
      const historyEntry = {
        version: targetVersion,
        notes: releaseNotes || 'Pembaruan firmware OTA melalui dashboard Tahtagarden',
        status: 'queued',
        fileName: otaPayload.fileName,
        sizeKb: otaPayload.fileSizeKb,
        firmwareUrl,
        timestamp: now,
      };

      await update(ref(db), {
        [`${DB_ROOT}/ota`]: otaPayload,
        [`${DB_ROOT}/otaHistory/${historyKey}`]: historyEntry,
      });

      await appendLog(
        'ota',
        `Trigger Update OTA (${targetVersion})`,
        `Firmware ${otaPayload.fileName} dikirim ke ESP32-C3 via Firebase RTDB`
      );
    },
    [appendLog]
  );

  const resetOtaStatus = useCallback(async () => {
    await update(ref(db, `${DB_ROOT}/ota`), {
      command: false,
      status: 'idle',
      progress: 0,
      message: 'Partisi OTA ESP32-C3 siap menerima firmware baru (.bin)',
      updatedAt: Date.now(),
    });
  }, []);

  /**
   * Request ESP32-C3 to scan nearby 2.4 GHz Wi-Fi networks and push results to /tahtagarden/wifi/scannedNetworks.
   */
  const requestWifiScan = useCallback(async () => {
    const now = Date.now();
    setData((prev) => ({
      ...prev,
      wifi: {
        ...prev.wifi,
        scanCommand: true,
        message: 'Meminta ESP32-C3 memindai jaringan Wi-Fi 2.4 GHz di sekitar...',
      },
    }));

    await update(ref(db, `${DB_ROOT}/wifi`), {
      scanCommand: true,
      message: 'Meminta ESP32-C3 memindai jaringan Wi-Fi 2.4 GHz di sekitar...',
      lastScanAt: now,
    });

    await appendLog(
      'system',
      'Pemindaian Wi-Fi Diminta',
      'Perintah scan jaringan 2.4 GHz dikirim ke ESP32-C3'
    );
  }, [appendLog]);

  /**
   * Command ESP32-C3 to switch active Wi-Fi network to a new SSID + password (and optionally store it in savedNetworks).
   */
  const switchWifiNetwork = useCallback(
    async ({ ssid, password, saveToList = true }) => {
      const cleanSsid = (ssid || '').trim();
      if (!cleanSsid) throw new Error('Nama SSID Wi-Fi tidak boleh kosong.');

      const now = Date.now();
      const pendingPayload = {
        command: true,
        ssid: cleanSsid,
        password: password || '',
        updatedAt: now,
      };

      const rootUpdates = {
        [`${DB_ROOT}/wifi/pendingSwitch`]: pendingPayload,
        [`${DB_ROOT}/wifi/status`]: 'switching',
        [`${DB_ROOT}/wifi/message`]: `Perintah ganti Wi-Fi ke "${cleanSsid}" terkirim — menunggu ESP32-C3 menyambung...`,
      };

      if (saveToList) {
        const existingEntries = Object.entries(data.wifi?.savedNetworks || {});
        const matched = existingEntries.find(
          ([, item]) => (item?.ssid || '').toLowerCase() === cleanSsid.toLowerCase()
        );
        const key = matched ? matched[0] : `net_${now}`;
        const nextPriority = matched
          ? matched[1].priority || 1
          : existingEntries.length + 1;

        rootUpdates[`${DB_ROOT}/wifi/savedNetworks/${key}`] = {
          ssid: cleanSsid,
          password: password || '',
          priority: nextPriority,
          addedAt: now,
        };
      }

      setData((prev) => ({
        ...prev,
        wifi: {
          ...prev.wifi,
          status: 'switching',
          message: `Perintah ganti Wi-Fi ke "${cleanSsid}" terkirim — menunggu ESP32-C3 menyambung...`,
          pendingSwitch: pendingPayload,
        },
      }));

      await update(ref(db), rootUpdates);
      await appendLog(
        'system',
        `Ganti Wi-Fi → ${cleanSsid}`,
        'Kredensial Wi-Fi baru dikirim ke ESP32-C3 melalui Firebase RTDB'
      );
    },
    [data.wifi?.savedNetworks, appendLog]
  );

  const cancelWifiSwitch = useCallback(async () => {
    await update(ref(db, `${DB_ROOT}/wifi`), {
      status: 'connected',
      message: `Tetap terhubung ke ${data.wifi?.currentSsid || 'jaringan saat ini'}`,
      pendingSwitch: {
        command: false,
        ssid: '',
        password: '',
        updatedAt: Date.now(),
      },
    });
  }, [data.wifi?.currentSsid]);

  const addSavedWifi = useCallback(
    async ({ ssid, password }) => {
      const cleanSsid = (ssid || '').trim();
      if (!cleanSsid) throw new Error('Nama SSID Wi-Fi wajib diisi.');

      const now = Date.now();
      const existingEntries = Object.entries(data.wifi?.savedNetworks || {});
      const matched = existingEntries.find(
        ([, item]) => (item?.ssid || '').toLowerCase() === cleanSsid.toLowerCase()
      );
      const key = matched ? matched[0] : `net_${now}`;
      const priority = matched ? matched[1].priority || 1 : existingEntries.length + 1;

      const entry = {
        ssid: cleanSsid,
        password: password || '',
        priority,
        addedAt: now,
      };

      await set(ref(db, `${DB_ROOT}/wifi/savedNetworks/${key}`), entry);
      await appendLog(
        'system',
        `Wi-Fi Disimpan: ${cleanSsid}`,
        'Ditambahkan ke daftar Wi-Fi cadangan ESP32-C3 (auto-fallback)'
      );
    },
    [data.wifi?.savedNetworks, appendLog]
  );

  const removeSavedWifi = useCallback(
    async (networkId, ssidName) => {
      await set(ref(db, `${DB_ROOT}/wifi/savedNetworks/${networkId}`), null);
      await appendLog(
        'system',
        `Wi-Fi Dihapus: ${ssidName || networkId}`,
        'Dihapus dari daftar jaringan tersimpan ESP32-C3'
      );
    },
    [appendLog]
  );

  const triggerApPortalMode = useCallback(async () => {
    await update(ref(db, `${DB_ROOT}/wifi`), {
      apResetCommand: true,
      status: 'ap_pending',
      message:
        'Perintah Mode AP Setup dikirim — ESP32-C3 akan membuka hotspot "Tahtagarden-Setup" (192.168.4.1)',
    });
    await appendLog(
      'system',
      'Aktifkan Mode AP Setup',
      'ESP32-C3 diperintahkan membuka hotspot lokal Tahtagarden-Setup untuk konfigurasi langsung'
    );
  }, [appendLog]);

  /**
   * Create a new Firebase Auth admin user using a secondary Firebase App instance
   * so the currently signed-in admin stays logged in. Never stores password in RTDB.
   */
  const createAdminUser = useCallback(
    async ({ name, email, password, role = 'admin' }) => {
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanName = (name || '').trim() || cleanEmail.split('@')[0];
      if (!cleanEmail) throw new Error('Alamat email admin wajib diisi.');
      if (!password || password.length < 6) {
        throw new Error('Kata sandi minimal 6 karakter.');
      }

      const secondaryAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, password);
      const newUid = cred.user.uid;
      try {
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      } finally {
        await signOut(secondaryAuth).catch(() => {});
      }

      const record = {
        uid: newUid,
        name: cleanName,
        email: cleanEmail,
        role,
        active: true,
        addedBy: user?.email || 'Admin (Mode Pengujian)',
        createdAt: Date.now(),
      };

      await set(ref(db, `${DB_ROOT}/admins/${newUid}`), record);
      await appendLog(
        'system',
        `User Admin Ditambahkan: ${cleanName}`,
        `${cleanEmail} (${role}) ditambahkan ke daftar admin Tahtagarden`
      );
      return record;
    },
    [user?.email, appendLog]
  );

  const updateAdminUser = useCallback(
    async (uid, patch) => {
      if (!uid) return;
      await update(ref(db, `${DB_ROOT}/admins/${uid}`), patch);
      await appendLog(
        'system',
        'Akses User Admin Diperbarui',
        `Pengaturan peran/status admin (${uid.slice(0, 6)}…) telah diubah`
      );
    },
    [appendLog]
  );

  const removeAdminUser = useCallback(
    async (uid, emailLabel = '') => {
      if (!uid) return;
      if (user?.uid && uid === user.uid) {
        throw new Error('Anda tidak dapat menghapus akun admin yang sedang Anda gunakan.');
      }
      await set(ref(db, `${DB_ROOT}/admins/${uid}`), null);
      await appendLog(
        'system',
        `Akses Admin Dihapus: ${emailLabel || uid}`,
        'Pengguna dihapus dari daftar admin Tahtagarden'
      );
    },
    [user?.uid, appendLog]
  );

  const setAllowPublicSignup = useCallback(
    async (allowed) => {
      const next = Boolean(allowed);
      setAllowPublicSignupState(next);
      await update(ref(db, `${DB_ROOT}/security`), { allowPublicSignup: next });
      await appendLog(
        'system',
        next ? 'Pendaftaran Publik Dibuka' : 'Pendaftaran Publik Dikunci',
        next
          ? 'Tab Daftar Akun Baru ditampilkan pada halaman login'
          : 'Hanya admin aktif yang dapat menambahkan user admin baru'
      );
    },
    [appendLog]
  );

  const currentAdminProfile = user?.uid ? data.admins?.[user.uid] || null : null;
  const isAccessRevoked = Boolean(
    user && currentAdminProfile && currentAdminProfile.active === false
  );

  return {
    data,
    loading,
    fbConnected,
    hasRemoteData,
    dbError,
    lastSyncAt,
    user,
    authReady,
    guestMode,
    isUnlocked: Boolean(user || guestMode),
    allowPublicSignup: data.security?.allowPublicSignup ?? allowPublicSignup,
    currentAdminProfile,
    isAccessRevoked,
    pumpElapsedSec,
    enterGuestMode,
    exitGuestMode,
    loginWithEmail,
    registerWithEmail,
    sendPasswordReset,
    logout,
    seedInitialData,
    setControlMode,
    setManualPump,
    updateThresholds,
    updateCalibration,
    simulateSensors,
    dispatchOtaUpdate,
    resetOtaStatus,
    requestWifiScan,
    switchWifiNetwork,
    cancelWifiSwitch,
    addSavedWifi,
    removeSavedWifi,
    triggerApPortalMode,
    createAdminUser,
    updateAdminUser,
    removeAdminUser,
    setAllowPublicSignup,
  };
}
