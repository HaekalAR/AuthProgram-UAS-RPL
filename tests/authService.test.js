'use strict';

const crypto = require('node:crypto');
const Database = require('../src/db/Database');
const OTPService = require('../src/services/OTPService');
const AuthService = require('../src/services/AuthService');
const User = require('../src/models/User');
const config = require('../src/config');
const messages = require('../src/messages');

const USERNAME = 'fainaya_01';
const PHONE = '081234567890';
const OTHER_PHONE = '081234567891';
const PASSWORD = 'Abcdef12';
const OTP = '123456';

function createFixture(configOverrides = {}) {
  let milliseconds = 0;
  const database = new Database();
  const activeConfig = { ...config, ...configOverrides };
  const clock = () => new Date(milliseconds);
  const otpService = new OTPService({
    database,
    clock,
    generate: () => OTP,
    config: activeConfig
  });
  const authService = new AuthService({ database, otpService, clock, config: activeConfig });
  return {
    database,
    otpService,
    authService,
    clock,
    setTime(value) { milliseconds = value; }
  };
}

function seedUser(fixture, { username = USERNAME, phone = PHONE, password = PASSWORD } = {}) {
  const salt = Buffer.alloc(config.SCRYPT_SALT_BYTES, 1);
  const digest = crypto.scryptSync(password, salt, config.SCRYPT_KEY_LENGTH);
  const user = new User({
    userId: 'fixture-user',
    username,
    phoneNumber: phone,
    email: '',
    password_hash: `${salt.toString('hex')}:${digest.toString('hex')}`,
    isVerified: true
  });
  fixture.database.simpanAkun(user);
  return user;
}

async function registerWithOtp(fixture, password = PASSWORD) {
  const registered = fixture.authService.register({ username: USERNAME, phone: PHONE, email: '' });
  fixture.authService.requestOtp(PHONE, 'REGISTER');
  fixture.authService.verifyOtp(PHONE, OTP, 'REGISTER');
  return fixture.authService.createPassword(PHONE, password);
}

test('TC-U08: registrasi dengan username terpakai ditolak', () => {
  const fixture = createFixture();
  seedUser(fixture);
  const result = fixture.authService.register({ username: USERNAME, phone: OTHER_PHONE, email: '' });
  expect(result).toMatchObject({
    ok: false,
    code: 'USERNAME_TAKEN',
    message: messages.USERNAME_TAKEN
  });
});

test('TC-U09: login username yang tidak terdaftar memakai pesan generik', async () => {
  const fixture = createFixture();
  const result = await fixture.authService.login('tidakada99', PASSWORD);
  expect(result).toMatchObject({
    ok: false,
    code: 'LOGIN_FAILED',
    message: 'Username atau password salah'
  });
});

test('TC-R01: registrasi valid yang belum terdaftar lolos DATA_VALID', () => {
  const fixture = createFixture();
  const result = fixture.authService.register({ username: USERNAME, phone: PHONE, email: '' });
  expect(result).toMatchObject({ ok: true, status: 'DATA_VALID' });
});

test('TC-R02: registrasi nomor HP yang sudah terdaftar ditolak', () => {
  const fixture = createFixture();
  seedUser(fixture);
  const result = fixture.authService.register({ username: 'user_lain', phone: PHONE, email: '' });
  expect(result).toMatchObject({ ok: false, code: 'PHONE_TAKEN', message: messages.PHONE_TAKEN });
});

test('TC-R03: createPassword sebelum OTP diverifikasi ditolak', async () => {
  const fixture = createFixture();
  fixture.authService.register({ username: USERNAME, phone: PHONE, email: '' });
  const result = await fixture.authService.createPassword(PHONE, PASSWORD);
  expect(result).toMatchObject({ ok: false, code: 'OTP_NOT_VERIFIED' });
});

test('TC-R04: OTP benar dan password valid menyimpan akun terverifikasi dengan hash', async () => {
  const fixture = createFixture();
  const result = await registerWithOtp(fixture);
  const user = fixture.database.cariUserByPhone(PHONE);
  expect(result.ok).toBe(true);
  expect(user).toBeTruthy();
  expect(user.isVerified).toBe(true);
  expect(user.password_hash).not.toBe(PASSWORD);
});

test('TC-R05: password tujuh karakter setelah OTP benar ditolak tanpa membuat akun', async () => {
  const fixture = createFixture();
  const result = await registerWithOtp(fixture, 'Abcde12');
  expect(result.ok).toBe(false);
  expect(fixture.database.cariUserByPhone(PHONE)).toBeNull();
});

test('TC-L01: login dengan username dan password benar membuat sesi', async () => {
  const fixture = createFixture({ LOGIN_REQUIRES_OTP: false });
  seedUser(fixture);
  const result = await fixture.authService.login(USERNAME, PASSWORD);
  expect(result.ok).toBe(true);
  expect(result.session).toBeTruthy();
  expect(result.session.isActive(fixture.clock())).toBe(true);
});

test('TC-L02: password salah menghasilkan LOGIN_FAILED generik', async () => {
  const fixture = createFixture();
  seedUser(fixture);
  const result = await fixture.authService.login(USERNAME, 'Salah123');
  expect(result).toMatchObject({ ok: false, code: 'LOGIN_FAILED', message: messages.LOGIN_FAILED });
});

