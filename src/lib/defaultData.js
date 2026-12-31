export function createInitialFirebaseData() {
  const now = Date.now();
  return {
    device: {
      online: true,
      rssi: -58,
      firmwareVersion: 'v1.2.0',
      board: 'ESP32-C3',
      flashSize: '4MB',
      ipAddress: '192.168.1.42',
      lastSeen: now,
    },
    sensors: {
      soilRaw: 1620,
      soilPercent: 68,
      temperature: 27.8,
      humidity: 68,
    },
    calibration: {
      adcDry: 3850,
      adcWet: 1250,
      plantName: 'Peace Lily (Spathiphyllum)',
      location: 'Teras Kebun Depan',
      sensorModel: 'YL-69',
    },
    control: {
      mode: 'auto',
      pumpState: false,
      manualPump: false,
      dryThreshold: 35,
      wetThreshold: 70,
      maxRunSeconds: 120,
      lastWateredAt: '07:30 WIB',
      lastDurationSec: 40,
    },
    ota: {
      command: false,
      targetVersion: 'v1.2.0',
      firmwareUrl: '',
      fileName: '',
      fileSizeKb: 0,
      sha256: '',
      status: 'idle',
      progress: 0,
      message: 'Partisi OTA ESP32-C3 siap menerima firmware baru (.bin)',
      updatedAt: now,
    },
    wifi: {
      currentSsid: 'WiFi_Rumah_Tahta',
      ipAddress: '192.168.1.42',
      macAddress: '34:85:18:A2:4C:10',
      rssi: -58,
      status: 'connected',
      message: 'Terhubung stabil pada jaringan 2.4 GHz',
      scanCommand: false,
      lastScanAt: now - 120000,
      apResetCommand: false,
      pendingSwitch: {
        command: false,
        ssid: '',
        password: '',
        updatedAt: 0,
      },
      scannedNetworks: [
        { ssid: 'WiFi_Rumah_Tahta', rssi: -58, secure: true, channel: 6 },
        { ssid: 'Hotspot_Tahta_2.4G', rssi: -66, secure: true, channel: 11 },
        { ssid: 'Teras_Garden_Net', rssi: -74, secure: true, channel: 1 },
        { ssid: 'Tamu_OpenWiFi', rssi: -82, secure: false, channel: 3 },
      ],
      savedNetworks: {
        net_1: {
          ssid: 'WiFi_Rumah_Tahta',
          password: '••••••••',
          priority: 1,
          addedAt: now - 86400000 * 10,
        },
        net_2: {
          ssid: 'Hotspot_Tahta_2.4G',
          password: '••••••••',
          priority: 2,
          addedAt: now - 86400000 * 4,
        },
      },
    },
    weekly: [
      { day: 'Sen', moisture: 62, temp: 26.8, humidity: 66 },
      { day: 'Sel', moisture: 67, temp: 25.4, humidity: 70 },
      { day: 'Rab', moisture: 52, temp: 26.9, humidity: 65 },
      { day: 'Kam', moisture: 78, temp: 29.8, humidity: 61 },
      { day: 'Jum', moisture: 68, temp: 27.4, humidity: 67 },
      { day: 'Sab', moisture: 82, temp: 30.6, humidity: 60 },
      { day: 'Min', moisture: 58, temp: 28.9, humidity: 64 },
    ],
    otaHistory: {
      v1_2_0: {
        version: 'v1.2.0',
        notes: 'Integrasi sensor DHT11, mode manual/otomatis & hysteresis pompa 5V',
        status: 'active',
        fileName: 'tahtagarden_esp32c3_v1.2.0.bin',
        sizeKb: 814,
        timestamp: now - 86400000 * 3,
      },
      v1_1_0: {
        version: 'v1.1.0',
        notes: 'Rilis awal kontrol relay 1 channel & kalibrasi sensor YL-69',
        status: 'archived',
        fileName: 'tahtagarden_esp32c3_v1.1.0.bin',
        sizeKb: 782,
        timestamp: now - 86400000 * 14,
      },
    },
    admins: {},
    security: {
      allowPublicSignup: true,
    },
    logs: {
      seed_1: {
        time: '07:30 WIB',
        type: 'water_on',
        title: 'Pompa Aktif (Otomatis)',
        detail: 'Kelembapan tanah 33% (< 35%) — menyiram selama 40 dtk',
        timestamp: now - 3600000 * 4,
      },
      seed_2: {
        time: '07:31 WIB',
        type: 'water_off',
        title: 'Tanah Basah — Pompa Mati',
        detail: 'Kelembapan mencapai 71% (>= 70%), relay dimatikan otomatis',
        timestamp: now - 3600000 * 3.9,
      },
      seed_3: {
        time: '06:00 WIB',
        type: 'system',
        title: 'Sinkronisasi ESP32-C3 Normal',
        detail: 'Sensor YL-69 & DHT11 aktif • Sinyal Wi-Fi -58 dBm',
        timestamp: now - 3600000 * 5.5,
      },
    },
  };
}

export function formatTimeWib(date = new Date()) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

export function getMoistureStatus(percent, dryThreshold = 35, wetThreshold = 70) {
  if (percent < dryThreshold) {
    return {
      label: 'Kering — Perlu Disiram',
      short: 'Kering',
      tone: 'amber',
    };
  }
  if (percent >= wetThreshold) {
    return {
      label: 'Basah Ideal',
      short: 'Basah Ideal',
      tone: 'emerald',
    };
  }
  return {
    label: 'Lembap Normal',
    short: 'Lembap',
    tone: 'teal',
  };
}

export function getEnvironmentStatus(temp, humidity) {
  if (temp >= 33) return { label: 'Cukup Panas', tone: 'amber' };
  if (temp <= 21) return { label: 'Dingin', tone: 'sky' };
  if (humidity >= 50 && humidity <= 80) return { label: 'Sejuk & Ideal', tone: 'emerald' };
  return { label: 'Kondisi Normal', tone: 'teal' };
}

export function rssiToSignalPercent(rssi = -60) {
  if (rssi >= -50) return 100;
  if (rssi <= -100) return 0;
  return Math.round(2 * (rssi + 100));
}

export function getSignalQuality(rssi = -60) {
  if (rssi >= -60) return { label: 'Sangat Baik', bars: 4, tone: 'emerald' };
  if (rssi >= -70) return { label: 'Baik', bars: 3, tone: 'emerald' };
  if (rssi >= -80) return { label: 'Cukup', bars: 2, tone: 'amber' };
  return { label: 'Lemah', bars: 1, tone: 'rose' };
}
