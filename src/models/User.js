'use strict';

class User {
  constructor(data = {}) {
    this.userId = data.userId;
    this.username = data.username;
    this.phoneNumber = data.phoneNumber;
    this.email = data.email;
    this.password_hash = data.password_hash;
    this.isVerified = data.isVerified;
  }
}

module.exports = User;
