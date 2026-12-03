// Validasi username, nomor HP, dan password.
'use strict';

const config = require('./config');
const messages = require('./messages');

function check_username(username) {
  let result = success();
  // C1: username kosong atau tidak diberikan.
  if (isEmptyUsername(username)) result = failure('USERNAME_EMPTY');
  // C2: username lebih pendek dari batas minimum.
  else if (isUsernameTooShort(username)) result = failure('USERNAME_TOO_SHORT');
  // C3: username lebih panjang dari batas maksimum.
  else if (isUsernameTooLong(username)) result = failure('USERNAME_TOO_LONG');
  // C4: karakter pertama diizinkan.
  else if (hasAllowedFirstCharacter(username)) {
    // C5: semua karakter username diizinkan.
    if (areUsernameCharactersAllowed(username)) result = success();
    else result = failure('USERNAME_INVALID_CHAR');
  }
  // C4: karakter pertama tidak diizinkan.
  else result = failure('USERNAME_INVALID_CHAR');
  return result;
}

function isEmptyUsername(username) {
  // C1: username bernilai null.
  if (username === null) return true;
  // C2: username tidak diberikan.
  else if (username === undefined) return true;
  // C3: username berupa string kosong.
  else if (username === '') return true;
  return false;
}

function hasAllowedFirstCharacter(username) {
  // C1: username bukan teks.
  if (typeof username !== 'string') return false;
  return isUsernameCharacter(username[0]);
}

function isUsernameTooShort(username) {
  // C1: panjang hanya diperiksa pada input teks.
  if (typeof username !== 'string') return false;
  return username.length < config.USERNAME_MIN_LENGTH;
}

function isUsernameTooLong(username) {
  // C1: panjang hanya diperiksa pada input teks.
  if (typeof username !== 'string') return false;
  return username.length > config.USERNAME_MAX_LENGTH;
}

function areUsernameCharactersAllowed(username) {
  for (const character of username) {
    // C1: ada karakter selain huruf, angka, atau underscore.
    if (!isUsernameCharacter(character)) return false;
  }
  return true;
}

function isUsernameCharacter(character) {
  const code = character.charCodeAt(0);
  // C1: karakter berada mulai rentang angka.
  if (code >= 48) {
    // C2: karakter masih di rentang angka.
    if (code <= 57) return true;
  }
  // C3: karakter berada mulai rentang huruf besar.
  if (code >= 65) {
    // C4: karakter masih di rentang huruf besar.
    if (code <= 90) return true;
  }
  // C5: karakter berada mulai rentang huruf kecil.
  if (code >= 97) {
    // C6: karakter masih di rentang huruf kecil.
    if (code <= 122) return true;
  }
  // C7: karakter adalah underscore.
  if (code === 95) return true;
  return false;
}

function check_phone(phone) {
  // C1: nomor bernilai null.
  if (phone === null) return phoneFailure();
  // C1: nomor tidak diberikan.
  else if (phone === undefined) return phoneFailure();
  // C1: nomor berupa string kosong.
  else if (phone === '') return phoneFailure();
  // C2: nomor bukan teks.
  else if (typeof phone !== 'string') return phoneFailure();

  let normalized = phone;
  // C3: prefix internasional plus 62 dinormalisasi.
  if (normalized.startsWith('+62')) normalized = `0${normalized.slice(3)}`;
  // C4: prefix internasional 62 dinormalisasi.
  else if (normalized.startsWith('62')) normalized = `0${normalized.slice(2)}`;

  for (const character of normalized) {
    // C5: karakter berada di bawah angka 0.
    if (character < '0') return phoneFailure();
    // C6: karakter berada di atas angka 9.
    else if (character > '9') return phoneFailure();
  }
  // C7: nomor tidak diawali 08.
  if (!normalized.startsWith('08')) return phoneFailure();
  // C8: panjang nomor kurang dari batas minimum.
  else if (normalized.length < config.PHONE_MIN_DIGITS) return phoneFailure();
  // C9: panjang nomor melebihi batas maksimum.
  else if (normalized.length > config.PHONE_MAX_DIGITS) return phoneFailure();
  return { ok: true, code: null, message: null, normalized };
}

function check_password(password) {
  // C1: password bernilai null.
  if (password === null) return passwordFailure();
  // C1: password tidak diberikan.
  else if (password === undefined) return passwordFailure();
  // C1: password berupa string kosong.
  else if (password === '') return passwordFailure();
  // C1: password bukan teks.
  else if (typeof password !== 'string') return passwordFailure();
  // C2: panjang password kurang dari batas minimum.
  else if (password.length < config.PASSWORD_MIN_LENGTH) return passwordFailure();
  // C3: panjang password melebihi batas maksimum.
  else if (password.length > config.PASSWORD_MAX_LENGTH) return passwordFailure();
  return success();
}

function valid_username(username) {
  return check_username(username).ok;
}

function valid_phone(phone) {
  return check_phone(phone).ok;
}

function valid_password(password) {
  return check_password(password).ok;
}

function success() {
  return { ok: true, code: null, message: null };
}

function failure(code) {
  return { ok: false, code, message: messages[code] };
}

function phoneFailure() {
  return failure('PHONE_INVALID');
}

function passwordFailure() {
  return failure('PASSWORD_INVALID');
}

module.exports = {
  check_username,
  check_phone,
  check_password,
  valid_username,
  valid_phone,
  valid_password
};
