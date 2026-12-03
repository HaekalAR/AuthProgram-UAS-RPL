// Penyimpanan akun, OTP, dan sesi berbasis Map.
'use strict';

class Database {
  constructor() {
    this.usersByUsername = new Map();
    this.usersByPhone = new Map();
    this.otpByPhone = new Map();
    this.sessionsByToken = new Map();
  }

  cekDuplikasi(dataAkun) {
    // ASUMSI: hasil berupa string jenis duplikat atau null bila tidak ada.
    // C1: data akun tidak tersedia sebagai objek.
    if (dataAkun === null) return null;
    // C2: data akun tidak diberikan.
    else if (dataAkun === undefined) return null;
    // C3: tipe data akun bukan objek.
    else if (typeof dataAkun !== 'object') return null;
    // C4: username sudah digunakan.
    if (this.usersByUsername.has(dataAkun.username)) return 'username';
    // C5: nomor HP sudah digunakan.
    else if (this.usersByPhone.has(dataAkun.phoneNumber)) return 'phone';
    return null;
  }

  simpanAkun(dataAkun) {
    // C1: data akun tidak tersedia sebagai objek.
    if (dataAkun === null) return false;
    // C2: data akun tidak diberikan.
    else if (dataAkun === undefined) return false;
    // C3: tipe data akun bukan objek.
    else if (typeof dataAkun !== 'object') return false;
    // C4: username bukan string.
    if (typeof dataAkun.username !== 'string') return false;
    // C5: nomor HP bukan string.
    else if (typeof dataAkun.phoneNumber !== 'string') return false;
    // C6: username atau nomor HP sudah digunakan.
    if (this.cekDuplikasi(dataAkun) !== null) return false;
    this.usersByUsername.set(dataAkun.username, dataAkun);
    this.usersByPhone.set(dataAkun.phoneNumber, dataAkun);
    return true;
  }

  simpanKodeOTP(otp) {
    // C1: data OTP tidak tersedia sebagai objek.
    if (otp === null) return false;
    // C2: data OTP tidak diberikan.
    else if (otp === undefined) return false;
    // C3: tipe data OTP bukan objek.
    else if (typeof otp !== 'object') return false;
    // C4: nomor telepon OTP bukan string.
    if (typeof otp.phone !== 'string') return false;
    // C5: purpose OTP bukan string.
    else if (typeof otp.purpose !== 'string') return false;
    let records = this.otpByPhone.get(otp.phone);
    // C6: nomor belum mempunyai Map purpose.
    if (!records) {
      records = new Map();
      this.otpByPhone.set(otp.phone, records);
    }
    records.set(otp.purpose, otp);
    return true;
  }

  ambilKodeOTP(phone, purpose) {
    const records = this.otpByPhone.get(phone);
    // C1: nomor belum mempunyai Map OTP.
    if (!records) return null;
    const otp = records.get(purpose);
    // C2: nomor dan purpose tidak memiliki OTP.
    if (!otp) return null;
    return otp;
  }

  hapusKodeOTP(phone, purpose) {
    const records = this.otpByPhone.get(phone);
    // C1: nomor belum mempunyai Map OTP.
    if (!records) return false;
    const deleted = records.delete(purpose);
    // C2: Map purpose sudah kosong setelah penghapusan.
    if (records.size === 0) this.otpByPhone.delete(phone);
    return deleted;
  }

  cariUserByUsername(username) {
    const user = this.usersByUsername.get(username);
    // C1: username tidak terdaftar.
    if (!user) return null;
    return user;
  }

  cariUserByPhone(phone) {
    const user = this.usersByPhone.get(phone);
    // C1: nomor HP tidak terdaftar.
    if (!user) return null;
    return user;
  }

  updatePasswordHash(phone, passwordHash) {
    const user = this.cariUserByPhone(phone);
    // C1: akun dengan nomor tersebut tidak ditemukan.
    if (!user) return false;
    // C2: hash password bukan string.
    else if (typeof passwordHash !== 'string') return false;
    user.password_hash = passwordHash;
    return true;
  }

  simpanSession(session) {
    // C1: sesi tidak tersedia sebagai objek.
    if (session === null) return false;
    // C2: sesi tidak diberikan.
    else if (session === undefined) return false;
    // C3: tipe sesi bukan objek.
    else if (typeof session !== 'object') return false;
    // C4: token bukan string.
    if (typeof session.token !== 'string') return false;
    this.sessionsByToken.set(session.token, session);
    return true;
  }

  cariSession(token) {
    const session = this.sessionsByToken.get(token);
    // C1: token tidak memiliki sesi.
    if (!session) return null;
    return session;
  }
}

module.exports = Database;