test('TC-L03: username kosong ditolak oleh validasi sebelum pencarian database', async () => {
  const fixture = createFixture();
  const lookup = jest.spyOn(fixture.database, 'cariUserByUsername');
  const result = await fixture.authService.login('', PASSWORD);
  expect(result).toMatchObject({ ok: false, code: 'USERNAME_EMPTY' });
  expect(lookup).not.toHaveBeenCalled();
});

test('TC-PATH-03: login password tidak valid berhenti sebelum pencarian database', async () => {
  const fixture = createFixture();
  const lookup = jest.spyOn(fixture.database, 'cariUserByUsername');
  const result = await fixture.authService.login(USERNAME, 'short');
  expect(result).toMatchObject({ ok: false, code: 'PASSWORD_INVALID' });
  expect(lookup).not.toHaveBeenCalled();
});

test('TC-L04: konfigurasi wajib OTP mengirim OTP dan belum membuat sesi', async () => {
  const fixture = createFixture({ LOGIN_REQUIRES_OTP: true });
  seedUser(fixture);
  const result = await fixture.authService.login(USERNAME, PASSWORD);
  expect(result).toMatchObject({ ok: true, status: 'OTP_REQUIRED' });
  expect(result.otpMessage).toContain(OTP);
  expect(fixture.database.cariSession(result.token)).toBeNull();
  expect(fixture.database.ambilKodeOTP(PHONE, 'LOGIN')).toBeTruthy();
});

test('TC-L05: login dengan OTP benar membuat sesi', () => {
  const fixture = createFixture();
  seedUser(fixture);
  fixture.authService.requestOtp(PHONE, 'LOGIN');
  const result = fixture.authService.loginWithOTP(PHONE, OTP);
  expect(result.ok).toBe(true);
  expect(result.session).toBeTruthy();
});

test('TC-L06: OTP login salah ditolak tanpa membuat sesi', () => {
  const fixture = createFixture();
  seedUser(fixture);
  fixture.authService.requestOtp(PHONE, 'LOGIN');
  const result = fixture.authService.loginWithOTP(PHONE, '654321');
  expect(result.ok).toBe(false);
  expect(fixture.database.sessionsByToken.size).toBe(0);
});

test('TC-L07: akun tidak ada dan password salah menghasilkan pesan login yang sama', async () => {
  const fixture = createFixture();
  seedUser(fixture);
  const wrongPassword = await fixture.authService.login(USERNAME, 'Salah123');
  const missingAccount = await fixture.authService.login('tidakada99', PASSWORD);
  expect(wrongPassword.message).toBe('Username atau password salah');
  expect(missingAccount.message).toBe(wrongPassword.message);
});

test('TC-F01: OTP reset terverifikasi mengubah password dan mendukung login baru', async () => {
  const fixture = createFixture();
  seedUser(fixture);
  fixture.authService.requestOtp(PHONE, 'RESET_PASSWORD');
  fixture.authService.verifyOtp(PHONE, OTP, 'RESET_PASSWORD');
  const reset = await fixture.authService.resetPassword(PHONE, 'Newpass12');
  const oldLogin = await fixture.authService.login(USERNAME, PASSWORD);
  const newLogin = await fixture.authService.login(USERNAME, 'Newpass12');
  expect(reset.ok).toBe(true);
  expect(oldLogin).toMatchObject({ ok: false, code: 'LOGIN_FAILED' });
  expect(newLogin.ok).toBe(true);
});

test('TC-F02: reset password tanpa OTP terverifikasi ditolak', async () => {
  const fixture = createFixture();
  seedUser(fixture);
  const result = await fixture.authService.resetPassword(PHONE, 'Newpass12');
  expect(result.ok).toBe(false);
});

test('TC-F03: reset password untuk nomor belum terdaftar ditolak dengan pesan yang ditetapkan', async () => {
  const fixture = createFixture();
  const result = await fixture.authService.resetPassword(PHONE, 'Newpass12');
  expect(result).toMatchObject({
    ok: false,
    code: 'PHONE_NOT_REGISTERED',
    message: 'Nomor HP belum terdaftar'
  });
});

test('TC-LO01: logout pada sesi aktif menginvalidasi sesi', async () => {
  const fixture = createFixture();
  seedUser(fixture);
  const login = await fixture.authService.login(USERNAME, PASSWORD);
  expect(fixture.authService.logout(login.token)).toBe(true);
  expect(login.session.isActive(fixture.clock())).toBe(false);
});

test('TC-LO02: logout dengan token yang tidak dikenal mengembalikan false tanpa exception', () => {
  const fixture = createFixture();
  expect(() => fixture.authService.logout('unknown-token')).not.toThrow();
  expect(fixture.authService.logout('unknown-token')).toBe(false);
});

test('TC-LO03: sesi menjadi tidak aktif setelah lewat satu jam', async () => {
  const fixture = createFixture();
  seedUser(fixture);
  const login = await fixture.authService.login(USERNAME, PASSWORD);
  fixture.setTime(config.SESSION_TTL_MS + 1);
  expect(login.session.isActive(fixture.clock())).toBe(false);
});
