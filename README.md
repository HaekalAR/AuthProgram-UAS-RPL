# Shopee Auth Mini

Aplikasi terminal mini untuk demonstrasi registrasi, OTP, login, reset password, dan sesi. Data disimpan sementara di memori; akun hilang saat proses CLI ditutup.

## Instalasi

Gunakan Node.js LTS, lalu jalankan:

```sh
npm install
```

## Menjalankan TUI

Jalankan menu interaktif:

```sh
npm start
```

Mode demo mempersingkat jeda pengiriman ulang OTP menjadi 3 detik:

```sh
npm start -- --demo
```

Untuk mengaktifkan OTP setelah login dengan username dan password:

```sh
npm start -- --otp-login
```

Kedua flag dapat digabungkan:

```sh
npm start -- --demo --otp-login
```

Kode OTP ditampilkan sebagai simulasi SMS di terminal.

## Test dan coverage

Jalankan test:

```sh
npm test
```

Jalankan Jest dengan coverage di terminal:

```sh
npm run test:coverage
```

Buat laporan verbose beserta coverage HTML di `reports/`:

```sh
npm run report
```

Output test tersimpan di `reports/test-output.txt`; buka `reports/coverage/index.html` untuk laporan HTML.

## Struktur kode

- `src/config.js`, `src/messages.js`: aturan bisnis dan teks pesan.
- `src/validators.js`: validasi username, nomor HP, dan password.
- `src/models/`: model User, OTPCode, dan Session.
- `src/db/Database.js`: penyimpanan akun, OTP, dan sesi berbasis Map.
- `src/services/`: alur OTP dan autentikasi.
- `cli/index.js`: TUI terminal yang memanggil AuthService.
- `tests/`: test Jest untuk validator, OTP, dan alur autentikasi.
- `docs/`: asumsi, pemetaan diagram, analisis path, dan langkah demo.
- `scripts/report.js`: runner Jest verbose dengan output coverage ke `reports/`.
