'use strict';

const inactiveSessions = new WeakSet();

class Session {
  constructor(data = {}) {
    this.token = data.token;
    this.created_At = data.created_At;
    this.expired_At = data.expired_At;
  }

  isActive(now) {
    if (inactiveSessions.has(this)) return false;
    else if (now.getTime() > this.expired_At.getTime()) return false;
    return true;
  }

  invalidate() {
    inactiveSessions.add(this);
  }
}

module.exports = Session;
