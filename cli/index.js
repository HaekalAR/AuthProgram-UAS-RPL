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
    if (action === 'exit') return;
    else if (action === 'register') await registrationFlow(auth, { input, password, select });
    else if (action === 'login') await loginFlow(auth, { input, password, select });
    else if (action === 'otp-login') await otpLoginFlow(auth, { input, select });
    else if (action === 'reset') await resetPasswordFlow(auth, { input, password, select });
    else if (action === 'session') await showSession(auth, input);
    else if (action === 'logout') await logoutFlow(auth, input);
  }
}

function makeConfig(args) {
  const config = { ...defaultConfig };
  if (args.includes('--demo')) config.OTP_RESEND_DELAY_MS = defaultConfig.DEMO_OTP_RESEND_DELAY_MS;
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
  if (current) console.log(`${GREEN}${messages.CLI_STATUS_IN}: ${current.user.username}${RESET}\n`);
  else console.log(`${messages.CLI_STATUS_OUT}\n`);
}

async function registrationFlow(auth, prompts) {
  const username = await prompts.input({ message: messages.CLI_PROMPT_USERNAME });
  const phone = await prompts.input({ message: messages.CLI_PROMPT_PHONE });
  const email = await prompts.input({ message: messages.CLI_PROMPT_EMAIL });
  const registered = auth.register({ username, phone, email });
  if (!registered.ok) { await showErrorAndWait(registered, prompts.input); return; }
  const sent = auth.requestOtp(phone, 'REGISTER');
  if (!sent.ok) { await showErrorAndWait(sent, prompts.input); return; }
  printSuccess(sent.otpMessage);
  const verified = await collectOtp(auth, phone, 'REGISTER', (code) => auth.verifyOtp(phone, code, 'REGISTER'), prompts);
  if (!verified.ok) return;
  await setRegistrationPassword(auth, phone, prompts);
}

async function setRegistrationPassword(auth, phone, prompts) {
  while (true) {
    const password = await prompts.password({ message: messages.CLI_PROMPT_PASSWORD, mask: '*' });
    const result = await auth.createPassword(phone, password);
    if (result.ok) {
      printSuccess(messages.CLI_REGISTER_SUCCESS);
      await waitForEnter(prompts.input);
      return;
    }
    await showErrorAndWait(result, prompts.input);
    if (result.code === 'PASSWORD_INVALID') continue;
    return;
  }
}

async function loginFlow(auth, prompts) {
  const username = await prompts.input({ message: messages.CLI_PROMPT_USERNAME });
  const password = await prompts.password({ message: messages.CLI_PROMPT_PASSWORD, mask: '*' });
  const result = await auth.login(username, password);
  if (!result.ok) { await showErrorAndWait(result, prompts.input); return; }
  if (result.status === 'OTP_REQUIRED') {
    printSuccess(result.otpMessage);
    const loggedIn = await collectOtp(auth, result.phone, 'LOGIN', (code) => auth.loginWithOTP(result.phone, code), prompts);
    if (!loggedIn.ok) return;
    await showHome(prompts.input);
    return;
  }
  await showHome(prompts.input);
}

async function otpLoginFlow(auth, prompts) {
  const phone = await prompts.input({ message: messages.CLI_PROMPT_PHONE });
  const sent = auth.requestOtp(phone, 'LOGIN');
  if (!sent.ok) { await showErrorAndWait(sent, prompts.input); return; }
  printSuccess(sent.otpMessage);
  const result = await collectOtp(auth, sent.phone, 'LOGIN', (code) => auth.loginWithOTP(sent.phone, code), prompts);
  if (!result.ok) return;
  await showHome(prompts.input);
}

async function resetPasswordFlow(auth, prompts) {
  const phone = await prompts.input({ message: messages.CLI_PROMPT_PHONE });
  const sent = auth.requestOtp(phone, 'RESET_PASSWORD');
  if (!sent.ok) { await showErrorAndWait(sent, prompts.input); return; }
  printSuccess(sent.otpMessage);
  const verified = await collectOtp(auth, sent.phone, 'RESET_PASSWORD', (code) => auth.verifyOtp(sent.phone, code, 'RESET_PASSWORD'), prompts);
  if (!verified.ok) return;
  await setNewPassword(auth, sent.phone, prompts);
}

async function setNewPassword(auth, phone, prompts) {
  while (true) {
    const newPass = await prompts.password({ message: messages.CLI_PROMPT_NEW_PASSWORD, mask: '*' });
    const result = await auth.resetPassword(phone, newPass);
    if (result.ok) {
      printSuccess(messages.CLI_RESET_SUCCESS);
      await waitForEnter(prompts.input);
      return;
    }
    await showErrorAndWait(result, prompts.input);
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
    if (action === 'resend') {
      const sent = auth.resendOtp(phone, purpose);
      if (!sent.ok) await showErrorAndWait(sent, prompts.input);
      else printSuccess(sent.otpMessage);
      continue;
    }
    const code = await prompts.input({ message: messages.CLI_PROMPT_OTP });
    const result = await verify(code);
    if (result.ok) return result;
    await showErrorAndWait(result, prompts.input);
  }
}

async function showSession(auth, input) {
  const current = auth.current();
  if (current) {
    printSuccess(`${current.user.username} | ${current.session.token} | ${current.session.created_At.toISOString()} | ${current.session.expired_At.toISOString()}`);
    await waitForEnter(input);
    return;
  }
  await showErrorAndWait({ message: messages.CLI_LOGOUT_FAILED }, input);
}

async function logoutFlow(auth, input) {
  const current = auth.current();
  if (current) {
    const loggedOut = auth.logout(current.session.token);
    if (loggedOut) {
      printSuccess(messages.CLI_LOGOUT_SUCCESS);
      await waitForEnter(input);
      return;
    }
  }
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
  if (result) {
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
