'use strict';

const Database = require('../src/db/Database');
const OTPService = require('../src/services/OTPService');
const config = require('../src/config');
const messages = require('../src/messages');

const PHONE = '081234567890';
const PURPOSE = 'REGISTER';
const CODE = '123456';
const OTP_TTL = 5 * 60 * 1000;

function createFixture(generate = () => CODE) {
  let milliseconds = 0;
  const database = new Database();
  const otpService = new OTPService({
    database,
    clock: () => new Date(milliseconds),
    generate,
    config
  });
  return {
    database,
    otpService,
    setTime(value) { milliseconds = value; },
    getTime() { return milliseconds; }
  };
}

function send(fixture) {
  return fixture.otpService.sendOTP(PHONE, PURPOSE);
}

test.each([
  ['TC-O01', 10_000, CODE, true, null],
  ['TC-O02', 0, '654321', false, 'OTP_WRONG'],
  ['TC-O03', OTP_TTL + 1, CODE, false, 'OTP_EXPIRED'],
  ['TC-O04', 0, '', false, 'OTP_EMPTY'],
  ['TC-O05', 0, '12345', false, 'OTP_BAD_FORMAT'],
  ['TC-O06', 0, '12ab56', false, 'OTP_BAD_FORMAT'],
  ['TC-O09', OTP_TTL, CODE, true, null],
  ['TC-O10', OTP_TTL + 1, CODE, false, 'OTP_EXPIRED']
])('%s: verifikasi OTP sesuai input dan waktu', (id, elapsed, input, expectedOk, expectedCode) => {
  const fixture = createFixture();
  send(fixture);
  fixture.setTime(elapsed);
  const result = fixture.otpService.verifyOTP(PHONE, input, PURPOSE);
  expect(result.ok).toBe(expectedOk);
  if (expectedCode) {
    expect(result.code).toBe(expectedCode);
    if (expectedCode === 'OTP_WRONG') expect(result.message).toBe(messages.OTP_WRONG);
    if (expectedCode === 'OTP_EXPIRED') expect(result.message).toBe(messages.OTP_EXPIRED);
    if (expectedCode === 'OTP_EMPTY') expect(result.message).toBe(messages.OTP_EMPTY);
  }
});

test('TC-O07: tiga kegagalan memblokir percobaan berikutnya termasuk kode benar', () => {
  const fixture = createFixture();
  send(fixture);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = fixture.otpService.verifyOTP(PHONE, '654321', PURPOSE);
    expect(result.ok).toBe(false);
  }
  const blocked = fixture.otpService.verifyOTP(PHONE, CODE, PURPOSE);
  expect(blocked).toMatchObject({
    ok: false,
    code: 'OTP_BLOCKED',
    message: messages.OTP_BLOCKED
  });
});

test('TC-O08: kirim ulang sebelum jeda selesai ditolak', () => {
  const fixture = createFixture();
  send(fixture);
  fixture.setTime(config.OTP_RESEND_DELAY_MS - 1);
  const result = fixture.otpService.resendOTP(PHONE, PURPOSE);
  expect(result).toMatchObject({
    ok: false,
    code: 'OTP_RESEND_TOO_SOON',
    message: messages.OTP_RESEND_TOO_SOON
  });
});

test('TC-O11: kirim ulang mengganti OTP, mengabaikan kode lama, dan mereset attempt', () => {
  const codes = ['123456', '654321'];
  let generated = 0;
  const fixture = createFixture(() => codes[generated++]);
  send(fixture);
  const oldOtp = fixture.database.ambilKodeOTP(PHONE, PURPOSE);
  fixture.setTime(config.OTP_RESEND_DELAY_MS + 1);
  const resent = fixture.otpService.resendOTP(PHONE, PURPOSE);
  expect(typeof resent).toBe('string');
  const newOtp = fixture.database.ambilKodeOTP(PHONE, PURPOSE);
  expect(newOtp.otpId).not.toBe(oldOtp.otpId);
  expect(oldOtp.code).toBe('123456');
  expect(newOtp.code).toBe('654321');
  expect(newOtp.attempt).toBe(0);
  const oldCodeResult = fixture.otpService.verifyOTP(PHONE, '123456', PURPOSE);
  expect(oldCodeResult).toMatchObject({ ok: false, code: 'OTP_WRONG', message: messages.OTP_WRONG });
  const newCodeResult = fixture.otpService.verifyOTP(PHONE, '654321', PURPOSE);
  expect(newCodeResult.ok).toBe(true);
});

test('TC-O12: OTP sukses hanya dapat dipakai sekali', () => {
  const fixture = createFixture();
  send(fixture);
  expect(fixture.otpService.verifyOTP(PHONE, CODE, PURPOSE).ok).toBe(true);
  const repeated = fixture.otpService.verifyOTP(PHONE, CODE, PURPOSE);
  expect(repeated).toMatchObject({
    ok: false,
    code: 'OTP_NOT_REQUESTED',
    message: messages.OTP_NOT_REQUESTED
  });
});

test('TC-O13: verifikasi OTP yang belum diminta ditolak', () => {
  const fixture = createFixture();
  const result = fixture.otpService.verifyOTP(PHONE, CODE, PURPOSE);
  expect(result).toMatchObject({
    ok: false,
    code: 'OTP_NOT_REQUESTED',
    message: messages.OTP_NOT_REQUESTED
  });
});

test('TC-PATH-01: verifyOTP menerima jalur kode null ke hasil OTP_EMPTY', () => {
  const fixture = createFixture();
  const result = fixture.otpService.verifyOTP(PHONE, null, PURPOSE);
  expect(result).toMatchObject({ ok: false, code: 'OTP_EMPTY', message: messages.OTP_EMPTY });
});

test('TC-PATH-02: verifyOTP menerima jalur kode undefined ke hasil OTP_EMPTY', () => {
  const fixture = createFixture();
  const result = fixture.otpService.verifyOTP(PHONE, undefined, PURPOSE);
  expect(result).toMatchObject({ ok: false, code: 'OTP_EMPTY', message: messages.OTP_EMPTY });
});
