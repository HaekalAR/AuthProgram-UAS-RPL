# Asumsi

Daftar berikut menghimpun aturan dan teks yang ditandai `ASUMSI` di `AGENTS.md`.

- Bila diagram ambigu atau aturan belum ditentukan, pilih perilaku paling sederhana, beri
  komentar `// ASUMSI:` pada implementasi, lalu catat di dokumen ini.
- Format nomor HP merupakan asumsi: hanya angka, diawali `08`, panjang 10–13 digit; prefix
  `+628` dan `628` dinormalisasi ke `08`.
- Pesan username berikut ditandai asumsi teks:
  - `USERNAME_TOO_SHORT`: `Username minimal 4 karakter (ASUMSI teks)`.
  - `USERNAME_TOO_LONG`: `Username maksimal 20 karakter (ASUMSI teks)`.
  - `USERNAME_INVALID_CHAR`: `Username mengandung karakter yang tidak diizinkan (ASUMSI teks)`.
- Pesan `PHONE_TAKEN`: `Nomor HP sudah terdaftar (ASUMSI)`.
- Pesan `PASSWORD_INVALID`: `Password harus terdiri dari 8-20 karakter (ASUMSI teks)`.
- Pesan `OTP_BAD_FORMAT`: `Kode OTP harus 6 digit angka (ASUMSI teks)`.
- Kode OTP dengan format salah tidak menambah jumlah percobaan.
- Jeda kirim ulang OTP adalah 60 detik.
- `LOGIN_REQUIRES_OTP` bernilai `false` secara default dan dapat dioverride saat pengujian.
- Masa aktif session adalah satu jam.
- Pesan `OTP_NOT_REQUESTED`: `Kode OTP belum diminta (ASUMSI)`.
- Pesan `OTP_RESEND_TOO_SOON`: `Tunggu beberapa saat sebelum mengirim ulang kode (ASUMSI)`.
- Pesan `ACCOUNT_NOT_FOUND`: `Nomor HP belum terdaftar (ASUMSI)`.
