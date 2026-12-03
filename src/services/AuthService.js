// Layanan alur registrasi, login, dan reset password.
'use strict';

const crypto = require('node:crypto');
const defaultConfig = require('../config');
const messages = require('../messages');
const User = require('../models/User');
const Session = require('../models/Session');
const {
  valid_username,
  valid_phone,
  valid_password,
  check_username,
  check_phone,
  check_password
} = require('../validators');

class AuthService {
  constructor({ database, otpService, clock, config = {} } = {}) {
    this.database = database;
    this.otpService = otpService;
    this.config = { ...defaultConfig, ...config };
    // C1: clock disediakan oleh pemanggil.
    if (typeof clock === 'function') this.clock = clock;
    // C2: gunakan clock sistem bila tidak diinjeksi.
    else this.clock = () => new Date();
    this.pendingRegistrations = new Map();
    this.verifiedPurposes = new Set();
    this.sessionUsers = new Map();
    this.activeSessionToken = null;
  }

  register(data) {
    // C1: data registrasi null.
    if (data === null) return check_username(undefined);
    // C2: data registrasi tidak diberikan.
    else if (data === undefined) return check_username(undefined);
    // C3: data registrasi bukan objek.
    else if (typeof data !== 'object') return check_username(undefined);
    // C4: username tidak valid.
    if (!valid_username(data.username)) return check_username(data.username);
    // C5: nomor HP tidak valid.
    else if (!valid_phone(data.phone)) return check_phone(data.phone);
    const phone = check_phone(data.phone).normalized;
    const account = { username: data.username, phoneNumber: phone };
    const duplicate = this.database.cekDuplikasi(account);
    // C6: username telah digunakan.
    if (duplicate === 'username') return failure('USERNAME_TAKEN', messages.USERNAME_TAKEN);
    // C7: nomor HP telah digunakan.
    else if (duplicate === 'phone') return failure('PHONE_TAKEN', messages.PHONE_TAKEN);
    this.pendingRegistrations.set(phone, { username: data.username, phoneNumber: phone, email: data.email });
    return success({ status: 'DATA_VALID' });
  }

  requestOtp(phoneInput, purpose) {
    const phone = this.validatedPhone(phoneInput);
    // C1: nomor HP tidak valid.
    if (!phone.ok) return phone;
    // C2: permintaan reset mengarah ke nomor yang tidak terdaftar.
    if (purpose === 'RESET_PASSWORD') {
      // C3: akun dengan nomor reset tidak ditemukan.
      if (!this.database.cariUserByPhone(phone.normalized)) return failure('ACCOUNT_NOT_FOUND', messages.ACCOUNT_NOT_FOUND);
    }
    const sent = this.otpService.sendOTP(phone.normalized, purpose);
    // C4: pengiriman OTP ditolak layanan.
    if (typeof sent !== 'string') return sent;
    return success({ status: 'OTP_SENT', phone: phone.normalized, otpMessage: sent });
  }

  resendOtp(phoneInput, purpose) {
    const phone = this.validatedPhone(phoneInput);
    // C1: nomor HP tidak valid.
    if (!phone.ok) return phone;
    const sent = this.otpService.resendOTP(phone.normalized, purpose);
    // C2: kirim ulang ditolak layanan.
    if (typeof sent !== 'string') return sent;
    return success({ status: 'OTP_SENT', phone: phone.normalized, otpMessage: sent });
  }

  verifyOtp(phoneInput, code, purpose) {
    const phone = this.validatedPhone(phoneInput);
    // C1: nomor HP tidak valid.
    if (!phone.ok) return phone;
    const verified = this.otpService.verifyOTP(phone.normalized, code, purpose);
    // C2: OTP tidak valid.
    if (!verified.ok) return verified;
    // C3: OTP registrasi berhasil diverifikasi.
    if (purpose === 'REGISTER') this.verifiedPurposes.add(this.verificationKey(phone.normalized, purpose));
    // C4: OTP reset berhasil diverifikasi.
    else if (purpose === 'RESET_PASSWORD') this.verifiedPurposes.add(this.verificationKey(phone.normalized, purpose));
    return success();
  }

