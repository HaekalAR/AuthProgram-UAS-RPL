// Teks pesan persis sesuai tabel pada AGENTS.md.
'use strict';

module.exports = Object.freeze({
  USERNAME_EMPTY: 'Username wajib diisi',
  USERNAME_TOO_SHORT: 'Username minimal 4 karakter (ASUMSI teks)',
  USERNAME_TOO_LONG: 'Username maksimal 20 karakter (ASUMSI teks)',
  USERNAME_INVALID_CHAR: 'Username mengandung karakter yang tidak diizinkan (ASUMSI teks)',
  USERNAME_TAKEN: 'Username sudah terdaftar',
  PHONE_INVALID: 'No. Telp Salah',
  PHONE_TAKEN: 'Nomor HP sudah terdaftar (ASUMSI)',
  PASSWORD_INVALID: 'Password harus terdiri dari 8-20 karakter (ASUMSI teks)',
  LOGIN_FAILED: 'Username atau password salah',
  OTP_EMPTY: 'Kode OTP wajib diisi',
  OTP_BAD_FORMAT: 'Kode OTP harus 6 digit angka (ASUMSI teks)',
  OTP_WRONG: 'Kode OTP salah',
  OTP_EXPIRED: 'OTP kedaluwarsa',
  OTP_BLOCKED: 'Verifikasi diblokir sementara',
  OTP_NOT_REQUESTED: 'Kode OTP belum diminta (ASUMSI)',
  OTP_RESEND_TOO_SOON: 'Tunggu beberapa saat sebelum mengirim ulang kode (ASUMSI)',
  ACCOUNT_NOT_FOUND: 'Nomor HP belum terdaftar (ASUMSI)'
});
