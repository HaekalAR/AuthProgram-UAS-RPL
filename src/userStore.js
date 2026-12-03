// src/userStore.js — penyimpanan user in-memory.

'use strict';

function createUserStore() {
  const users = new Map();

  function findByPhone(phone) {
    // C1: pencarian hanya memakai nomor HP berbentuk teks.
    if (typeof phone !== 'string') return null;
    const user = users.get(phone);
    // C2: nomor tidak memiliki akun tersimpan.
    if (!user) return null;
    return user;
  }

  function create(phone, passwordHash) {
    let newPhone = phone;
    let newPasswordHash = passwordHash;
    // C1: data user bukan null dan diberikan sebagai objek.
    if (phone !== null) {
      // C2: data user diberikan sebagai objek.
      if (typeof phone === 'object') {
        newPhone = phone.phone;
        newPasswordHash = phone.passwordHash;
      }
    }
    // C3: nomor HP bukan teks.
    if (typeof newPhone !== 'string') return false;
    // C4: hash password bukan teks.
    if (typeof newPasswordHash !== 'string') return false;
    // C5: nomor HP sudah digunakan.
    if (users.has(newPhone)) return false;
    users.set(newPhone, { phone: newPhone, passwordHash: newPasswordHash });
    return true;
  }

  function updatePassword(phone, passwordHash) {
    const user = findByPhone(phone);
    // C1: user tidak ditemukan.
    if (!user) return false;
    // C2: hash password bukan teks.
    if (typeof passwordHash !== 'string') return false;
    user.passwordHash = passwordHash;
    return true;
  }

  return { findByPhone, create, updatePassword };
}

module.exports = { createUserStore };