  async createPassword(phoneInput, password) {
    const phone = this.validatedPhone(phoneInput);
    // C1: nomor HP tidak valid.
    if (!phone.ok) return phone;
    // C2: OTP registrasi belum diverifikasi.
    if (!this.verifiedPurposes.has(this.verificationKey(phone.normalized, 'REGISTER'))) {
      return failure('OTP_NOT_VERIFIED', messages.OTP_NOT_REQUESTED);
    }
    // C3: password tidak memenuhi aturan.
    if (!valid_password(password)) return check_password(password);
    const pending = this.pendingRegistrations.get(phone.normalized);
    // C4: data registrasi tertunda tidak ditemukan.
    if (!pending) return failure('OTP_NOT_VERIFIED', messages.OTP_NOT_REQUESTED);
    const passwordHash = await hashPassword(password, this.config);
    return this.saveRegisteredUser(pending, passwordHash);
  }

  async saveRegisteredUser(pending, passwordHash) {
    const user = new User({
      userId: crypto.randomUUID(),
      username: pending.username,
      phoneNumber: pending.phoneNumber,
      email: pending.email,
      password_hash: passwordHash,
      isVerified: true
    });
    const saved = this.database.simpanAkun(user);
    // C1: akun gagal disimpan karena duplikat.
    if (!saved) return this.duplicateAccountResult(pending);
    this.pendingRegistrations.delete(pending.phoneNumber);
    this.verifiedPurposes.delete(this.verificationKey(pending.phoneNumber, 'REGISTER'));
    return success({ status: 'REGISTERED', user });
  }

  async login(username, password) {
    const usernameResult = this.checkUsername(username);
    // C1: format username tidak valid.
    if (!usernameResult.ok) return usernameResult;
    const passwordResult = this.checkPassword(password);
    // C2: format password tidak valid.
    if (!passwordResult.ok) return passwordResult;
    const user = this.database.cariUserByUsername(username);
    // C3: akun dengan username tersebut tidak ditemukan.
    if (!user) return loginFailure();
    const matches = await verifyPassword(password, user.password_hash, this.config);
    // C4: password tidak cocok dengan hash.
    if (!matches) return loginFailure();
    // C5: konfigurasi mewajibkan OTP saat login.
    if (this.config.LOGIN_REQUIRES_OTP === true) return this.requireLoginOtp(user);
    return this.createSession(user);
  }

  requireLoginOtp(user) {
    const sent = this.otpService.sendOTP(user.phoneNumber, 'LOGIN');
    // C1: pengiriman OTP gagal.
    if (typeof sent !== 'string') return sent;
    return success({ status: 'OTP_REQUIRED', phone: user.phoneNumber, otpMessage: sent });
  }

  loginWithOTP(phoneInput, code) {
    const phone = this.validatedPhone(phoneInput);
    // C1: nomor HP tidak valid.
    if (!phone.ok) return phone;
    const verified = this.otpService.verifyOTP(phone.normalized, code, 'LOGIN');
    // C2: OTP login tidak valid.
    if (!verified.ok) return verified;
    const user = this.database.cariUserByPhone(phone.normalized);
    // C3: nomor HP tidak memiliki akun.
    if (!user) return loginFailure();
    return this.createSession(user);
  }

  createSession(user) {
    const createdAt = this.clock();
    const session = new Session({
      token: crypto.randomBytes(this.config.SESSION_TOKEN_BYTES).toString('hex'),
      created_At: createdAt,
      expired_At: new Date(createdAt.getTime() + this.config.SESSION_TTL_MS)
    });
    const saved = this.database.simpanSession(session);
    // C1: database menolak penyimpanan sesi.
    if (!saved) return loginFailure();
    this.sessionUsers.set(session.token, user);
    this.activeSessionToken = session.token;
    return success({ status: 'LOGGED_IN', token: session.token, session });
  }

  current() {
    // C1: token sesi aktif belum ada.
    if (!this.activeSessionToken) return null;
    const session = this.database.cariSession(this.activeSessionToken);
    // C2: sesi aktif tidak ditemukan.
    if (!session) {
      this.activeSessionToken = null;
      return null;
    }
    // C3: sesi tidak memiliki pemeriksaan aktivitas atau sudah tidak aktif.
    if (typeof session.isActive !== 'function') {
      this.activeSessionToken = null;
      return null;
    } else if (!session.isActive(this.clock())) {
      this.activeSessionToken = null;
      return null;
    }
    const user = this.sessionUsers.get(session.token);
    // C4: user sesi tidak tersedia.
    if (!user) return null;
    return { user, session };
  }

