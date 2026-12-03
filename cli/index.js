// TUI Halaman Autentikasi.
'use strict';

const Database = require('../src/db/Database');
const OTPService = require('../src/services/OTPService');
const AuthService = require('../src/services/AuthService');
const defaultConfig = require('../src/config');
const messages = require('../src/messages');

const ORANGE = '\x1b[38;5;208m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

async function main() {
  const { select, input, password } = await import('@inquirer/prompts');
  const config = makeConfig(process.argv);
  const database = new Database();
  const otpService = new OTPService({ database, config });
  const auth = new AuthService({ database, otpService, config });

  while (true) {
    console.clear();
    printHeader(auth);
    const current = auth.current();
    const choices = current ? loggedInChoices() : loggedOutChoices();
    const action = await select({ message: messages.CLI_TITLE, choices });
    // C1: pengguna memilih keluar aplikasi.
    if (action === 'exit') return;
    // C2: pengguna memilih registrasi akun.
    else if (action === 'register') await registrationFlow(auth, { input, password, select });
    // C3: pengguna memilih login password.
    else if (action === 'login') await loginFlow(auth, { input, password, select });
    // C4: pengguna memilih login via OTP.
    else if (action === 'otp-login') await otpLoginFlow(auth, { input, select });
    // C5: pengguna memilih reset password.
    else if (action === 'reset') await resetPasswordFlow(auth, { input, password, select });
    // C6: pengguna melihat sesi aktif.
    else if (action === 'session') await showSession(auth, input);
    // C7: pengguna logout dari sesi aktif.
    else if (action === 'logout') await logoutFlow(auth, input);
  }
}

function makeConfig(args) {
  const config = { ...defaultConfig };
  // C1: mode demo dipilih.
  if (args.includes('--demo')) config.OTP_RESEND_DELAY_MS = defaultConfig.DEMO_OTP_RESEND_DELAY_MS;
  // C2: demo OTP login dipilih.
  if (args.includes('--otp-login')) config.LOGIN_REQUIRES_OTP = true;
  return config;
}

function loggedOutChoices() {
  return [
    { name: messages.CLI_MENU_REGISTER, value: 'register' },
    { name: messages.CLI_MENU_LOGIN, value: 'login' },
    { name: messages.CLI_MENU_OTP_LOGIN, value: 'otp-login' },
    { name: messages.CLI_MENU_RESET_PASSWORD, value: 'reset' },
    { name: messages.CLI_MENU_EXIT, value: 'exit' }
  ];
}

function loggedInChoices() {
  return [
    { name: messages.CLI_MENU_SESSION, value: 'session' },
    { name: messages.CLI_MENU_LOGOUT, value: 'logout' },
    { name: messages.CLI_MENU_EXIT, value: 'exit' }
  ];
}

function printHeader(auth) {
  console.log(`${ORANGE}\x1b[1m${messages.CLI_TITLE}${RESET}`);
  const current = auth.current();
  // C1: sesi aktif tersedia.
  if (current) console.log(`${GREEN}${messages.CLI_STATUS_IN}: ${current.user.username}${RESET}\n`);
  // C2: belum ada sesi aktif.
  else console.log(`${messages.CLI_STATUS_OUT}\n`);
}

async function registrationFlow(auth, prompts) {
  const username = await prompts.input({ message: messages.CLI_PROMPT_USERNAME });
  const phone = await prompts.input({ message: messages.CLI_PROMPT_PHONE });
  const email = await prompts.input({ message: messages.CLI_PROMPT_EMAIL });
  const registered = auth.register({ username, phone, email });
  // C1: data registrasi ditolak.
  if (!registered.ok) { await showErrorAndWait(registered, prompts.input); return; }
  const sent = auth.requestOtp(phone, 'REGISTER');
  // C2: permintaan OTP gagal.
  if (!sent.ok) { await showErrorAndWait(sent, prompts.input); return; }
  printSuccess(sent.otpMessage);
  const verified = await collectOtp(auth, phone, 'REGISTER', (code) => auth.verifyOtp(phone, code, 'REGISTER'), prompts);
  // C3: OTP registrasi tidak selesai diverifikasi.
  if (!verified.ok) return;
  await setRegistrationPassword(auth, phone, prompts);
}

async function setRegistrationPassword(auth, phone, prompts) {
  while (true) {
    const password = await prompts.password({ message: messages.CLI_PROMPT_PASSWORD, mask: '*' });
    const result = await auth.createPassword(phone, password);
    // C1: password berhasil disimpan dan akun dibuat.
    if (result.ok) {
      printSuccess(messages.CLI_REGISTER_SUCCESS);
      await waitForEnter(prompts.input);
      return;
    }
    await showErrorAndWait(result, prompts.input);
    // C2: error password dapat diperbaiki dengan input ulang.
    if (result.code === 'PASSWORD_INVALID') continue;
    return;
  }
}

