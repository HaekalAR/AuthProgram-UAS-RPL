'use strict';

const { normalizePhone, validatePhone, validatePassword } = require('../src/validators');
const messages = require('../src/messages');

const phoneCases = [
  ['TC-PH-01', '081234567890', null, 'valid'],
  ['TC-PH-02', '+6281234567890', '081234567890', 'valid'],
  ['TC-PH-03', '6281234567890', '081234567890', 'valid'],
  ['TC-PH-04', '', null, 'PHONE_EMPTY'],
  ['TC-PH-05', 'abcdefg', null, 'PHONE_NOT_NUMERIC'],
  ['TC-PH-06', '0812-3456 7890', null, 'PHONE_NOT_NUMERIC'],
  ['TC-PH-07', '067676767676767', null, 'PHONE_BAD_PREFIX'],
  ['TC-PH-08', '081234567', null, 'PHONE_TOO_SHORT'],
  ['TC-PH-09', '0812345678', null, 'valid'],
  ['TC-PH-10', '0812345678901', null, 'valid'],
  ['TC-PH-11', '08123456789012', null, 'PHONE_TOO_LONG']
];

test.each(phoneCases)('%s: validasi nomor HP %s', (id, input, normalized, expected) => {
  const result = validatePhone(input);
  if (expected === 'valid') {
    expect(result.ok).toBe(true);
    if (normalized !== null) expect(result.normalized).toBe(normalized);
    return;
  }
  expect(result).toMatchObject({ ok: false, code: expected });
  if (['TC-PH-04', 'TC-PH-05', 'TC-PH-06', 'TC-PH-07'].includes(id)) {
    expect(result.message).toBe(messages.PHONE_INVALID);
  }
});

const passwordCases = [
  ['TC-PW-01', '', 'PASSWORD_EMPTY'],
  ['TC-PW-02', 'a', 'invalid-with-rule-message'],
  ['TC-PW-03', 'Abcdef1', 'PASSWORD_TOO_SHORT'],
  ['TC-PW-04', 'Abcdefg1', 'valid'],
  ['TC-PW-05', 'Abcdefghijklmn1!', 'valid'],
  ['TC-PW-06', 'Abcdefghijklmno1!', 'PASSWORD_TOO_LONG'],
  ['TC-PW-07', 'abcdefg1', 'PASSWORD_NO_UPPERCASE'],
  ['TC-PW-08', 'ABCDEFG1', 'PASSWORD_NO_LOWERCASE'],
  ['TC-PW-09', 'Abcdef 1', 'PASSWORD_INVALID_CHAR'],
  ['TC-PW-10', 'Abcdef1!', 'valid']
];

test.each(passwordCases)('%s: validasi password', (id, password, expected) => {
  const result = validatePassword(password);
  if (expected === 'valid') {
    expect(result.ok).toBe(true);
    return;
  }
  if (expected === 'invalid-with-rule-message') {
    expect(result.ok).toBe(false);
    expect(result.message).toBe(messages.PASSWORD_INVALID);
    return;
  }
  expect(result).toMatchObject({ ok: false, code: expected, message: messages.PASSWORD_INVALID });
});

test('TC-PATH-01: password null menutup cabang kosong C1', () => {
  expect(validatePassword(null)).toMatchObject({ ok: false, code: 'PASSWORD_EMPTY' });
});

test('TC-PATH-02: password undefined menutup cabang kosong C2', () => {
  expect(validatePassword(undefined)).toMatchObject({ ok: false, code: 'PASSWORD_EMPTY' });
});

test('TC-PATH-03: password bukan teks menutup cabang C4', () => {
  expect(validatePassword(12345678)).toMatchObject({ ok: false, code: 'PASSWORD_INVALID_CHAR' });
});

test('TC-PATH-04: karakter non-ASCII menutup cabang C8', () => {
  expect(validatePassword('Abcdef1😊')).toMatchObject({ ok: false, code: 'PASSWORD_INVALID_CHAR' });
});

test('TC-PATH-05: tanda baca ASCII [ menutup cabang gagal batas C11', () => {
  expect(validatePassword('Abcdef1[').ok).toBe(true);
});

test('TC-PATH-06: tanda baca ASCII { menutup cabang gagal batas C13', () => {
  expect(validatePassword('Abcdef1{').ok).toBe(true);
});

test('TC-PATH-09: password valid mengunjungi rute huruf kecil sebelum huruf besar', () => {
  expect(validatePassword('aAbcdef1').ok).toBe(true);
});
