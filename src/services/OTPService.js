// Layanan pembangkitan, pengiriman simulasi, dan verifikasi OTP.
'use strict';

const crypto = require('node:crypto');
const defaultConfig = require('../config');
const messages = require('../messages');
const OTPCode = require('../models/OTPCode');

class OTPService {
  constructor({ database, clock, generate, config = {} } = {}) {
    this.database = database;
    this.config = { ...defaultConfig, ...config };
    // C1: clock diberikan oleh pemanggil.
    if (typeof clock === 'function') this.clock = clock;
    // C2: gunakan clock sistem jika tidak diinjeksi.
    else this.clock = () => new Date();
    // C3: generator kode diberikan oleh pemanggil.
    if (typeof generate === 'function') this.codeGenerator = generate;
    // C4: gunakan pembangkit acak kriptografis.
    else this.codeGenerator = () => String(crypto.randomInt(0, 10 ** this.config.OTP_LENGTH)).padStart(this.config.OTP_LENGTH, '0');
    this.sentAt = new Map();
  }

  generate() {
    return this.codeGenerator();
  }

  sendOTP(phone, purpose) {
    // C1: nomor tujuan bukan string.
    if (typeof phone !== 'string') return failure('PHONE_INVALID', messages.PHONE_INVALID);
    // C1: nomor tujuan berupa string kosong.
    else if (phone === '') return failure('PHONE_INVALID', messages.PHONE_INVALID);
    // C2: purpose bukan string.
    else if (typeof purpose !== 'string') return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    // C2: purpose berupa string kosong.
    else if (purpose === '') return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    const now = this.clock();
    return this.createAndSend(phone, purpose, now);
  }

  verifyOTP(phone, code, purpose) {
    // C1: kode bernilai null.
    if (code === null) return failure('OTP_EMPTY', messages.OTP_EMPTY);
    // C2: kode tidak diberikan.
    else if (code === undefined) return failure('OTP_EMPTY', messages.OTP_EMPTY);
    // C3: kode berupa teks kosong.
    else if (code === '') return failure('OTP_EMPTY', messages.OTP_EMPTY);
    // C4: kode bukan enam digit angka.
    else if (!this.hasValidFormat(code)) return failure('OTP_BAD_FORMAT', messages.OTP_BAD_FORMAT);
    const otp = this.database.ambilKodeOTP(phone, purpose);
    // C5: OTP belum diminta.
    if (!otp) return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    // C6: jumlah percobaan sudah mencapai batas.
    else if (otp.attempt >= this.config.OTP_MAX_ATTEMPTS) return failure('OTP_BLOCKED', messages.OTP_BLOCKED);
    // C7: waktu OTP telah melewati masa aktif.
    else if (otp.isExpired(this.clock())) return failure('OTP_EXPIRED', messages.OTP_EXPIRED);
    // C8: kode tidak cocok.
    else if (!otp.isMatch(code)) return this.recordWrongAttempt(otp);
    this.database.hapusKodeOTP(phone, purpose);
    this.sentAt.delete(this.key(phone, purpose));
    return success();
  }

  resendOTP(phone, purpose) {
    const otp = this.database.ambilKodeOTP(phone, purpose);
    // C1: OTP sebelumnya tidak ditemukan.
    if (!otp) return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    const now = this.clock();
    let previousTime = this.sentAt.get(this.key(phone, purpose));
    // C2: waktu pengiriman tidak ada di service state, gunakan waktu di record.
    if (!previousTime) previousTime = otp.created_At;
    // C3: jeda kirim ulang belum terlewati.
    if (now.getTime() - previousTime.getTime() < this.config.OTP_RESEND_DELAY_MS) {
      return failure('OTP_RESEND_TOO_SOON', messages.OTP_RESEND_TOO_SOON);
    }
    return this.createAndSend(phone, purpose, now);
  }

  createAndSend(phone, purpose, createdAt) {
    const otp = new OTPCode({
      otpId: crypto.randomUUID(),
      code: this.generate(),
      created_At: createdAt,
      expired_At: new Date(createdAt.getTime() + this.config.OTP_TTL_MS),
      attempt: 0,
      purpose,
      phone
    });
    const saved = this.database.simpanKodeOTP(otp);
    // C1: database menolak penyimpanan kode.
    if (!saved) return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    this.sentAt.set(this.key(phone, purpose), createdAt);
    return `[SIMULASI ${this.config.OTP_CHANNEL}] Kode OTP untuk ${phone}: ${otp.code}`;
  }

  recordWrongAttempt(otp) {
    otp.attempt += 1;
    // C1: percobaan salah mencapai batas blokir.
    if (otp.attempt >= this.config.OTP_MAX_ATTEMPTS) return failure('OTP_BLOCKED', messages.OTP_BLOCKED);
    return failure('OTP_WRONG', messages.OTP_WRONG);
  }

  hasValidFormat(code) {
    // C1: kode bukan string.
    if (typeof code !== 'string') return false;
    // C2: panjang kode tidak sesuai.
    else if (code.length !== this.config.OTP_LENGTH) return false;
    for (const character of code) {
      // C3: karakter berada sebelum digit nol.
      if (character < '0') return false;
      // C4: karakter berada setelah digit sembilan.
      else if (character > '9') return false;
    }
    return true;
  }

  key(phone, purpose) {
    return `${purpose}:${phone}`;
  }
}

function success() {
  return { ok: true, code: null, message: null };
}

function failure(code, message) {
  return { ok: false, code, message };
}

module.exports = OTPService;
