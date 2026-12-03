# Skenario demo TUI untuk tangkapan layar

## Persiapan

1. Jalankan `node cli/index.js --demo`.
2. TUI memakai penyimpanan in-memory. Lakukan skenario registrasi dan sesudahnya dalam proses yang sama agar nomor tetap terdaftar.
3. Setiap OTP simulasi dicetak di terminal. Saat pilihan OTP muncul, pilih `Masukkan OTP` untuk memasukkan kode atau `Kirim ulang` untuk meminta kode baru.
4. Mode demo mengubah jeda kirim ulang menjadi 3 detik. Masa berlaku OTP tetap 60 detik. Untuk tangkapan layar kedaluwarsa, tunggu lebih dari 60 detik sejak kode dikirim.
5. Ambil tangkapan layar ketika pesan atau status yang disebutkan di tiap skenario terlihat.

## 1. Registrasi sukses

1. Dari menu awal pilih `Daftar`.
2. Masukkan nomor baru, misalnya `081234567890`.
3. Pastikan teks simulasi WhatsApp tercetak; pilih `Masukkan OTP` dan input kode yang tercetak.
4. Atur password valid, misalnya `Abcdef1!`.
5. Ambil tangkapan layar pesan akun berhasil dibuat.

## 2. Nomor tidak valid

1. Pilih `Daftar`.
2. Masukkan nomor berawalan salah, misalnya `067676767676767`.
3. Ambil tangkapan layar pesan merah `No. Telp Salah`.

## 3. Nomor sudah terdaftar

1. Setelah skenario registrasi sukses, pilih `Daftar` lagi dalam proses yang sama.
2. Masukkan nomor yang baru didaftarkan.
3. Ambil tangkapan layar pertanyaan `Apakah ini akunmu?` dan pilihan `Ya, log in` / `Bukan, buat akun baru`.
4. Pilih `Ya, log in` untuk melanjutkan.

## 4. OTP salah

1. Pilih `Daftar`, lalu masukkan nomor baru yang valid.
2. Pilih `Masukkan OTP` dan masukkan kode enam digit yang berbeda dari kode simulasi.
3. Ambil tangkapan layar pesan merah `Kode OTP Salah`.
4. Setelah mengambil gambar, masukkan kode yang benar untuk melanjutkan atau keluar dari alur.

## 5. OTP kedaluwarsa

1. Mulai registrasi dengan nomor valid baru dan catat waktu kode simulasi dikirim.
2. Tunggu lebih dari 60 detik sebelum memilih `Masukkan OTP`.
3. Masukkan kode simulasi yang tercetak.
4. Ambil tangkapan layar pesan kedaluwarsa. Kode baru dapat diminta lewat pilihan `Kirim ulang`.

## 6. Password tidak memenuhi aturan

1. Mulai registrasi dengan nomor valid baru dan verifikasi OTP yang benar.
2. Masukkan password invalid, misalnya `Abcdef 1`.
3. Ambil tangkapan layar pesan merah berisi aturan password.
4. Masukkan password valid untuk menyelesaikan registrasi.

## 7. Login sukses

1. Dari menu belum login pilih `Log in`.
2. Masukkan nomor akun terdaftar dan password yang benar.
3. Ambil tangkapan layar pesan sukses dan header `Status: login`.

## 8. Login gagal

1. Pilih `Log in`.
2. Masukkan nomor yang ada dan password salah.
3. Ambil tangkapan layar pesan merah generik bahwa akun atau password salah.

## 9. Lupa password

1. Dari menu belum login pilih `Lupa password`.
2. Masukkan nomor akun terdaftar dan verifikasi OTP yang dikirim.
3. Atur password baru yang valid.
4. Ambil tangkapan layar pesan password berhasil diubah.

## 10. Logout

1. Pastikan sudah login; jika perlu, login dengan password yang baru diatur.
2. Dari menu sesi aktif pilih `Log Out`.
3. Ambil tangkapan layar pesan sukses dan header `Status: belum login`.
