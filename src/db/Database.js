'use strict';

class Database {
  constructor() {
    this.usersByUsername = new Map();
    this.usersByPhone = new Map();
    this.otpByPhone = new Map();
    this.sessionsByToken = new Map();
  }

  cekDuplikasi(dataAkun) {
    if (dataAkun === null) return null;
    else if (dataAkun === undefined) return null;
    else if (typeof dataAkun !== 'object') return null;
    if (this.usersByUsername.has(dataAkun.username)) return 'username';
    else if (this.usersByPhone.has(dataAkun.phoneNumber)) return 'phone';
    return null;
  }

  simpanAkun(dataAkun) {
    if (dataAkun === null) return false;
    else if (dataAkun === undefined) return false;
    else if (typeof dataAkun !== 'object') return false;
    if (typeof dataAkun.username !== 'string') return false;
    else if (typeof dataAkun.phoneNumber !== 'string') return false;
    if (this.cekDuplikasi(dataAkun) !== null) return false;
    this.usersByUsername.set(dataAkun.username, dataAkun);
    this.usersByPhone.set(dataAkun.phoneNumber, dataAkun);
    return true;
  }

  simpanKodeOTP(otp) {
    if (otp === null) return false;
    else if (otp === undefined) return false;
    else if (typeof otp !== 'object') return false;
    if (typeof otp.phone !== 'string') return false;
    else if (typeof otp.purpose !== 'string') return false;
    let records = this.otpByPhone.get(otp.phone);
    if (!records) {
      records = new Map();
      this.otpByPhone.set(otp.phone, records);
    }
    records.set(otp.purpose, otp);
    return true;
  }

  ambilKodeOTP(phone, purpose) {
    const records = this.otpByPhone.get(phone);
    if (!records) return null;
    const otp = records.get(purpose);
    if (!otp) return null;
    return otp;
  }

  hapusKodeOTP(phone, purpose) {
    const records = this.otpByPhone.get(phone);
    if (!records) return false;
    const deleted = records.delete(purpose);
    if (records.size === 0) this.otpByPhone.delete(phone);
    return deleted;
  }

  cariUserByUsername(username) {
    const user = this.usersByUsername.get(username);
    if (!user) return null;
    return user;
  }

  cariUserByPhone(phone) {
    const user = this.usersByPhone.get(phone);
    if (!user) return null;
    return user;
  }

  updatePasswordHash(phone, passwordHash) {
    const user = this.cariUserByPhone(phone);
    if (!user) return false;
    else if (typeof passwordHash !== 'string') return false;
    user.password_hash = passwordHash;
    return true;
  }

  simpanSession(session) {
    if (session === null) return false;
    else if (session === undefined) return false;
    else if (typeof session !== 'object') return false;
    if (typeof session.token !== 'string') return false;
    this.sessionsByToken.set(session.token, session);
    return true;
  }

  cariSession(token) {
    const session = this.sessionsByToken.get(token);
    if (!session) return null;
    return session;
  }
}

module.exports = Database;
