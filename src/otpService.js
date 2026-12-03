// src/otpService.js — pembangkitan, pengiriman simulasi, verifikasi, dan kirim ulang OTP.

'use strict';

const crypto = require('node:crypto');
const defaultConfig = require('./config');
const messages = require('./messages');

function createOtpService(options = {}) {
  const settings = { ...defaultConfig, ...options.config };
  let makeCode;
  // C1: pembangkit OTP diberikan sebagai dependency.
  if (typeof options.generateCode === 'function') makeCode = options.generateCode;
  // C2: gunakan pembangkit acak kriptografis bawaan.
  else makeCode = () => String(crypto.randomInt(0, 10 ** settings.OTP_LENGTH)).padStart(settings.OTP_LENGTH, '0');
  let getNow;
  // C3: penyedia waktu diberikan sebagai dependency.
  if (typeof options.now === 'function') getNow = options.now;
  // C4: gunakan jam sistem jika dependency waktu tidak diberikan.
  else getNow = () => Date.now();
  const records = new Map();
  const resendState = new Map();

  function sendOtp(phone) {
    const createdAt = getNow();
    const code = makeCode();
    records.set(phone, { code, createdAt });
    resendState.set(phone, { lastSentAt: createdAt, count: 0 });
    return { ok: true, message: simulateWhatsApp(phone, code) };
  }

  function verifyOtp(phone, code) {
    const record = records.get(phone);
    // C1: nomor belum pernah meminta OTP.
    if (!record) return { ok: false, code: 'OTP_NOT_REQUESTED' };
    // C2: masa berlaku OTP sudah terlewati.
    if (getNow() - record.createdAt > settings.OTP_TTL_MS) {
      return { ok: false, code: 'OTP_EXPIRED', message: messages.OTP_EXPIRED };
    }
    // C3: format atau isi kode OTP salah.
    if (!isValidCode(code, record.code, settings.OTP_LENGTH)) {
      return { ok: false, code: 'OTP_WRONG', message: messages.OTP_INVALID };
    }
    records.delete(phone);
    resendState.delete(phone);
    return { ok: true };
  }

  function resendOtp(phone) {
    const record = records.get(phone);
    // C1: belum ada OTP yang dapat dikirim ulang.
    if (!record) return { ok: false, code: 'OTP_NOT_REQUESTED' };
    const state = resendState.get(phone);
    const currentTime = getNow();
    // C2: jeda kirim ulang belum terlewati.
    if (currentTime - state.lastSentAt < settings.OTP_RESEND_DELAY_MS) {
      return { ok: false, code: 'OTP_RESEND_TOO_SOON' };
    }
    // C3: batas jumlah kirim ulang sudah tercapai.
    if (state.count >= settings.OTP_MAX_RESENDS) return { ok: false, code: 'OTP_RESEND_LIMIT' };
    const code = makeCode();
    records.set(phone, { code, createdAt: currentTime });
    resendState.set(phone, { lastSentAt: currentTime, count: state.count + 1 });
    return { ok: true, message: simulateWhatsApp(phone, code) };
  }

  return { sendOtp, verifyOtp, resendOtp };
}

function isValidCode(input, expected, length) {
  // C1: kode bukan teks.
  if (typeof input !== 'string') return false;
  // C2: jumlah digit tidak sesuai.
  if (input.length !== length) return false;
  for (const character of input) {
    // C3: karakter kode bukan digit.
    if (character < '0') return false;
    // C4: karakter kode melewati digit 9.
    if (character > '9') return false;
  }
  // C5: kode berbeda dari OTP aktif.
  if (input !== expected) return false;
  return true;
}

function simulateWhatsApp(phone, code) {
  return `[SIMULASI WhatsApp] Kode OTP untuk ${phone}: ${code}`;
}

module.exports = { createOtpService };
