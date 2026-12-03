# Shopee Auth Mini

Sistem Autentikasi Shopee Mini berbasis terminal (Terminal User Interface) untuk tugas UAS Rekayasa Perangkat Lunak kelompok 5 Informatika kelas B angkatan 25. Penyimpanan akun hanya menggunakan in-memory, simulasi kode OTP dan kodenya diteampilkan lewat terminal.

## Instalasi

Gunakan Node.js LTS, lalu pasang dependensi:

```sh
npm install
```

## Menjalankan TUI

Jalankan mode biasa:

```sh
npm start
```

Mode demo memakai jeda kirim ulang OTP 3 detik agar mudah ditampilkan atau di-screenshot:

```sh
node cli/index.js --demo
```

Mode demo hanya mengubah jeda kirim ulang. Masa berlaku OTP tetap 60 detik.

## Menjalankan test dan coverage

Jalankan test Jest:

```sh
npm test
```

Jalankan test dengan coverage V8:

```sh
npm run test:coverage
```

Buat laporan verbose, simpan output test, dan hasil HTML coverage:

```sh
npm run report
```

Perintah report menyimpan output ke `reports/test-output.txt` dan HTML ke `reports/coverage/index.html`.

## Struktur kode

- `src/config.js`: batas nomor, password, OTP, jeda kirim ulang, serta parameter hash.
- `src/messages.js`: pesan dan label TUI.
- `src/validators.js`: normalisasi nomor dan validasi input.
- `src/otpService.js`: OTP, masa berlaku, kirim ulang, dan simulasi WhatsApp.
- `src/userStore.js`: Map user in-memory dan hash password.
- `src/session.js`: sesi login.
- `src/authService.js`: alur registrasi, login, lupa password, dan logout.
- `cli/index.js`: TUI `@inquirer/prompts` dengan dynamic import.
- `tests/`: test validator, OTP, dan autentikasi.
- `docs/`: path testing dan skenario demo.
