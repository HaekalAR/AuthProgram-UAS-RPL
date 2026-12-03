// src/authService.js — layanan registrasi, login, pemulihan kata sandi, dan logout.

'use strict';

const crypto = require('node:crypto');
const config = require('./config');
const messages = require('./messages');
const { validatePhone, validatePassword } = require('./validators');
const { createUserStore } = require('./userStore');
const { createOtpService } = require('./otpService');
const { createSession } = require('./session');

function createAuthService(options = {}) {
  let userStore;
  let otpService;
  let session;
  // C1: gunakan user store yang diberikan pemanggil.
  if (options.userStore) userStore = options.userStore;
  // C2: buat user store in-memory secara default.
  else userStore = createUserStore();
  // C3: gunakan OTP service yang diberikan pemanggil.
  if (options.otpService) otpService = options.otpService;
  // C4: buat OTP service secara default.
  else otpService = createOtpService();
  // C5: gunakan sesi yang diberikan pemanggil.
  if (options.session) session = options.session;
  // C6: buat sesi secara default.
  else session = createSession();
  const registrationOtpVerified = new Set();
  const resetOtpVerified = new Set();

  return {
    startRegistration: (phoneInput) => startRegistration(phoneInput, userStore, otpService),
    verifyRegistrationOtp: (phoneInput, otpCode) => verifyRegistrationOtp(phoneInput, otpCode, userStore, otpService, registrationOtpVerified),
    completeRegistration: (phoneInput, otpCode, password) => completeRegistration(phoneInput, otpCode, password, userStore, otpService, registrationOtpVerified),
    login: (identifier, password) => login(identifier, password, userStore, session),
    startForgotPassword: (phoneInput) => startForgotPassword(phoneInput, userStore, otpService),
    verifyForgotPasswordOtp: (phoneInput, otpCode) => verifyForgotPasswordOtp(phoneInput, otpCode, userStore, otpService, resetOtpVerified),
    completeForgotPassword: (phoneInput, otpCode, newPassword) => completeForgotPassword(phoneInput, otpCode, newPassword, userStore, otpService, resetOtpVerified),
    logout: () => session.logout()
  };
}

function startRegistration(phoneInput, userStore, otpService) {
  const phone = validatePhone(phoneInput);
  // C1: nomor HP tidak valid.
  if (!phone.ok) return phone;
  // C2: nomor HP sudah terdaftar.
  if (userStore.findByPhone(phone.normalized)) return { ok: true, status: 'ALREADY_REGISTERED' };
  const sent = otpService.sendOtp(phone.normalized);
  // C3: OTP service menyatakan pengiriman gagal.
  if (sent) {
    // C4: hasil OTP merupakan objek gagal.
    if (sent.ok === false) return sent;
  }
  return { ok: true, status: 'OTP_SENT', otpMessage: getOtpMessage(sent) };
}

function verifyRegistrationOtp(phoneInput, otpCode, userStore, otpService, verifiedPhones) {
  const phone = validatePhone(phoneInput);
  // C1: nomor HP tidak valid.
  if (!phone.ok) return phone;
  // C2: nomor HP sudah memiliki akun.
  if (userStore.findByPhone(phone.normalized)) return { ok: false, code: 'ALREADY_REGISTERED', message: messages.REGISTERED };
  const verified = otpService.verifyOtp(phone.normalized, otpCode);
  // C3: verifikasi OTP gagal.
  if (!verified.ok) return verified;
  verifiedPhones.add(phone.normalized);
  return { ok: true };
}

function completeRegistration(phoneInput, otpCode, password, userStore, otpService, verifiedPhones) {
  const phone = validatePhone(phoneInput);
  // C1: nomor HP tidak valid.
  if (!phone.ok) return phone;
  // C2: nomor sudah terdaftar sebelum penyelesaian registrasi.
  if (userStore.findByPhone(phone.normalized)) return { ok: true, status: 'ALREADY_REGISTERED' };
  let verified;
  // C3: OTP sudah diverifikasi sebelum password diminta.
  if (verifiedPhones.has(phone.normalized)) verified = { ok: true };
  // C4: verifikasi OTP dilakukan langsung dalam satu pemanggilan.
  else verified = otpService.verifyOtp(phone.normalized, otpCode);
  // C5: OTP tidak valid, kedaluwarsa, atau belum diminta.
  if (!verified.ok) return verified;
  const pass = validatePassword(password);
  // C6: password tidak memenuhi aturan.
  if (!pass.ok) return pass;
  const created = userStore.create(phone.normalized, hashPassword(password));
  // C7: akun dibuat oleh proses lain sebelum penyimpanan selesai.
  if (!created) {
    verifiedPhones.delete(phone.normalized);
    return { ok: true, status: 'ALREADY_REGISTERED' };
  }
  verifiedPhones.delete(phone.normalized);
  return { ok: true, status: 'REGISTERED' };
}

