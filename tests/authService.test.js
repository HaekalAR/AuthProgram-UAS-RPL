'use strict';

const { createAuthService } = require('../src/authService');
const { createOtpService } = require('../src/otpService');
const { createUserStore } = require('../src/userStore');
const { createSession } = require('../src/session');
const config = require('../src/config');
const messages = require('../src/messages');

const PHONE = '081234567890';
const OTP = '123456';
const PASSWORD = 'Abcdef1!';
const NEW_PASSWORD = 'Newpass2!';

function createContext() {
  let currentTime = 0;
  const userStore = createUserStore();
  const session = createSession();
  const otpService = createOtpService({
    now: () => currentTime,
    generateCode: () => OTP,
    config
  });
  const authService = createAuthService({ userStore, otpService, session });
  return { authService, userStore, session, setTime(value) { currentTime = value; } };
}

function registerAccount(context, phone = PHONE, password = PASSWORD) {
  context.authService.startRegistration(phone);
  context.authService.verifyRegistrationOtp(phone, OTP);
  return context.authService.completeRegistration(phone, OTP, password);
}

test('TC-RG-01: registrasi nomor valid belum terdaftar mengirim OTP', () => {
  const { authService } = createContext();
  expect(authService.startRegistration(PHONE)).toMatchObject({ ok: true, status: 'OTP_SENT' });
});

test('TC-RG-02: registrasi nomor yang sudah terdaftar memberi status ALREADY_REGISTERED', () => {
  const { authService, userStore } = createContext();
  userStore.create(PHONE, 'salt:digest');
  expect(authService.startRegistration(PHONE)).toEqual({ ok: true, status: 'ALREADY_REGISTERED' });
});

test('TC-RG-03: registrasi nomor tidak valid memberi PHONE_* dan pesan nomor salah', () => {
  const { authService } = createContext();
  const result = authService.startRegistration('067676767676767');
  expect(result.ok).toBe(false);
  expect(result.code).toMatch(/^PHONE_/);
  expect(result.message).toBe(messages.PHONE_INVALID);
});

test('TC-RG-04: OTP dan password valid membuat akun dengan password ter-hash', () => {
  const context = createContext();
  expect(registerAccount(context).ok).toBe(true);
  const user = context.userStore.findByPhone(PHONE);
  expect(user).not.toBeNull();
  expect(user.passwordHash).not.toBe(PASSWORD);
});

test('TC-RG-05: password tidak valid menolak registrasi dan akun tidak dibuat', () => {
  const context = createContext();
  context.authService.startRegistration(PHONE);
  context.authService.verifyRegistrationOtp(PHONE, OTP);
  const result = context.authService.completeRegistration(PHONE, OTP, 'Abc1');
  expect(result.ok).toBe(false);
  expect(context.userStore.findByPhone(PHONE)).toBeNull();
});

test('TC-LG-01: login benar mengaktifkan sesi', () => {
  const context = createContext();
  registerAccount(context);
  expect(context.authService.login(PHONE, PASSWORD).ok).toBe(true);
  expect(context.session.current()).toBe(PHONE);
});

test('TC-LG-02: password salah mengembalikan LOGIN_FAILED generik', () => {
  const context = createContext();
  registerAccount(context);
  expect(context.authService.login(PHONE, 'Wrongpass1!')).toEqual({ ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED });
});

test('TC-LG-03: akun tidak ada memakai pesan LOGIN_FAILED yang sama', () => {
  const context = createContext();
  registerAccount(context);
  const wrongPassword = context.authService.login(PHONE, 'Wrongpass1!');
  const missingAccount = context.authService.login('081234567891', PASSWORD);
  expect(missingAccount).toEqual({ ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED });
  expect(missingAccount.message).toBe(wrongPassword.message);
});

test('TC-LG-04: identifier kosong atau password kosong menghasilkan LOGIN_FAILED', () => {
  const context = createContext();
  const emptyIdentifier = context.authService.login('', PASSWORD);
  const emptyPassword = context.authService.login(PHONE, '');
  expect(emptyIdentifier).toEqual({ ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED });
  expect(emptyPassword).toEqual({ ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED });
});

test('TC-PATH-07: password nonkosong tetapi formatnya tidak valid menghasilkan LOGIN_FAILED', () => {
  const context = createContext();
  expect(context.authService.login(PHONE, 'a')).toEqual({ ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED });
});

test('TC-PATH-08: identifier nonkosong dengan format nomor salah menghasilkan LOGIN_FAILED', () => {
  const context = createContext();
  expect(context.authService.login('abc', PASSWORD)).toEqual({ ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED });
});

test('TC-FP-01: lupa password dengan nomor tidak valid memberi pesan nomor salah', () => {
  const { authService } = createContext();
  expect(authService.startForgotPassword('067676767676767')).toMatchObject({ ok: false, message: messages.PHONE_INVALID });
});

test('TC-FP-02: lupa password untuk nomor belum terdaftar memberi ACCOUNT_NOT_FOUND', () => {
  const { authService } = createContext();
  expect(authService.startForgotPassword(PHONE)).toEqual({ ok: false, code: 'ACCOUNT_NOT_FOUND', message: messages.ACCOUNT_NOT_FOUND });
});

test('TC-FP-03: reset password mengganti kredensial lama dengan yang baru', () => {
  const context = createContext();
  registerAccount(context);
  context.authService.startForgotPassword(PHONE);
  expect(context.authService.verifyForgotPasswordOtp(PHONE, OTP)).toEqual({ ok: true });
  expect(context.authService.completeForgotPassword(PHONE, OTP, NEW_PASSWORD).ok).toBe(true);
  expect(context.authService.login(PHONE, PASSWORD).code).toBe('LOGIN_FAILED');
  expect(context.authService.login(PHONE, NEW_PASSWORD).ok).toBe(true);
});

test('TC-LO-01: logout saat login mengembalikan true dan menghapus sesi', () => {
  const context = createContext();
  registerAccount(context);
  context.authService.login(PHONE, PASSWORD);
  expect(context.authService.logout()).toBe(true);
  expect(context.session.current()).toBeNull();
});

test('TC-LO-02: logout saat belum login mengembalikan false tanpa error', () => {
  const context = createContext();
  expect(context.authService.logout()).toBe(false);
  expect(context.session.current()).toBeNull();
});
