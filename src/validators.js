'use strict';

const config = require('./config');
const messages = require('./messages');

function check_username(username) {
  let result = success();
  if (isEmptyUsername(username)) result = failure('USERNAME_EMPTY');
  else if (isUsernameTooShort(username)) result = failure('USERNAME_TOO_SHORT');
  else if (isUsernameTooLong(username)) result = failure('USERNAME_TOO_LONG');
  else if (hasAllowedFirstCharacter(username)) {
    if (areUsernameCharactersAllowed(username)) result = success();
    else result = failure('USERNAME_INVALID_CHAR');
  }
  else result = failure('USERNAME_INVALID_CHAR');
  return result;
}

function isEmptyUsername(username) {
  if (username === null) return true;
  else if (username === undefined) return true;
  else if (username === '') return true;
  return false;
}

function hasAllowedFirstCharacter(username) {
  if (typeof username !== 'string') return false;
  return isUsernameCharacter(username[0]);
}

function isUsernameTooShort(username) {
  if (typeof username !== 'string') return false;
  return username.length < config.USERNAME_MIN_LENGTH;
}

function isUsernameTooLong(username) {
  if (typeof username !== 'string') return false;
  return username.length > config.USERNAME_MAX_LENGTH;
}

function areUsernameCharactersAllowed(username) {
  for (const character of username) {
    if (!isUsernameCharacter(character)) return false;
  }
  return true;
}

function isUsernameCharacter(character) {
  const code = character.charCodeAt(0);
  if (code >= 48) {
    if (code <= 57) return true;
  }
  if (code >= 65) {
    if (code <= 90) return true;
  }
  if (code >= 97) {
    if (code <= 122) return true;
  }
  if (code === 95) return true;
  return false;
}

function check_phone(phone) {
  if (phone === null) return phoneFailure();
  else if (phone === undefined) return phoneFailure();
  else if (phone === '') return phoneFailure();
  else if (typeof phone !== 'string') return phoneFailure();

  let normalized = phone;
  if (normalized.startsWith('+62')) normalized = `0${normalized.slice(3)}`;
  else if (normalized.startsWith('62')) normalized = `0${normalized.slice(2)}`;

  for (const character of normalized) {
    if (character < '0') return phoneFailure();
    else if (character > '9') return phoneFailure();
  }
  if (!normalized.startsWith('08')) return phoneFailure();
  else if (normalized.length < config.PHONE_MIN_DIGITS) return phoneFailure();
  else if (normalized.length > config.PHONE_MAX_DIGITS) return phoneFailure();
  return { ok: true, code: null, message: null, normalized };
}

function check_password(password) {
  if (password === null) return passwordFailure();
  else if (password === undefined) return passwordFailure();
  else if (password === '') return passwordFailure();
  else if (typeof password !== 'string') return passwordFailure();
  else if (password.length < config.PASSWORD_MIN_LENGTH) return passwordFailure();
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