async function loginFlow(auth, prompts) {
  const username = await prompts.input({ message: messages.CLI_PROMPT_USERNAME });
  const password = await prompts.password({ message: messages.CLI_PROMPT_PASSWORD, mask: '*' });
  const result = await auth.login(username, password);
  // C1: kredensial ditolak.
  if (!result.ok) { await showErrorAndWait(result, prompts.input); return; }
  // C2: login memerlukan OTP sesuai konfigurasi.
  if (result.status === 'OTP_REQUIRED') {
    printSuccess(result.otpMessage);
    const loggedIn = await collectOtp(auth, result.phone, 'LOGIN', (code) => auth.loginWithOTP(result.phone, code), prompts);
    // C3: login OTP tidak berhasil.
    if (!loggedIn.ok) return;
    await showHome(prompts.input);
    return;
  }
  await showHome(prompts.input);
}

async function otpLoginFlow(auth, prompts) {
  const phone = await prompts.input({ message: messages.CLI_PROMPT_PHONE });
  const sent = auth.requestOtp(phone, 'LOGIN');
  // C1: permintaan OTP login gagal.
  if (!sent.ok) { await showErrorAndWait(sent, prompts.input); return; }
  printSuccess(sent.otpMessage);
  const result = await collectOtp(auth, sent.phone, 'LOGIN', (code) => auth.loginWithOTP(sent.phone, code), prompts);
  // C2: login via OTP tidak berhasil.
  if (!result.ok) return;
  await showHome(prompts.input);
}

async function resetPasswordFlow(auth, prompts) {
  const phone = await prompts.input({ message: messages.CLI_PROMPT_PHONE });
  const sent = auth.requestOtp(phone, 'RESET_PASSWORD');
  // C1: nomor atau permintaan OTP tidak valid.
  if (!sent.ok) { await showErrorAndWait(sent, prompts.input); return; }
  printSuccess(sent.otpMessage);
  const verified = await collectOtp(auth, sent.phone, 'RESET_PASSWORD', (code) => auth.verifyOtp(sent.phone, code, 'RESET_PASSWORD'), prompts);
  // C2: OTP reset tidak selesai diverifikasi.
  if (!verified.ok) return;
  await setNewPassword(auth, sent.phone, prompts);
}

async function setNewPassword(auth, phone, prompts) {
  while (true) {
    const newPass = await prompts.password({ message: messages.CLI_PROMPT_NEW_PASSWORD, mask: '*' });
    const result = await auth.resetPassword(phone, newPass);
    // C1: password baru berhasil disimpan.
    if (result.ok) {
      printSuccess(messages.CLI_RESET_SUCCESS);
      await waitForEnter(prompts.input);
      return;
    }
    await showErrorAndWait(result, prompts.input);
    // C2: error password dapat diperbaiki dengan input ulang.
    if (result.code === 'PASSWORD_INVALID') continue;
    return;
  }
}

async function collectOtp(auth, phone, purpose, verify, prompts) {
  while (true) {
    const action = await prompts.select({ message: messages.CLI_OTP_ACTION, choices: [
      { name: messages.CLI_OTP_ENTER, value: 'enter' },
      { name: messages.CLI_OTP_RESEND, value: 'resend' }
    ] });
    // C1: pengguna meminta pengiriman ulang.
    if (action === 'resend') {
      const sent = auth.resendOtp(phone, purpose);
      // C2: kirim ulang ditolak.
      if (!sent.ok) await showErrorAndWait(sent, prompts.input);
      // C3: kode baru berhasil dikirim.
      else printSuccess(sent.otpMessage);
      continue;
    }
    const code = await prompts.input({ message: messages.CLI_PROMPT_OTP });
    const result = await verify(code);
    // C4: kode OTP diterima.
    if (result.ok) return result;
    await showErrorAndWait(result, prompts.input);
  }
}

async function showSession(auth, input) {
  const current = auth.current();
  // C1: sesi aktif tersedia.
  if (current) {
    printSuccess(`${current.user.username} | ${current.session.token} | ${current.session.created_At.toISOString()} | ${current.session.expired_At.toISOString()}`);
    await waitForEnter(input);
    return;
  }
  // C2: sesi tidak tersedia.
  await showErrorAndWait({ message: messages.CLI_LOGOUT_FAILED }, input);
}

async function logoutFlow(auth, input) {
  const current = auth.current();
  // C1: sesi aktif tersedia untuk logout.
  if (current) {
    const loggedOut = auth.logout(current.session.token);
    // C2: sesi berhasil diinvalidasi.
    if (loggedOut) {
      printSuccess(messages.CLI_LOGOUT_SUCCESS);
      await waitForEnter(input);
      return;
    }
  }
  // C3: sesi tidak ada atau sudah tidak aktif.
  await showErrorAndWait({ message: messages.CLI_LOGOUT_FAILED }, input);
}

async function showHome(input) {
  printSuccess(messages.CLI_HOME);
  await waitForEnter(input);
}

async function showErrorAndWait(result, input) {
  const message = getMessage(result);
  console.log(`${RED}${message}${RESET}`);
  await waitForEnter(input);
}

async function waitForEnter(input) {
  await input({ message: messages.CLI_PRESS_ENTER });
}

function getMessage(result) {
  // C1: hasil tersedia.
  if (result) {
    // C2: hasil menyediakan pesan teks.
    if (typeof result.message === 'string') return result.message;
  }
  return messages.CLI_GENERIC_ERROR;
}

function printSuccess(message) {
  console.log(`${GREEN}${message}${RESET}`);
}

function start() {
  main().catch(() => {
    console.log(`${RED}${messages.CLI_GENERIC_ERROR}${RESET}`);
    process.exitCode = 1;
  });
}

start();
