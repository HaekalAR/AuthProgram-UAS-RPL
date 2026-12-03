// cli/index.js — TUI autentikasi terminal.

'use strict';

const { createAuthService } = require('../src/authService');
const { createOtpService } = require('../src/otpService');
const { createUserStore } = require('../src/userStore');
const { createSession } = require('../src/session');
const { normalizePhone } = require('../src/validators');
const config = require('../src/config');
const messages = require('../src/messages');

const ORANGE = '\x1b[38;5;208m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';
const PASSWORD_ERROR_CODES = new Set([
  'PASSWORD_EMPTY', 'PASSWORD_TOO_SHORT', 'PASSWORD_TOO_LONG',
  'PASSWORD_NO_UPPERCASE', 'PASSWORD_NO_LOWERCASE', 'PASSWORD_INVALID_CHAR'
]);

async function main() {
  const { select, input, password } = await import('@inquirer/prompts');
  const demoMode = process.argv.includes('--demo');
  const otpConfig = { ...config };
  // C1: mode demo memakai jeda kirim ulang yang lebih singkat.
  if (demoMode) otpConfig.OTP_RESEND_DELAY_MS = config.DEMO_OTP_RESEND_DELAY_MS;
  const userStore = createUserStore();
  const session = createSession();
  const otpService = createOtpService({ config: otpConfig });
  const authService = createAuthService({ userStore, otpService, session });

  while (true) {
    console.clear();
    printHeader(session);
    const loggedIn = Boolean(session.current());
    let choices;
    // C2: menu sesi aktif.
    if (loggedIn) choices = loggedInChoices();
    // C3: menu saat belum login.
    else choices = loggedOutChoices();
    const action = await select({ message: messages.CLI_TITLE, choices });
    // C4: pengguna memilih keluar dari aplikasi.
    if (action === 'exit') return;
    // C5: pengguna memilih registrasi.
    else if (action === 'register') await registrationFlow(authService, otpService, select, input, password);
    // C6: pengguna memilih login.
    else if (action === 'login') await loginFlow(authService, input, password, null);
    // C7: pengguna memilih lupa password.
    else if (action === 'forgot') await forgotPasswordFlow(authService, otpService, select, input, password);
    // C8: pengguna membuka akun saat login.
    else if (action === 'account') await showAccount(userStore, session, input);
    // C9: pengguna keluar dari sesi login.
    else if (action === 'logout') await logoutFlow(authService, input);
  }
}

function loggedOutChoices() {
  return [
    { name: messages.CLI_MENU_REGISTER, value: 'register' },
    { name: messages.CLI_MENU_LOGIN, value: 'login' },
    { name: messages.CLI_MENU_FORGOT, value: 'forgot' },
    { name: messages.CLI_MENU_EXIT, value: 'exit' }
  ];
}

function loggedInChoices() {
  return [
    { name: messages.CLI_MENU_ACCOUNT, value: 'account' },
    { name: messages.CLI_MENU_LOGOUT, value: 'logout' },
    { name: messages.CLI_MENU_EXIT, value: 'exit' }
  ];
}

function printHeader(session) {
  console.log(`${ORANGE}\x1b[1m${messages.CLI_TITLE}${RESET}`);
  const currentUser = session.current();
  // C1: ada sesi login aktif.
  if (currentUser) console.log(`${GREEN}${messages.CLI_STATUS_IN}: ${currentUser}${RESET}\n`);
  // C2: belum ada sesi login.
  else console.log(`${messages.CLI_STATUS_OUT}\n`);
}

async function registrationFlow(auth, otpService, select, input, password) {
  while (true) {
    const phoneInput = await input({ message: messages.CLI_PHONE_PROMPT });
    const started = auth.startRegistration(phoneInput);
    // C1: nomor gagal divalidasi.
    if (!started.ok) { await printErrorAndWait(started, input); return; }
    // C2: nomor sudah terdaftar.
    if (started.status === 'ALREADY_REGISTERED') {
      const action = await select({ message: messages.REGISTERED, choices: [
        { name: messages.REGISTER_YES, value: 'login' },
        { name: messages.REGISTER_NO, value: 'new' }
      ] });
      // C3: pengguna memilih untuk login.
      if (action === 'login') { await loginFlow(auth, input, password, phoneInput); return; }
      // C4: pengguna memasukkan nomor lain untuk membuat akun baru.
      else continue;
    }
    // C5: OTP berhasil dikirim.
    if (started.status === 'OTP_SENT') {
      printSuccess(started.otpMessage);
      const otpCode = await collectOtp(auth.verifyRegistrationOtp, auth, otpService, phoneInput, select, input);
      if (otpCode === null) return;
      await promptRegistrationPassword(auth, phoneInput, otpCode, input, password);
      return;
    }
  }
}

async function promptRegistrationPassword(auth, phoneInput, otpCode, input, password) {
  while (true) {
    const newPassword = await password({ message: messages.CLI_NEW_PASSWORD_PROMPT });
    const result = auth.completeRegistration(phoneInput, otpCode, newPassword);
    // C1: akun berhasil dibuat.
    if (result.ok) { printSuccess(messages.CLI_REGISTERED_SUCCESS); return; }
    await printErrorAndWait(result, input);
    // C2: password tidak memenuhi aturan dan dapat dimasukkan ulang.
    if (PASSWORD_ERROR_CODES.has(result.code)) continue;
    return;
  }
}

