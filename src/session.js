// src/session.js — pengelolaan sesi login.

'use strict';

function createSession() {
  let activeUser = null;

  function login(user) {
    activeUser = user;
    return activeUser;
  }

  function logout() {
    // C1: belum ada sesi login.
    if (activeUser === null) return false;
    activeUser = null;
    return true;
  }

  function current() {
    return activeUser;
  }

  return { login, logout, current };
}

module.exports = { createSession };
