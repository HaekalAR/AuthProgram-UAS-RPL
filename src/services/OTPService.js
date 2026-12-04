'use strict';

const crypto = require('node:crypto');
const defaultConfig = require('../config');
const messages = require('../messages');
const OTPCode = require('../models/OTPCode');

class OTPService {
  constructor({ database, clock, generate, config = {} } = {}) {
    this.database = database;
    this.config = { ...defaultConfig, ...config };
    if (typeof clock === 'function') this.clock = clock;
    else this.clock = () => new Date();
    if (typeof generate === 'function') this.codeGenerator = generate;
    else this.codeGenerator = () => String(crypto.randomInt(0, 10 ** this.config.OTP_LENGTH)).padStart(this.config.OTP_LENGTH, '0');
    this.sentAt = new Map();
  }

  generate() {
    return this.codeGenerator();
  }

  sendOTP(phone, purpose) {
    if (typeof phone !== 'string') return failure('PHONE_INVALID', messages.PHONE_INVALID);
    else if (phone === '') return failure('PHONE_INVALID', messages.PHONE_INVALID);
    else if (typeof purpose !== 'string') return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    else if (purpose === '') return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    const now = this.clock();
    return this.createAndSend(phone, purpose, now);
  }

  verifyOTP(phone, code, purpose) {
    if (code === null) return failure('OTP_EMPTY', messages.OTP_EMPTY);
    else if (code === undefined) return failure('OTP_EMPTY', messages.OTP_EMPTY);
    else if (code === '') return failure('OTP_EMPTY', messages.OTP_EMPTY);
    else if (!this.hasValidFormat(code)) return failure('OTP_BAD_FORMAT', messages.OTP_BAD_FORMAT);
    const otp = this.database.ambilKodeOTP(phone, purpose);
    if (!otp) return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    else if (otp.attempt >= this.config.OTP_MAX_ATTEMPTS) return failure('OTP_BLOCKED', messages.OTP_BLOCKED);
    else if (otp.isExpired(this.clock())) return failure('OTP_EXPIRED', messages.OTP_EXPIRED);
    else if (!otp.isMatch(code)) return this.recordWrongAttempt(otp);
    this.database.hapusKodeOTP(phone, purpose);
    this.sentAt.delete(this.key(phone, purpose));
    return success();
  }

  resendOTP(phone, purpose) {
    const otp = this.database.ambilKodeOTP(phone, purpose);
    if (!otp) return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    const now = this.clock();
    let previousTime = this.sentAt.get(this.key(phone, purpose));
    if (!previousTime) previousTime = otp.created_At;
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
    if (!saved) return failure('OTP_NOT_REQUESTED', messages.OTP_NOT_REQUESTED);
    this.sentAt.set(this.key(phone, purpose), createdAt);
    return `[SIMULASI ${this.config.OTP_CHANNEL}] Kode OTP untuk ${phone}: ${otp.code}`;
  }

  recordWrongAttempt(otp) {
    otp.attempt += 1;
    if (otp.attempt >= this.config.OTP_MAX_ATTEMPTS) return failure('OTP_BLOCKED', messages.OTP_BLOCKED);
    return failure('OTP_WRONG', messages.OTP_WRONG);
  }

  hasValidFormat(code) {
    if (typeof code !== 'string') return false;
    else if (code.length !== this.config.OTP_LENGTH) return false;
    for (const character of code) {
      if (character < '0') return false;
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