async function loginFlow(auth, input, password, knownPhone) {
  let identifier = knownPhone;
  // C1: nomor belum diberikan dari alur akun terdaftar.
  if (identifier === null) identifier = await input({ message: messages.CLI_PHONE_PROMPT });
  const passwordInput = await password({ message: messages.CLI_PASSWORD_PROMPT });
  const result = auth.login(identifier, passwordInput);
  // C2: kredensial valid.
  if (result.ok) printSuccess(messages.CLI_LOGIN_SUCCESS);
  // C3: kredensial tidak valid.
  else await printErrorAndWait(result, input);
}

async function forgotPasswordFlow(auth, otpService, select, input, password) {
  const phoneInput = await input({ message: messages.CLI_PHONE_PROMPT });
  const started = auth.startForgotPassword(phoneInput);
  // C1: permintaan lupa password gagal.
  if (!started.ok) { await printErrorAndWait(started, input); return; }
  printSuccess(started.otpMessage);
  const otpCode = await collectOtp(auth.verifyForgotPasswordOtp, auth, otpService, phoneInput, select, input);
  if (otpCode === null) return;
  while (true) {
    const newPassword = await password({ message: messages.CLI_NEW_PASSWORD_PROMPT });
    const result = auth.completeForgotPassword(phoneInput, otpCode, newPassword);
    // C2: password berhasil diperbarui.
    if (result.ok) { printSuccess(messages.CLI_RESET_SUCCESS); return; }
    await printErrorAndWait(result, input);
    // C3: password tidak memenuhi aturan dan dapat dimasukkan ulang.
    if (PASSWORD_ERROR_CODES.has(result.code)) continue;
    return;
  }
}

async function collectOtp(verifyOtp, auth, otpService, phoneInput, select, input) {
  const normalizedPhone = normalizePhone(phoneInput);
  while (true) {
    const action = await select({ message: messages.CLI_OTP_ACTION, choices: [
      { name: messages.CLI_OTP_ENTER, value: 'enter' },
      { name: messages.CLI_OTP_RESEND, value: 'resend' }
    ] });
    // C1: pengguna meminta kode OTP baru.
    if (action === 'resend') {
      const sent = otpService.resendOtp(normalizedPhone);
      // C2: kirim ulang ditolak oleh layanan OTP.
      if (!sent.ok) await printErrorAndWait(sent, input);
      // C3: OTP baru berhasil dikirim.
      else printSuccess(sent.message);
      continue;
    }
    const otpCode = await input({ message: messages.CLI_OTP_PROMPT });
    const result = verifyOtp.call(auth, phoneInput, otpCode);
    // C4: OTP valid dan sudah dikonsumsi oleh layanan.
    if (result.ok) return otpCode;
    await printErrorAndWait(result, input);
  }
}

async function showAccount(userStore, session, input) {
  const account = userStore.findByPhone(session.current());
  // C1: akun sesi tersedia di penyimpanan.
  if (account) printSuccess(`${messages.CLI_ACCOUNT_LABEL}: ${account.phone}`);
  // C2: sesi tidak lagi memiliki akun tersimpan.
  else await printErrorAndWait({ code: 'ACCOUNT_NOT_FOUND' }, input);
}

async function logoutFlow(auth, input) {
  const loggedOut = auth.logout();
  // C1: sesi berhasil dihapus.
  if (loggedOut) printSuccess(messages.CLI_LOGOUT_SUCCESS);
  // C2: tidak ada sesi untuk dihapus.
  else await printErrorAndWait({ code: 'LOGOUT_FAILED' }, input);
}

async function printErrorAndWait(result, input) {
  printError(result);
  await input({ message: messages.CLI_PRESS_ENTER });
}

function printError(result) {
  const message = getErrorMessage(result);
  console.log(`${RED}${message}${RESET}`);
}

function getErrorMessage(result) {
  // C1: layanan telah memberi pesan yang didefinisikan.
  if (result) {
    // C2: hasil layanan menyediakan teks pesan.
    if (typeof result.message === 'string') return result.message;
  }
  const knownMessages = {
    OTP_NOT_REQUESTED: messages.OTP_NOT_REQUESTED,
    OTP_RESEND_TOO_SOON: messages.OTP_RESEND_TOO_SOON,
    OTP_RESEND_LIMIT: messages.OTP_RESEND_LIMIT,
    ACCOUNT_NOT_FOUND: messages.ACCOUNT_NOT_FOUND,
    LOGIN_FAILED: messages.LOGIN_FAILED,
    LOGOUT_FAILED: messages.CLI_GENERIC_ERROR,
    ALREADY_REGISTERED: messages.REGISTERED
  };
  // C3: hasil memiliki kode error.
  if (result) {
    // C4: kode error memiliki teks di messages.js.
    if (knownMessages[result.code]) return knownMessages[result.code];
  }
  // C5: tidak ada pesan khusus untuk kode tersebut.
  return messages.CLI_GENERIC_ERROR;
}

function printSuccess(message) {
  console.log(`${GREEN}${message}${RESET}`);
}

main().catch(() => {
  printError({ code: 'CLI_ERROR' });
  process.exitCode = 1;
});
