# Tahtagarden — Website Monitoring & Kontrol Penyiraman Otomatis IoT

Dashboard web modern untuk sistem penyiraman otomatis berbasis **ESP32-C3**, **Sensor Kelembapan Tanah YL-69 (LM393)**, **Sensor Suhu & Kelembapan Lingkungan KY-015 (DHT11)**, dan **Pompa DC 5V (Relay 1 Channel)** yang terhubung secara real-time ke **Firebase Realtime Database** serta mendukung **Update Firmware OTA (.bin)** gratis via GitHub.

## Fitur Utama
- **Animated Green Aurora Ambience** — Latar belakang *aurora* hijau lembut yang bergerak perlahan baik pada **Mode Terang** maupun **Mode Gelap**.
- **Mode Otomatis & Mode Manual** — Mode Otomatis menjalankan pompa sesuai ambang batas kering/basah sensor YL-69 (*hysteresis*); Mode Manual memungkinkan Anda menghidupkan & mematikan pompa kapan saja **tanpa dipengaruhi data sensor**.
- **Pemantauan Suhu & Udara DHT11** — Menampilkan suhu (°C), kelembapan udara (%RH), dan grafik mingguan.
- **Update Firmware OTA (.bin)** — Unggah file `.bin` langsung dari website ke folder `firmware/` repositori GitHub Anda, lalu perintah OTA otomatis dikirim ke ESP32-C3 melalui Firebase Realtime Database.
- **Manajemen & Daftar Wi-Fi ESP32-C3** — Pindai Wi-Fi 2.4 GHz sekitar, ganti jaringan Wi-Fi dari website, kelola daftar Wi-Fi cadangan (*auto-fallback*), dan pemicu *Mode AP Setup* (`Tahtagarden-Setup`).
- **Firebase Authentication** — Mendukung login admin Email/Password sekaligus mode pengujian cepat (*Test Mode*).

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

## Cara Upload & Hosting Gratis di GitHub Pages
1. Buat repository baru di GitHub (misal `tahtagarden`).
2. Push seluruh isi folder ini ke branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Initial Tahtagarden IoT web app"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
3. Buka **Settings → Pages** di repository GitHub Anda, lalu pada **Build and deployment → Source** pilih **GitHub Actions**.
4. Workflow `.github/workflows/deploy.yml` akan otomatis membangun dan mempublikasikan website ke `https://<username>.github.io/<repo>/`.

## Mengaktifkan Fitur Upload `.bin` OTA via GitHub
1. Buat **Fine-grained Personal Access Token** di GitHub (*Settings → Developer settings → Personal access tokens*) dengan izin **Contents: Read and write** hanya untuk repository `tahtagarden`.
2. Di website **Tahtagarden → Update OTA** (atau **Pengaturan IoT**), masukkan `Username`, `Nama Repository`, dan `Token` tersebut. Token hanya tersimpan lokal di browser Anda (`localStorage`).
3. Pilih file `.bin` hasil kompilasi ESP32-C3 dan klik **Mulai Update OTA**.
