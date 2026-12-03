// Model User dari class diagram.
'use strict';

class User {
  // ASUMSI: constructor menerima object berisi atribut User.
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
