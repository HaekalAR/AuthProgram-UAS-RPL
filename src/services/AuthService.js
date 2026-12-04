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
    if (typeof clock === 'function') this.clock = clock;
    else this.clock = () => new Date();
    this.pendingRegistrations = new Map();
    this.verifiedPurposes = new Set();
    this.sessionUsers = new Map();
    this.activeSessionToken = null;
  }

  register(data) {
    if (data === null) return check_username(undefined);
    else if (data === undefined) return check_username(undefined);
    else if (typeof data !== 'object') return check_username(undefined);
    if (!valid_username(data.username)) return check_username(data.username);
    else if (!valid_phone(data.phone)) return check_phone(data.phone);
    const phone = check_phone(data.phone).normalized;
    const account = { username: data.username, phoneNumber: phone };
    const duplicate = this.database.cekDuplikasi(account);
    if (duplicate === 'username') return failure('USERNAME_TAKEN', messages.USERNAME_TAKEN);
    else if (duplicate === 'phone') return failure('PHONE_TAKEN', messages.PHONE_TAKEN);
    this.pendingRegistrations.set(phone, { username: data.username, phoneNumber: phone, email: data.email });
    return success({ status: 'DATA_VALID' });
  }

  requestOtp(phoneInput, purpose) {
    const phone = this.validatedPhone(phoneInput);
    if (!phone.ok) return phone;
    if (purpose === 'RESET_PASSWORD') {
      if (!this.database.cariUserByPhone(phone.normalized)) return failure('ACCOUNT_NOT_FOUND', messages.ACCOUNT_NOT_FOUND);
    }
    const sent = this.otpService.sendOTP(phone.normalized, purpose);
    if (typeof sent !== 'string') return sent;
    return success({ status: 'OTP_SENT', phone: phone.normalized, otpMessage: sent });
  }

  resendOtp(phoneInput, purpose) {
    const phone = this.validatedPhone(phoneInput);
    if (!phone.ok) return phone;
    const sent = this.otpService.resendOTP(phone.normalized, purpose);
    if (typeof sent !== 'string') return sent;
    return success({ status: 'OTP_SENT', phone: phone.normalized, otpMessage: sent });
  }

  verifyOtp(phoneInput, code, purpose) {
    const phone = this.validatedPhone(phoneInput);
    if (!phone.ok) return phone;
    const verified = this.otpService.verifyOTP(phone.normalized, code, purpose);
    if (!verified.ok) return verified;
    if (purpose === 'REGISTER') this.verifiedPurposes.add(this.verificationKey(phone.normalized, purpose));
    else if (purpose === 'RESET_PASSWORD') this.verifiedPurposes.add(this.verificationKey(phone.normalized, purpose));
    return success();
  }

  async createPassword(phoneInput, password) {
    const phone = this.validatedPhone(phoneInput);
    if (!phone.ok) return phone;
    if (!this.verifiedPurposes.has(this.verificationKey(phone.normalized, 'REGISTER'))) {
      return failure('OTP_NOT_VERIFIED', messages.OTP_NOT_REQUESTED);
    }
    if (!valid_password(password)) return check_password(password);
    const pending = this.pendingRegistrations.get(phone.normalized);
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
    if (!saved) return this.duplicateAccountResult(pending);
    this.pendingRegistrations.delete(pending.phoneNumber);
    this.verifiedPurposes.delete(this.verificationKey(pending.phoneNumber, 'REGISTER'));
    return success({ status: 'REGISTERED', user });
  }

  async login(username, password) {
    const usernameResult = this.checkUsername(username);
    if (!usernameResult.ok) return usernameResult;
    const passwordResult = this.checkPassword(password);
    if (!passwordResult.ok) return passwordResult;
    const user = this.database.cariUserByUsername(username);
    if (!user) return loginFailure();
    const matches = await verifyPassword(password, user.password_hash, this.config);
    if (!matches) return loginFailure();
    if (this.config.LOGIN_REQUIRES_OTP === true) return this.requireLoginOtp(user);
    return this.createSession(user);
  }

  requireLoginOtp(user) {
    const sent = this.otpService.sendOTP(user.phoneNumber, 'LOGIN');
    if (typeof sent !== 'string') return sent;
    return success({ status: 'OTP_REQUIRED', phone: user.phoneNumber, otpMessage: sent });
  }

  loginWithOTP(phoneInput, code) {
    const phone = this.validatedPhone(phoneInput);
    if (!phone.ok) return phone;
    const verified = this.otpService.verifyOTP(phone.normalized, code, 'LOGIN');
    if (!verified.ok) return verified;
    const user = this.database.cariUserByPhone(phone.normalized);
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
    if (!saved) return loginFailure();
    this.sessionUsers.set(session.token, user);
    this.activeSessionToken = session.token;
    return success({ status: 'LOGGED_IN', token: session.token, session });
  }

  current() {
    if (!this.activeSessionToken) return null;
    const session = this.database.cariSession(this.activeSessionToken);
    if (!session) {
      this.activeSessionToken = null;
      return null;
    }
    if (typeof session.isActive !== 'function') {
      this.activeSessionToken = null;
      return null;
    } else if (!session.isActive(this.clock())) {
      this.activeSessionToken = null;
      return null;
    }
    const user = this.sessionUsers.get(session.token);
    if (!user) return null;
    return { user, session };
  }

  logout(token) {
    const session = this.database.cariSession(token);
    if (!session) return false;
    else if (typeof session.isActive !== 'function') return false;
    else if (!session.isActive(this.clock())) return false;
    else if (typeof session.invalidate !== 'function') return false;
    session.invalidate();
    this.sessionUsers.delete(session.token);
    if (this.activeSessionToken === session.token) this.activeSessionToken = null;
    return true;
  }

  async resetPassword(phoneInput, newPass) {
    const phone = this.validatedPhone(phoneInput);
    if (!phone.ok) return phone;
    const user = this.database.cariUserByPhone(phone.normalized);
    if (!user) return failure('PHONE_NOT_REGISTERED', messages.PHONE_NOT_REGISTERED);
    if (!this.verifiedPurposes.has(this.verificationKey(phone.normalized, 'RESET_PASSWORD'))) {
      return failure('OTP_NOT_VERIFIED', messages.OTP_NOT_REQUESTED);
    }
    if (!valid_password(newPass)) return check_password(newPass);
    const passwordHash = await hashPassword(newPass, this.config);
    const updated = this.database.updatePasswordHash(phone.normalized, passwordHash);
    if (!updated) return failure('PHONE_NOT_REGISTERED', messages.PHONE_NOT_REGISTERED);
    this.verifiedPurposes.delete(this.verificationKey(phone.normalized, 'RESET_PASSWORD'));
    return success({ status: 'PASSWORD_UPDATED' });
  }

  validatedPhone(phoneInput) {
    if (!valid_phone(phoneInput)) return check_phone(phoneInput);
    return check_phone(phoneInput);
  }

  checkUsername(username) {
    if (!valid_username(username)) return check_username(username);
    return check_username(username);
  }

  checkPassword(password) {
    if (!valid_password(password)) return check_password(password);
    return check_password(password);
  }

  duplicateAccountResult(account) {
    const duplicate = this.database.cekDuplikasi(account);
    if (duplicate === 'username') return failure('USERNAME_TAKEN', messages.USERNAME_TAKEN);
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
  if (typeof storedHash !== 'string') return Promise.resolve(false);
  const separator = storedHash.indexOf(':');
  if (separator < 0) return Promise.resolve(false);
  const salt = Buffer.from(storedHash.slice(0, separator), 'hex');
  const expected = Buffer.from(storedHash.slice(separator + 1), 'hex');
  if (salt.length !== config.SCRYPT_SALT_BYTES) return Promise.resolve(false);
  else if (expected.length !== config.SCRYPT_KEY_LENGTH) return Promise.resolve(false);
  return scrypt(password, salt, expected.length).then((actual) => {
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  });
}

function scrypt(password, salt, length) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, length, (error, key) => {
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
