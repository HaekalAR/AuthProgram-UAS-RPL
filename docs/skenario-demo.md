# Skenario demo dan screenshot TUI

## Persiapan

1. Jalankan `npm install`, lalu mulai TUI dengan `npm start -- --demo`. Mode ini membuat penolakan kirim ulang terlihat setelah 3 detik.
2. Kode OTP simulasi tercetak di terminal. Gunakan kode yang tampil (umumnya enam digit) untuk langkah OTP benar.
3. Data akun hanya hidup selama proses CLI berjalan. Jalankan langkah 1–6 dalam satu proses agar akun contoh tetap tersedia. Jalur OTP yang gagal tidak menyediakan tombol batal; setelah screenshot-nya diambil, tekan `Ctrl+C` dan mulai proses baru untuk jalur berikutnya. Sebelum skenario login/reset/logout, mulai proses baru dan buat lagi akun contoh bila proses sebelumnya dihentikan.
4. Ambil screenshot ketika hasil yang disebutkan terlihat. Tekan Enter setelah screenshot untuk melanjutkan dari pesan hasil.

## Urutan kondisi

1. **Registrasi sukses** — pilih **Registrasi Akun**. Masukkan username `fainaya_01`, nomor `081234567890`, email opsional, pilih **Masukkan OTP**, lalu ketik kode simulasi. Pada prompt password masukkan `Abcdef12`. Ambil screenshot pesan **Registrasi berhasil. Selamat datang!**.
2. **Username kosong** — pilih registrasi lagi, kosongkan username, dan isi nomor HP valid baru serta email. Ambil screenshot pesan **Username wajib diisi**.
3. **Username terlalu pendek** — ulangi registrasi dengan username `abc`, nomor baru, dan email. Ambil screenshot pesan batas minimal username.
4. **Username berisi spasi atau simbol** — ulangi registrasi dengan `fai naya` atau `fainaya#!`, nomor baru, dan email. Ambil screenshot pesan karakter tidak diizinkan.
5. **Username sudah terdaftar** — gunakan lagi username `fainaya_01` dengan nomor HP lain yang valid. Ambil screenshot pesan **Username sudah terdaftar**.
6. **OTP benar** — registrasi memakai username dan nomor baru, pilih **Masukkan OTP**, lalu masukkan kode simulasi yang tercetak. Ambil screenshot saat TUI lanjut ke prompt password; itu menunjukkan OTP diterima. (Bisa lanjutkan registrasi dengan password valid.)
7. **Password kurang dari 8 karakter** — selesaikan OTP benar pada registrasi baru, lalu masukkan password `Abcde12`. Ambil screenshot pesan aturan panjang password. Tekan Enter dan masukkan password valid untuk menuntaskan registrasi.
8. **OTP salah** — mulai registrasi dengan data baru, pilih **Masukkan OTP**, ketik kode yang berbeda seperti `000000`. Ambil screenshot pesan **Kode OTP salah**, lalu tekan `Ctrl+C` untuk mengakhiri alur.
9. **OTP kedaluwarsa** — mulai proses baru dengan `npm start -- --demo`, mulai registrasi dan catat kode simulasi. Tunggu lebih dari 5 menit, pilih **Masukkan OTP**, lalu masukkan kode tersebut. Ambil screenshot pesan **OTP kedaluwarsa**, lalu tekan `Ctrl+C`.
10. **OTP salah 3 kali (diblokir)** — mulai proses baru dan registrasi baru, lalu pilih **Masukkan OTP** dan masukkan kode salah tiga kali. Tekan Enter sesudah masing-masing pesan. Ambil screenshot pesan **Verifikasi diblokir sementara** pada percobaan ketiga, lalu tekan `Ctrl+C`.
11. **Kirim ulang terlalu cepat** — mulai proses baru dengan `npm start -- --demo`. Mulai registrasi baru, lalu segera pilih **Kirim ulang** sebelum 3 detik berlalu. Ambil screenshot pesan tunggu sebelum kirim ulang, lalu tekan `Ctrl+C`.
12. **Login gagal** — mulai proses baru, buat akun `fainaya_01` dengan password `Abcdef12`, lalu dari menu pilih **Login** dan masukkan password salah dengan panjang valid, misalnya `Salah123`. Ambil screenshot pesan **Username atau password salah**.
13. **Reset password** — pada proses yang sama dan saat belum login, pilih **Reset Password**, masukkan nomor akun, pilih **Masukkan OTP**, dan isi kode simulasi. Masukkan password baru `Newpass12`. Ambil screenshot pesan **Password berhasil diubah**.
14. **Login sukses** — pilih **Login**, masukkan `fainaya_01` dan password baru `Newpass12`. Ambil screenshot tampilan **Halaman beranda**.
15. **Logout** — dari menu saat login, pilih **Logout**. Ambil screenshot pesan **Logout berhasil**.
16. **Login dengan OTP (`--otp-login`)** — mulai proses baru dengan `npm start -- --demo --otp-login`, lalu buat akun contoh dengan registrasi sukses. Pilih **Login**, masukkan username dan password akun tersebut, dan ambil screenshot teks OTP simulasi/OTP_REQUIRED. Masukkan kode yang tercetak; ambil screenshot **Halaman beranda**.

Nomor HP untuk percobaan yang membuat akun/OTP harus valid dan berbeda dari akun yang sudah terdaftar, misalnya `081234567891`, `081234567892`, dan seterusnya. Jika pesan error muncul, tekan Enter untuk kembali ke alur TUI sebelum mengambil screenshot berikutnya.