function login(identifier, password, userStore, session) {
  // C1: identifier kosong.
  if (isEmpty(identifier)) return loginFailure();
  // C2: password kosong.
  if (isEmpty(password)) return loginFailure();
  const passwordResult = validatePassword(password);
  // C3: password tidak mungkin cocok karena formatnya tidak valid.
  if (!passwordResult.ok) return loginFailure();
  const phone = validatePhone(identifier);
  // C4: identifier bukan nomor HP yang valid.
  if (!phone.ok) return loginFailure();
  const user = userStore.findByPhone(phone.normalized);
  // C5: akun tidak ditemukan.
  if (!user) return loginFailure();
  // C6: password tidak cocok dengan hash tersimpan.
  if (!verifyPassword(password, user.passwordHash)) return loginFailure();
  session.login(phone.normalized);
  return { ok: true, status: 'LOGGED_IN' };
}

function startForgotPassword(phoneInput, userStore, otpService) {
  const phone = validatePhone(phoneInput);
  // C1: nomor HP tidak valid.
  if (!phone.ok) return phone;
  // C2: nomor belum terdaftar.
  if (!userStore.findByPhone(phone.normalized)) return accountNotFound();
  const sent = otpService.sendOtp(phone.normalized);
  // C3: OTP service menyatakan pengiriman gagal.
  if (sent) {
    // C4: hasil OTP merupakan objek gagal.
    if (sent.ok === false) return sent;
  }
  return { ok: true, status: 'OTP_SENT', otpMessage: getOtpMessage(sent) };
}

function verifyForgotPasswordOtp(phoneInput, otpCode, userStore, otpService, verifiedPhones) {
  const phone = validatePhone(phoneInput);
  // C1: nomor HP tidak valid.
  if (!phone.ok) return phone;
  // C2: nomor belum terdaftar.
  if (!userStore.findByPhone(phone.normalized)) return accountNotFound();
  const verified = otpService.verifyOtp(phone.normalized, otpCode);
  // C3: verifikasi OTP gagal.
  if (!verified.ok) return verified;
  verifiedPhones.add(phone.normalized);
  return { ok: true };
}

function completeForgotPassword(phoneInput, otpCode, newPassword, userStore, otpService, verifiedPhones) {
  const phone = validatePhone(phoneInput);
  // C1: nomor HP tidak valid.
  if (!phone.ok) return phone;
  // C2: nomor belum terdaftar.
  if (!userStore.findByPhone(phone.normalized)) return accountNotFound();
  let verified;
  // C3: OTP sudah diverifikasi sebelum password baru diminta.
  if (verifiedPhones.has(phone.normalized)) verified = { ok: true };
  // C4: verifikasi OTP dilakukan langsung dalam satu pemanggilan.
  else verified = otpService.verifyOtp(phone.normalized, otpCode);
  // C5: OTP tidak valid, kedaluwarsa, atau belum diminta.
  if (!verified.ok) return verified;
  const pass = validatePassword(newPassword);
  // C6: password baru tidak memenuhi aturan.
  if (!pass.ok) return pass;
  const updated = userStore.updatePassword(phone.normalized, hashPassword(newPassword));
  // C7: user tidak lagi tersedia saat pembaruan.
  if (!updated) {
    verifiedPhones.delete(phone.normalized);
    return accountNotFound();
  }
  verifiedPhones.delete(phone.normalized);
  return { ok: true, status: 'PASSWORD_UPDATED' };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(config.SCRYPT_SALT_BYTES);
  const digest = crypto.scryptSync(password, salt, config.SCRYPT_KEY_LENGTH);
  return `${salt.toString('hex')}:${digest.toString('hex')}`;
}

function verifyPassword(password, storedHash) {
  // C1: password bukan teks.
  if (typeof password !== 'string') return false;
  // C2: hash tersimpan bukan teks.
  if (typeof storedHash !== 'string') return false;
  const separator = storedHash.indexOf(':');
  // C3: format hash tidak memiliki pemisah salt dan digest.
  if (separator < 0) return false;
  const salt = Buffer.from(storedHash.slice(0, separator), 'hex');
  const expected = Buffer.from(storedHash.slice(separator + 1), 'hex');
  // C4: panjang salt tidak sesuai.
  if (salt.length !== config.SCRYPT_SALT_BYTES) return false;
  // C5: panjang digest tidak sesuai.
  if (expected.length !== config.SCRYPT_KEY_LENGTH) return false;
  const actual = crypto.scryptSync(password, salt, expected.length);
  // C6: ukuran hash aktual tidak sama dengan hash tersimpan.
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function isEmpty(value) {
  // C1: nilai null.
  if (value === null) return true;
  // C2: nilai tidak diberikan.
  if (value === undefined) return true;
  // C3: nilai bukan teks.
  if (typeof value !== 'string') return false;
  // C4: teks kosong atau hanya spasi.
  if (value.trim() === '') return true;
  return false;
}

function getOtpMessage(result) {
  // C1: OTP service langsung mengembalikan teks simulasi.
  if (typeof result === 'string') return result;
  // C2: hasil OTP bukan objek.
  if (!result) return '';
  // C3: OTP service mengembalikan objek dengan pesan teks.
  if (typeof result.message === 'string') return result.message;
  return '';
}

function loginFailure() {
  return { ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED };
}

function accountNotFound() {
  return { ok: false, code: 'ACCOUNT_NOT_FOUND', message: messages.ACCOUNT_NOT_FOUND };
}

module.exports = { createAuthService };
