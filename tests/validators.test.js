'use strict';

const { check_username, check_phone, check_password } = require('../src/validators');
const messages = require('../src/messages');

test.each([
  { id: 'TC-U01', username: 'fainaya_01', expected: true },
  { id: 'TC-U02', username: 'user', expected: true },
  { id: 'TC-U03', username: '', expected: false, code: 'USERNAME_EMPTY', message: messages.USERNAME_EMPTY },
  { id: 'TC-U04', username: 'abc', expected: false, code: 'USERNAME_TOO_SHORT', message: messages.USERNAME_TOO_SHORT },
  { id: 'TC-U05', username: 'abcdefghijklmnopqrstu', expected: false, code: 'USERNAME_TOO_LONG', message: messages.USERNAME_TOO_LONG },
  { id: 'TC-U06', username: 'fai naya', expected: false, code: 'USERNAME_INVALID_CHAR', message: messages.USERNAME_INVALID_CHAR },
  { id: 'TC-U07', username: 'fainaya#!', expected: false, code: 'USERNAME_INVALID_CHAR', message: messages.USERNAME_INVALID_CHAR },
  { id: 'TC-U10', username: 'abcdefghijklmnopqrst', expected: true },
  { id: 'TC-U11', username: 'a_1_', expected: true }
])('$id: validasi username', ({ username, expected, code, message }) => {
  const result = check_username(username);
  expect(result.ok).toBe(expected);
  if (code) expect(result).toMatchObject({ code, message });
});

test('TC-PATH-04: check_username menolak karakter awal yang tidak diizinkan', () => {
  expect(check_username('!abc')).toMatchObject({
    ok: false,
    code: 'USERNAME_INVALID_CHAR',
    message: messages.USERNAME_INVALID_CHAR
  });
});

test.each([
  ['TC-P01', '', false],
  ['TC-P02', 'Abcde12', false],
  ['TC-P03', 'Abcdef12', true],
  ['TC-P04', 'Abcdefg12', true],
  ['TC-P05', 'Abcdefghijklmnopq12', true],
  ['TC-P06', 'Abcdefghijklmnopqr12', true],
  ['TC-P07', 'Abcdefghijklmnopqrs12', false]
])('%s: batas panjang password', (_id, password, expected) => {
  expect(check_password(password).ok).toBe(expected);
});

test.each([
  { id: 'TC-H01', phone: '081234567890', expected: true, normalized: '081234567890' },
  { id: 'TC-H02', phone: '+6281234567890', expected: true, normalized: '081234567890' },
  { id: 'TC-H03', phone: '', expected: false, message: messages.PHONE_INVALID },
  { id: 'TC-H04', phone: 'abcdefg', expected: false, message: messages.PHONE_INVALID },
  { id: 'TC-H05', phone: '067676767676767', expected: false, message: messages.PHONE_INVALID },
  { id: 'TC-H06', phone: '081234567', expected: false },
  { id: 'TC-H07', phone: '0812345678', expected: true, normalized: '0812345678' },
  { id: 'TC-H08', phone: '0812345678901', expected: true, normalized: '0812345678901' },
  { id: 'TC-H09', phone: '08123456789012', expected: false }
])('$id: validasi nomor HP', ({ phone, expected, normalized, message }) => {
  const result = check_phone(phone);
  expect(result.ok).toBe(expected);
  if (expected) expect(result.normalized).toBe(normalized);
  if (message) expect(result.message).toBe(message);
});
