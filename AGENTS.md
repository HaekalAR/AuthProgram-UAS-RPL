# Panduan proyek

- Kode inti CommonJS berada di `src/`; semua teks pesan dan angka aturan disimpan di `messages.js` dan `config.js`.
- Hindari akses waktu atau I/O terminal di layanan inti. Waktu dan pembangkit OTP harus dapat diinjeksi.
- Validasi dan keputusan menggunakan kondisi eksplisit, dengan komentar kondisi berbahasa Indonesia.
- Jalankan `npm test` sebelum menyerahkan perubahan.
