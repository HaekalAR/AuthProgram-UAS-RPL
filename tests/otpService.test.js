'use strict';

const { createOtpService } = require('../src/otpService');
const config = require('../src/config');
const messages = require('../src/messages');

const PHONE = '081234567890';
const OTP = '123456';

function createOtpContext(options = {}) {
  let currentTime = 0;
  const otpService = createOtpService({
    now: () => currentTime,
    generateCode: options.generateCode || (() => OTP),
    config
  });
  return {
    otpService,
    setTime(value) { currentTime = value; }
  };
}

test('TC-OT-01: OTP benar diterima pada detik ke-10', () => {
  const { otpService, setTime } = createOtpContext();
  otpService.sendOtp(PHONE);
  setTime(10000);
  expect(otpService.verifyOtp(PHONE, OTP)).toEqual({ ok: true });
});

test('TC-OT-02: OTP salah menghasilkan pesan Shopee', () => {
  const { otpService } = createOtpContext();
  otpService.sendOtp(PHONE);
  expect(otpService.verifyOtp(PHONE, '676767')).toEqual({ ok: false, code: 'OTP_WRONG', message: messages.OTP_INVALID });
});

test.each([
  ['TC-OT-03', '12345'],
  ['TC-OT-04', '12345a']
])('%s: kode OTP dengan format salah ditolak', (id, code) => {
  const { otpService } = createOtpContext();
  otpService.sendOtp(PHONE);
  expect(otpService.verifyOtp(PHONE, code)).toMatchObject({ ok: false, code: 'OTP_WRONG' });
});

test('TC-OT-05: OTP masih valid tepat 60.000 ms setelah dikirim', () => {
  const { otpService, setTime } = createOtpContext();
  otpService.sendOtp(PHONE);
  setTime(60000);
  expect(otpService.verifyOtp(PHONE, OTP)).toEqual({ ok: true });
});

test('TC-OT-06: OTP kedaluwarsa setelah 60.001 ms', () => {
  const { otpService, setTime } = createOtpContext();
  otpService.sendOtp(PHONE);
  setTime(60001);
  expect(otpService.verifyOtp(PHONE, OTP)).toEqual({ ok: false, code: 'OTP_EXPIRED', message: messages.OTP_EXPIRED });
});

test('TC-OT-07: verifikasi tanpa permintaan OTP menghasilkan OTP_NOT_REQUESTED', () => {
  const { otpService } = createOtpContext();
  expect(otpService.verifyOtp(PHONE, OTP)).toMatchObject({ ok: false, code: 'OTP_NOT_REQUESTED' });
});

test('TC-OT-08: kirim ulang sebelum 60 detik ditolak', () => {
  const { otpService, setTime } = createOtpContext();
  otpService.sendOtp(PHONE);
  setTime(59999);
  expect(otpService.resendOtp(PHONE)).toMatchObject({ ok: false, code: 'OTP_RESEND_TOO_SOON' });
});

test('TC-OT-09: kirim ulang mengganti kode dan membatalkan kode lama', () => {
  const codes = [OTP, '654321'];
  let codeIndex = 0;
  const { otpService, setTime } = createOtpContext({ generateCode: () => codes[codeIndex++] });
  otpService.sendOtp(PHONE);
  setTime(60000);
  const resent = otpService.resendOtp(PHONE);
  expect(resent.ok).toBe(true);
  expect(otpService.verifyOtp(PHONE, OTP)).toMatchObject({ ok: false, code: 'OTP_WRONG' });
  expect(otpService.verifyOtp(PHONE, '654321')).toEqual({ ok: true });
});

test('TC-OT-10: kirim ulang kelima kali ditolak', () => {
  const { otpService, setTime } = createOtpContext();
  otpService.sendOtp(PHONE);
  for (let resendNumber = 1; resendNumber <= config.OTP_MAX_RESENDS; resendNumber += 1) {
    setTime(resendNumber * config.OTP_RESEND_DELAY_MS);
    expect(otpService.resendOtp(PHONE).ok).toBe(true);
  }
  setTime((config.OTP_MAX_RESENDS + 1) * config.OTP_RESEND_DELAY_MS);
  expect(otpService.resendOtp(PHONE)).toMatchObject({ ok: false, code: 'OTP_RESEND_LIMIT' });
});

test('TC-OT-11: OTP yang sukses diverifikasi hanya sekali pakai', () => {
  const { otpService } = createOtpContext();
  otpService.sendOtp(PHONE);
  expect(otpService.verifyOtp(PHONE, OTP)).toEqual({ ok: true });
  expect(otpService.verifyOtp(PHONE, OTP)).toMatchObject({ ok: false, code: 'OTP_NOT_REQUESTED' });
});
