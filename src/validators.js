// src/validators.js — validasi dan normalisasi nomor HP serta password.

'use strict';

const config = require('./config');
const messages = require('./messages');

/** Urutan: kosong, prefix internasional, digit, prefix 08, panjang minimum, panjang maksimum. */
function inspectPhone(input) {
  // C1: input bernilai null.
  if (input === null) return { code: 'PHONE_EMPTY', normalized: null };
  // C2: input tidak diberikan.
  if (input === undefined) return { code: 'PHONE_EMPTY', normalized: null };
  // C3: input bukan teks.
  if (typeof input !== 'string') return { code: 'PHONE_NOT_NUMERIC', normalized: null };
  let candidate = input.trim();
  // C4: input hanya berisi spasi.
  if (candidate === '') return { code: 'PHONE_EMPTY', normalized: null };
  // C5: prefix internasional +62 diubah ke 0.
  if (candidate.startsWith('+62')) candidate = `0${candidate.slice(3)}`;
  // C6: prefix internasional 62 diubah ke 0.
  else if (candidate.startsWith('62')) candidate = `0${candidate.slice(2)}`;
  // C7: prefix internasional lain tidak didukung.
  if (candidate.startsWith('+')) return { code: 'PHONE_BAD_PREFIX', normalized: null };
  for (const character of candidate) {
    // C8: karakter sebelum 0 bukan angka.
    if (character < '0') return { code: 'PHONE_NOT_NUMERIC', normalized: null };
    // C9: karakter setelah 9 bukan angka.
    if (character > '9') return { code: 'PHONE_NOT_NUMERIC', normalized: null };
  }
  // C10: prefix internal bukan 08.
  if (!candidate.startsWith('08')) return { code: 'PHONE_BAD_PREFIX', normalized: null };
  // C11: panjang kurang dari minimum.
  if (candidate.length < config.PHONE_MIN_DIGITS) return { code: 'PHONE_TOO_SHORT', normalized: candidate };
  // C12: panjang melebihi maksimum.
  if (candidate.length > config.PHONE_MAX_DIGITS) return { code: 'PHONE_TOO_LONG', normalized: candidate };
  return { code: null, normalized: candidate };
}

function normalizePhone(input) {
  const result = inspectPhone(input);
  // C1: nomor gagal dinormalisasi karena kosong, prefix salah, atau non-digit.
  if (result.normalized === null) return null;
  return result.normalized;
}

/** Urutan: kosong, non-digit, prefix salah, terlalu pendek, lalu terlalu panjang. */
function validatePhone(input) {
  const result = inspectPhone(input);
  // C1: input kosong.
  if (result.code === 'PHONE_EMPTY') return phoneFailure(result.code, result.normalized);
  // C2: input bukan digit.
  else if (result.code === 'PHONE_NOT_NUMERIC') return phoneFailure(result.code, result.normalized);
  // C3: prefix tidak didukung.
  else if (result.code === 'PHONE_BAD_PREFIX') return phoneFailure(result.code, result.normalized);
  // C4: nomor terlalu pendek.
  else if (result.code === 'PHONE_TOO_SHORT') return phoneFailure(result.code, result.normalized);
  // C5: nomor terlalu panjang.
  else if (result.code === 'PHONE_TOO_LONG') return phoneFailure(result.code, result.normalized);
  return { ok: true, code: null, message: null, normalized: result.normalized };
}

function phoneFailure(code, normalized) {
  return { ok: false, code, message: messages.PHONE_INVALID, normalized };
}

/** Urutan: kosong, panjang minimum, panjang maksimum, karakter, huruf besar, huruf kecil. */
function validatePassword(password) {
  // C1: password bernilai null.
  if (password === null) return passwordFailure('PASSWORD_EMPTY');
  // C2: password tidak diberikan.
  if (password === undefined) return passwordFailure('PASSWORD_EMPTY');
  // C3: password berupa teks kosong.
  if (password === '') return passwordFailure('PASSWORD_EMPTY');
  // C4: password bukan teks.
  if (typeof password !== 'string') return passwordFailure('PASSWORD_INVALID_CHAR');
  // C5: password terlalu pendek.
  if (password.length < config.PASSWORD_MIN_LENGTH) return passwordFailure('PASSWORD_TOO_SHORT');
  // C6: password terlalu panjang.
  if (password.length > config.PASSWORD_MAX_LENGTH) return passwordFailure('PASSWORD_TOO_LONG');

  let hasUppercase = false;
  let hasLowercase = false;
  // C9: masih ada karakter password yang harus diperiksa.
  for (const character of password) {
    const code = character.charCodeAt(0);
    // C7: karakter di bawah ASCII cetak tidak diizinkan.
    if (code < 33) return passwordFailure('PASSWORD_INVALID_CHAR');
    // C8: karakter di atas ASCII cetak tidak diizinkan.
    if (code > 126) return passwordFailure('PASSWORD_INVALID_CHAR');
    // C10: karakter mencapai rentang huruf besar ASCII.
    if (code >= 65) {
      // C11: karakter masih dalam rentang huruf besar ASCII.
      if (code <= 90) { hasUppercase = true; continue; }
    }
    // C12: karakter mencapai rentang huruf kecil ASCII.
    if (code >= 97) {
      // C13: karakter masih dalam rentang huruf kecil ASCII.
      if (code <= 122) { hasLowercase = true; continue; }
    }
    // Karakter cetak lainnya merupakan angka atau tanda baca ASCII.
  }
  // C14: password tidak memiliki huruf besar.
  if (!hasUppercase) return passwordFailure('PASSWORD_NO_UPPERCASE');
  // C15: password tidak memiliki huruf kecil.
  if (!hasLowercase) return passwordFailure('PASSWORD_NO_LOWERCASE');
  return { ok: true, code: null, message: null };
}

function passwordFailure(code) {
  return { ok: false, code, message: messages.PASSWORD_INVALID };
}

module.exports = { normalizePhone, validatePhone, validatePassword };
