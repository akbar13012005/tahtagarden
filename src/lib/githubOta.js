const STORAGE_KEY = 'tahtagarden_github_ota_cfg';

function detectGitHubPagesRepo() {
  if (typeof window === 'undefined') {
    return { owner: '', repo: '' };
  }
  const host = (window.location.hostname || '').toLowerCase();
  if (host.endsWith('.github.io')) {
    const owner = host.slice(0, -'.github.io'.length);
    const segments = (window.location.pathname || '').split('/').filter(Boolean);
    const repo = segments[0] || '';
    return { owner, repo };
  }
  return { owner: '', repo: '' };
}

export function getDefaultGitHubConfig() {
  const detected = detectGitHubPagesRepo();
  return {
    owner: detected.owner,
    repo: detected.repo,
    branch: 'main',
    folder: 'firmware',
    token: '',
  };
}

export const DEFAULT_GITHUB_CONFIG = getDefaultGitHubConfig();

export function loadGitHubConfig() {
  const defaults = getDefaultGitHubConfig();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      owner: parsed.owner || defaults.owner,
      repo: parsed.repo || defaults.repo,
    };
  } catch {
    return defaults;
  }
}

export function saveGitHubConfig(cfg) {
  const clean = {
    owner: (cfg.owner || '').trim(),
    repo: (cfg.repo || '').trim(),
    branch: (cfg.branch || 'main').trim() || 'main',
    folder: (cfg.folder || 'firmware').trim().replace(/^\/+|\/+$/g, '') || 'firmware',
    token: (cfg.token || '').trim(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  return clean;
}

export async function computeFileSha256(file) {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

export function sanitizeVersionName(version) {
  const cleaned = (version || 'v1.3.0').trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.startsWith('v') ? cleaned : `v${cleaned}`;
}

/**
 * Uploads an ESP32-C3 .bin firmware file directly to a GitHub repository folder
 * via the GitHub Contents API (CORS-friendly & 100% free on public repos).
 * Returns the direct raw.githubusercontent.com HTTPS URL for ESP32 HTTPUpdate.
 */
export async function uploadFirmwareToGitHub({ file, version, config, onStage }) {
  const { owner, repo, branch = 'main', folder = 'firmware', token } = config;
  if (!owner || !repo || !token) {
    throw new Error(
      'Lengkapi Owner, Nama Repository, dan GitHub Personal Access Token terlebih dahulu.'
    );
  }

  if (!file.name.toLowerCase().endsWith('.bin')) {
    throw new Error('Format file harus berekstensi .bin (hasil kompilasi ESP32-C3).');
  }

  if (file.size > 3.8 * 1024 * 1024) {
    throw new Error('Ukuran firmware melebihi 3.8 MB (batas aman partisi OTA ESP32-C3 4MB).');
  }

  const safeVer = sanitizeVersionName(version);
  const targetFileName = `tahtagarden_esp32c3_${safeVer}.bin`;
  const repoPath = `${folder}/${targetFileName}`;
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${repoPath}`;

  onStage?.('Menghitung checksum SHA-256...');
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const sha256 = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  onStage?.('Mengonversi biner & memeriksa repositori...');
  const base64Content = arrayBufferToBase64(arrayBuffer);

  let existingSha = undefined;
  const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  });

  if (checkRes.ok) {
    const existingData = await checkRes.json();
    existingSha = existingData.sha;
  }

  onStage?.('Mengunggah firmware .bin ke GitHub...');
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: `OTA firmware release ${safeVer} (${targetFileName})`,
      content: base64Content,
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  });

  if (!putRes.ok) {
    let detail = `HTTP ${putRes.status}`;
    try {
      const errBody = await putRes.json();
      detail = errBody.message || detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(`Gagal upload ke GitHub: ${detail}`);
  }

  const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${repoPath}`;
  return {
    firmwareUrl: rawUrl,
    fileName: targetFileName,
    fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
    sha256,
    version: safeVer,
  };
}

/**
 * Lists .bin firmware files stored in the configured GitHub repository folder.
 */
export async function listGitHubFirmwares(config) {
  const { owner, repo, branch = 'main', folder = 'firmware', token } = config;
  if (!owner || !repo) {
    throw new Error('Isi Owner dan Nama Repository GitHub terlebih dahulu.');
  }

  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${folder}?ref=${encodeURIComponent(branch)}`;

  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { headers });
  if (res.status === 404) {
    return [];
  }
  if (!res.ok) {
    throw new Error(`Gagal mengambil daftar firmware GitHub (HTTP ${res.status}).`);
  }

  const items = await res.json();
  if (!Array.isArray(items)) return [];

  return items
    .filter((item) => item.type === 'file' && item.name.toLowerCase().endsWith('.bin'))
    .map((item) => ({
      name: item.name,
      sizeKb: Math.max(1, Math.round((item.size || 0) / 1024)),
      downloadUrl:
        item.download_url ||
        `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${folder}/${item.name}`,
      sha: item.sha,
    }))
    .reverse();
}
