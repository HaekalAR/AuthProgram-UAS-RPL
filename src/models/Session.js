// Model Session dari class diagram.
'use strict';

const inactiveSessions = new WeakSet();

class Session {
  // ASUMSI: constructor menerima object berisi atribut Session.
  constructor(data = {}) {
    this.token = data.token;
    this.created_At = data.created_At;
    this.expired_At = data.expired_At;
  }

  isActive(now) {
    // C1: session sudah diinvalidasi.
    if (inactiveSessions.has(this)) return false;
    // C2: waktu sekarang melewati expired_At.
    else if (now.getTime() > this.expired_At.getTime()) return false;
    return true;
  }

  invalidate() {
    inactiveSessions.add(this);
  }
}

module.exports = Session;