  logout(token) {
    const session = this.database.cariSession(token);
    // C1: token sesi tidak ditemukan.
    if (!session) return false;
    // C2: objek sesi tidak memiliki method pemeriksaan aktivitas.
    else if (typeof session.isActive !== 'function') return false;
    // C3: sesi sudah tidak aktif atau kedaluwarsa.
    else if (!session.isActive(this.clock())) return false;
    // C4: objek sesi tidak memiliki method invalidasi.
    else if (typeof session.invalidate !== 'function') return false;
    session.invalidate();
    this.sessionUsers.delete(session.token);
    // C5: sesi yang keluar adalah sesi aktif pada TUI.
    if (this.activeSessionToken === session.token) this.activeSessionToken = null;
    return true;
  }

  async resetPassword(phoneInput, newPass) {
    const phone = this.validatedPhone(phoneInput);
    // C1: nomor HP tidak valid.
    if (!phone.ok) return phone;
    const user = this.database.cariUserByPhone(phone.normalized);
    // C2: nomor HP belum terdaftar.
    if (!user) return failure('PHONE_NOT_REGISTERED', messages.PHONE_NOT_REGISTERED);
    // C3: OTP reset belum diverifikasi.
    if (!this.verifiedPurposes.has(this.verificationKey(phone.normalized, 'RESET_PASSWORD'))) {
      return failure('OTP_NOT_VERIFIED', messages.OTP_NOT_REQUESTED);
    }
    // C4: password baru tidak valid.
    if (!valid_password(newPass)) return check_password(newPass);
    const passwordHash = await hashPassword(newPass, this.config);
    const updated = this.database.updatePasswordHash(phone.normalized, passwordHash);
    // C5: akun tidak dapat diperbarui.
    if (!updated) return failure('PHONE_NOT_REGISTERED', messages.PHONE_NOT_REGISTERED);
    this.verifiedPurposes.delete(this.verificationKey(phone.normalized, 'RESET_PASSWORD'));
    return success({ status: 'PASSWORD_UPDATED' });
  }

  validatedPhone(phoneInput) {
    // C1: nomor gagal divalidasi.
    if (!valid_phone(phoneInput)) return check_phone(phoneInput);
    return check_phone(phoneInput);
  }

  checkUsername(username) {
    // C1: username tidak valid.
    if (!valid_username(username)) return check_username(username);
    return check_username(username);
  }

  checkPassword(password) {
    // C1: password tidak valid.
    if (!valid_password(password)) return check_password(password);
    return check_password(password);
  }

  duplicateAccountResult(account) {
    const duplicate = this.database.cekDuplikasi(account);
    // C1: username terduplikasi.
    if (duplicate === 'username') return failure('USERNAME_TAKEN', messages.USERNAME_TAKEN);
    // C2: nomor HP terduplikasi.
    return failure('PHONE_TAKEN', messages.PHONE_TAKEN);
  }

  verificationKey(phone, purpose) {
    return `${purpose}:${phone}`;
  }
}

function hashPassword(password, config) {
  const salt = crypto.randomBytes(config.SCRYPT_SALT_BYTES);
  return scrypt(password, salt, config.SCRYPT_KEY_LENGTH).then((digest) => {
    return `${salt.toString('hex')}:${digest.toString('hex')}`;
  });
}

function verifyPassword(password, storedHash, config) {
  // C1: hash tersimpan bukan string.
  if (typeof storedHash !== 'string') return Promise.resolve(false);
  const separator = storedHash.indexOf(':');
  // C2: hash tidak memiliki pemisah salt dan hasil.
  if (separator < 0) return Promise.resolve(false);
  const salt = Buffer.from(storedHash.slice(0, separator), 'hex');
  const expected = Buffer.from(storedHash.slice(separator + 1), 'hex');
  // C3: ukuran salt tidak sesuai konfigurasi.
  if (salt.length !== config.SCRYPT_SALT_BYTES) return Promise.resolve(false);
  // C4: ukuran hasil scrypt tidak sesuai konfigurasi.
  else if (expected.length !== config.SCRYPT_KEY_LENGTH) return Promise.resolve(false);
  return scrypt(password, salt, expected.length).then((actual) => {
    // C5: ukuran hasil kalkulasi tidak cocok.
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  });
}

function scrypt(password, salt, length) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, length, (error, key) => {
      // C1: operasi scrypt gagal.
      if (error) reject(error);
      else resolve(key);
    });
  });
}

function success(properties = {}) {
  return { ok: true, code: null, message: null, ...properties };
}

function failure(code, message) {
  return { ok: false, code, message };
}

function loginFailure() {
  return failure('LOGIN_FAILED', messages.LOGIN_FAILED);
}

module.exports = AuthService;
