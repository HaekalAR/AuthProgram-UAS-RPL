# Panduan proyek Mini Autentikasi dan Registrasi

## Sumber desain dan stack

- Diagram UML dan tabel desain kelompok adalah sumber kebenaran perilaku.
- Jika diagram ambigu atau aturan tidak ditetapkan, pilih perilaku paling sederhana, beri
  komentar `// ASUMSI:` pada kode, dan catat di `docs/asumsi.md`.
- Node.js LTS, CommonJS untuk kode inti di `src/`; Jest untuk test; TUI memakai
  `@inquirer/prompts` dengan dynamic `import()` di `cli/index.js`.
- Semua data disimpan in-memory lewat kelas `Database`. Jangan memakai database sungguhan.
- Password wajib disimpan sebagai hash dengan `crypto.scrypt`, bukan plaintext.

## Struktur dan pemetaan diagram

- `src/validators.js`: fungsi `valid_username`, `valid_phone`, `valid_password` dan pasangan
  `check_username`, `check_phone`, `check_password`. Setiap `valid_*` harus memanggil
  pasangan `check_*` dan mengembalikan `.ok`.
- `src/models/User.js`: `userId`, `username`, `phoneNumber`, `email`, `password_hash`, `isVerified`.
- `src/models/OTPCode.js`: `otpId`, `code`, `expired_At`, `attempt`, `purpose`, `phone`,
  `created_At`; method `isExpired(now)` dan `isMatch(input)`.
- `src/models/Session.js`: `token`, `created_At`, `expired_At`; method `isActive(now)` dan
  `invalidate()`.
- `src/services/OTPService.js`: `generate()`, `sendOTP(phone, purpose)`,
  `verifyOTP(phone, code, purpose)`; boleh menyediakan method kirim ulang sebagai pelengkap.
- `src/services/AuthService.js`: `register(data)`, `login(username, password)`,
  `loginWithOTP(phone, code)`, `logout(token)`, `resetPassword(phone, newPass)`, serta
  pelengkap sequence `requestOtp`, `verifyOtp`, `createPassword`; adapter TUI `resendOtp`
  dan pemeriksaan sesi aktif `current`.
- `src/db/Database.js`: `cekDuplikasi`, `simpanAkun`, `simpanKodeOTP`, `ambilKodeOTP`,
  `hapusKodeOTP`, `cariUserByUsername`, `cariUserByPhone`, `updatePasswordHash`,
  `simpanSession`, `cariSession`.
  `cekDuplikasi` mengembalikan `'username'`, `'phone'`, atau `null`.
- `cli/index.js`: lifeline Halaman Autentikasi.
- CLI menerima `--demo` untuk jeda resend 3 detik dan `--otp-login` untuk mewajibkan OTP saat login.
- Nilai `phone`, `password`, `code`, dan `token` selalu string; tipe diubah menjadi string
  agar nol awal nomor HP tidak hilang.

## Aturan bisnis

- Username 4–20 karakter; hanya huruf ASCII, angka, dan `_`; unik.
- Password 8–20 karakter. Tidak ada aturan komposisi lain. Password di-hash.
- Nomor HP (ASUMSI): hanya angka, diawali `08`, panjang 10–13 digit. Prefix `+628` dan
  `628` dinormalisasi ke `08`.
- OTP enam digit, berlaku 5 menit. Maksimal 3 percobaan salah; OTPCode diblokir hingga
  dikirim ulang. Format salah tidak menambah percobaan (ASUMSI).
- Kirim ulang OTP setelah jeda 60 detik (ASUMSI), mengganti kode lama. Saluran dari
  `config.OTP_CHANNEL`; pengiriman berupa teks simulasi saja dan tidak memakai `console.log`.
- OTP sekali pakai setelah verifikasi sukses.
- `LOGIN_REQUIRES_OTP` default `false` (ASUMSI), tetapi dapat dioverride saat tes.
- Session berlaku satu jam (ASUMSI); logout menginvalidasi session dan aman bila sesi tidak ada.
- Token Session adalah string hex dari 32 byte acak kriptografis.
- Reset password memerlukan OTP purpose `RESET_PASSWORD` dan akun terdaftar. Nomor belum
  terdaftar mengembalikan `PHONE_NOT_REGISTERED` dengan pesan `Nomor HP belum terdaftar` (ASUMSI).

## Teks pesan persis

Simpan semua teks berikut di `src/messages.js`:

| Kode | Pesan |
|---|---|
| USERNAME_EMPTY | Username wajib diisi |
| USERNAME_TOO_SHORT | Username minimal 4 karakter (ASUMSI teks) |
| USERNAME_TOO_LONG | Username maksimal 20 karakter (ASUMSI teks) |
| USERNAME_INVALID_CHAR | Username mengandung karakter yang tidak diizinkan (ASUMSI teks) |
| USERNAME_TAKEN | Username sudah terdaftar |
| PHONE_INVALID | No. Telp Salah |
| PHONE_TAKEN | Nomor HP sudah terdaftar (ASUMSI) |
| PASSWORD_INVALID | Password harus terdiri dari 8-20 karakter (ASUMSI teks) |
| LOGIN_FAILED | Username atau password salah |
| OTP_EMPTY | Kode OTP wajib diisi |
| OTP_BAD_FORMAT | Kode OTP harus 6 digit angka (ASUMSI teks) |
| OTP_WRONG | Kode OTP salah |
| OTP_EXPIRED | OTP kedaluwarsa |
| OTP_BLOCKED | Verifikasi diblokir sementara |
| OTP_NOT_REQUESTED | Kode OTP belum diminta (ASUMSI) |
| OTP_RESEND_TOO_SOON | Tunggu beberapa saat sebelum mengirim ulang kode (ASUMSI) |
| ACCOUNT_NOT_FOUND | Nomor HP belum terdaftar (ASUMSI) |
| PHONE_NOT_REGISTERED | Nomor HP belum terdaftar |

Pada pesan `PHONE_NOT_REGISTERED`, `(ASUMSI)` menandai sumber aturannya dan bukan bagian dari teks pesan.

## Aturan implementasi dan verifikasi

1. Angka aturan di `src/config.js`; teks pesan di `src/messages.js`.
2. Kode inti tidak boleh memakai `console.log`, I/O terminal, `Date.now()`, atau
   `Math.random()` langsung. Injeksi `clock` yang mengembalikan `Date` dan generator OTP.
3. Input tidak valid mengembalikan hasil `{ ok, code, message, ... }`, bukan exception.
4. Validasi dan keputusan memakai `if`/`else` eksplisit, satu kondisi per cabang, tanpa
   regex tunggal yang menyembunyikan keputusan dan tanpa ternary bersarang. Beri komentar
   label kondisi `// C1: ...` pada setiap cabang untuk path testing.
5. Satu fungsi satu tanggung jawab dan sekitar 30 baris maksimum.
6. Komentar singkat berbahasa Indonesia. Jangan tambahkan fitur di luar diagram.
7. Setiap perubahan harus lolos `npm test`.
