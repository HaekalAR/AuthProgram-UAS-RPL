# Pemetaan diagram ke kode

| elemen di diagram | nama di kode | file |
|---|---|---|
| Class `validators` (modul fungsi) | fungsi validasi | `src/validators.js` |
| Method `check_username(username)` | `check_username` | `src/validators.js` |
| Method `check_phone(phone)` | `check_phone` | `src/validators.js` |
| Method `check_password(password)` | `check_password` | `src/validators.js` |
| Method `valid_username(username)` | `valid_username` | `src/validators.js` |
| Method `valid_phone(phone)` | `valid_phone` | `src/validators.js` |
| Method `valid_password(password)` | `valid_password` | `src/validators.js` |
| Class `Database` | `Database` | `src/db/Database.js` |
| Method `cekDuplikasi(dataAkun)` | `cekDuplikasi` | `src/db/Database.js` |
| Method `simpanAkun(dataAkun)` | `simpanAkun` | `src/db/Database.js` |
| Method `simpanKodeOTP(otp)` | `simpanKodeOTP` | `src/db/Database.js` |
| Method `ambilKodeOTP(phone, purpose)` | `ambilKodeOTP` | `src/db/Database.js` |
| Method `hapusKodeOTP(phone, purpose)` | `hapusKodeOTP` | `src/db/Database.js` |
| Method `cariUserByUsername(username)` | `cariUserByUsername` | `src/db/Database.js` |
| Method `cariUserByPhone(phone)` | `cariUserByPhone` | `src/db/Database.js` |
| Method `updatePasswordHash(phone, passwordHash)` | `updatePasswordHash` | `src/db/Database.js` |
| Method `simpanSession(session)` | `simpanSession` | `src/db/Database.js` |
| Method `cariSession(token)` | `cariSession` | `src/db/Database.js` |
| Class `User` | `User` | `src/models/User.js` |
| Atribut `User.userId` | `userId` | `src/models/User.js` |
| Atribut `User.username` | `username` | `src/models/User.js` |
| Atribut `User.phoneNumber` | `phoneNumber` | `src/models/User.js` |
| Atribut `User.email` | `email` | `src/models/User.js` |
| Atribut `User.password_hash` | `password_hash` | `src/models/User.js` |
| Atribut `User.isVerified` | `isVerified` | `src/models/User.js` |
| Class `OTPCode` | `OTPCode` | `src/models/OTPCode.js` |
| Atribut `OTPCode.otpId` | `otpId` | `src/models/OTPCode.js` |
| Atribut `OTPCode.code` | `code` | `src/models/OTPCode.js` |
| Atribut `OTPCode.expired_At` | `expired_At` | `src/models/OTPCode.js` |
| Atribut `OTPCode.attempt` | `attempt` | `src/models/OTPCode.js` |
| Atribut `OTPCode.purpose` | `purpose` | `src/models/OTPCode.js` |
| Atribut `OTPCode.phone` | `phone` | `src/models/OTPCode.js` |
| Atribut `OTPCode.created_At` | `created_At` | `src/models/OTPCode.js` |
| Method `OTPCode.isExpired(now)` | `isExpired(now)` | `src/models/OTPCode.js` |
| Method `OTPCode.isMatch(input)` | `isMatch(input)` | `src/models/OTPCode.js` |
| Class `Session` | `Session` | `src/models/Session.js` |
| Atribut `Session.token` | `token` | `src/models/Session.js` |
| Atribut `Session.created_At` | `created_At` | `src/models/Session.js` |
| Atribut `Session.expired_At` | `expired_At` | `src/models/Session.js` |
| Method `Session.isActive(now)` | `isActive(now)` | `src/models/Session.js` |
| Method `Session.invalidate()` | `invalidate()` | `src/models/Session.js` |
| Class `OTPService` | `OTPService` | `src/services/OTPService.js` |
| Method `OTPService.generate()` | `generate()` | `src/services/OTPService.js` |
| Method `OTPService.sendOTP(phone, purpose)` | `sendOTP(phone, purpose)` | `src/services/OTPService.js` |
| Method `OTPService.verifyOTP(phone, code, purpose)` | `verifyOTP(phone, code, purpose)` | `src/services/OTPService.js` |
| Method `OTPService.resendOTP(phone, purpose)` | `resendOTP(phone, purpose)` | `src/services/OTPService.js` |
| Class `AuthService` | `AuthService` | `src/services/AuthService.js` |
| Method `AuthService.register(data)` | `register(data)` | `src/services/AuthService.js` |
| Method `AuthService.requestOtp(phone, purpose)` | `requestOtp(phone, purpose)` | `src/services/AuthService.js` |
| Method pelengkap `AuthService.resendOtp(phone, purpose)` | `resendOtp(phone, purpose)` | `src/services/AuthService.js` |
| Method `AuthService.verifyOtp(phone, code, purpose)` | `verifyOtp(phone, code, purpose)` | `src/services/AuthService.js` |
| Method `AuthService.createPassword(phone, password)` | `createPassword(phone, password)` | `src/services/AuthService.js` |
| Method `AuthService.login(username, password)` | `login(username, password)` | `src/services/AuthService.js` |
| Method `AuthService.loginWithOTP(phone, code)` | `loginWithOTP(phone, code)` | `src/services/AuthService.js` |
| Pembentukan sesi login | `createSession(user)` | `src/services/AuthService.js` |
| Method `AuthService.logout(token)` | `logout(token)` | `src/services/AuthService.js` |
| Method `AuthService.resetPassword(phone, newPass)` | `resetPassword(phone, newPass)` | `src/services/AuthService.js` |
| Status sesi TUI | `current()` | `src/services/AuthService.js` |
| Error `USERNAME_EMPTY` | `messages.USERNAME_EMPTY` | `src/messages.js` |
| Error `USERNAME_TOO_SHORT` | `messages.USERNAME_TOO_SHORT` | `src/messages.js` |
| Error `USERNAME_TOO_LONG` | `messages.USERNAME_TOO_LONG` | `src/messages.js` |
| Error `USERNAME_INVALID_CHAR` | `messages.USERNAME_INVALID_CHAR` | `src/messages.js` |
| Error `USERNAME_TAKEN` | `messages.USERNAME_TAKEN` | `src/messages.js` |
| Error `PHONE_INVALID` | `messages.PHONE_INVALID` | `src/messages.js` |
| Error `PHONE_TAKEN` | `messages.PHONE_TAKEN` | `src/messages.js` |
| Error `PASSWORD_INVALID` | `messages.PASSWORD_INVALID` | `src/messages.js` |
| Error `LOGIN_FAILED` | `messages.LOGIN_FAILED` | `src/messages.js` |
| Error `OTP_EMPTY` | `messages.OTP_EMPTY` | `src/messages.js` |
| Error `OTP_BAD_FORMAT` | `messages.OTP_BAD_FORMAT` | `src/messages.js` |
| Error `OTP_WRONG` | `messages.OTP_WRONG` | `src/messages.js` |
| Error `OTP_EXPIRED` | `messages.OTP_EXPIRED` | `src/messages.js` |
| Error `OTP_BLOCKED` | `messages.OTP_BLOCKED` | `src/messages.js` |
| Error `OTP_NOT_REQUESTED` | `messages.OTP_NOT_REQUESTED` | `src/messages.js` |
| Error `OTP_RESEND_TOO_SOON` | `messages.OTP_RESEND_TOO_SOON` | `src/messages.js` |
| Error `ACCOUNT_NOT_FOUND` | `messages.ACCOUNT_NOT_FOUND` | `src/messages.js` |
| Error `PHONE_NOT_REGISTERED` | `messages.PHONE_NOT_REGISTERED` | `src/messages.js` |
| Lifeline Halaman Autentikasi | TUI interaktif | `cli/index.js` |
| Label dan prompt TUI | `CLI_*` | `src/messages.js` |
