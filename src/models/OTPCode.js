'use strict';

class OTPCode {
  constructor(data = {}) {
    this.otpId = data.otpId;
    this.code = data.code;
    this.expired_At = data.expired_At;
    this.attempt = data.attempt;
    this.purpose = data.purpose;
    this.phone = data.phone;
    this.created_At = data.created_At;
  }

  isExpired(now) {
    if (now.getTime() > this.expired_At.getTime()) return true;
    return false;
  }

  isMatch(input) {
    if (String(input) === String(this.code)) return true;
    return false;
  }
}

module.exports = OTPCode;
