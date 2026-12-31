# Folder Firmware OTA (.bin) — Tahtagarden ESP32-C3

Folder ini menyimpan file biner firmware (`.bin`) yang diunggah melalui halaman **Update OTA** pada website **Tahtagarden**.

Setiap kali Anda mengunggah file `.bin` dari website:
1. File disimpan ke folder ini (misal `firmware/tahtagarden_esp32c3_v1.3.0.bin`).
2. Website mengirim tautan langsung (`https://raw.githubusercontent.com/...`) ke **Firebase Realtime Database** (`/tahtagarden/ota`).
3. **ESP32-C3** membaca perintah OTA tersebut, mengunduh `.bin`, melakukan *flashing*, dan *restart* otomatis dengan firmware terbaru.
