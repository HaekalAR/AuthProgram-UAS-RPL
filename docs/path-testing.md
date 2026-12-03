# Analisis path testing

CFG berikut dibuat dari alur kontrol di fungsi aktual. Panggilan ke helper diperlakukan sebagai satu kondisi di fungsi pemanggil; kondisi internal helper tidak di-inline ke CFG fungsi tersebut. T/F berarti hasil kondisi true/false.

## `check_username` (`src/validators.js`)

### Tabel simpul

| Simpul | Kondisi atau aksi |
|---:|---|
| 1 | Mulai `check_username` |
| 2 | C1: `isEmptyUsername(username)` benar? |
| 3 | C2: `isUsernameTooShort(username)` benar? |
| 4 | C3: `isUsernameTooLong(username)` benar? |
| 5 | C4: `hasAllowedFirstCharacter(username)` benar? |
| 6 | C5: `areUsernameCharactersAllowed(username)` benar? |
| 7 | Hasil sudah disiapkan: error C1–C3 atau sukses C5 |
| 8 | Siapkan hasil `USERNAME_INVALID_CHAR` dari C4/C5 |
| 9 | Kembalikan `result` |

### Daftar sisi

| Dari | Ke | Kondisi |
|---:|---:|---|
| 1 | 2 | mulai |
| 2 | 7 | T |
| 2 | 3 | F |
| 3 | 7 | T |
| 3 | 4 | F |
| 4 | 7 | T |
| 4 | 5 | F |
| 5 | 6 | T |
| 5 | 8 | F |
| 6 | 7 | T |
| 6 | 8 | F |
| 7 | 9 | hasil siap |
| 8 | 9 | hasil karakter invalid siap |

```mermaid
flowchart TD
  n1([Mulai]) --> n2{C1: username kosong?}
  n2 -- T --> n7[Hasil C1 disiapkan]
  n2 -- F --> n3{C2: terlalu pendek?}
  n3 -- T --> n7
  n3 -- F --> n4{C3: terlalu panjang?}
  n4 -- T --> n7
  n4 -- F --> n5{C4: karakter pertama diizinkan?}
  n5 -- T --> n6{C5: semua karakter diizinkan?}
  n5 -- F --> n8[Hasil USERNAME_INVALID_CHAR]
  n6 -- T --> n7[Hasil sukses disiapkan]
  n6 -- F --> n8
  n7 --> n9([Kembalikan result])
  n8 --> n9
```

### Cyclomatic complexity

`N = 9`, `E = 13`; `V(G) = E - N + 2 = 13 - 9 + 2 = 6`.
Lima keputusan C1–C5 menghasilkan `jumlah kondisi + 1 = 5 + 1 = 6`; hasilnya sama.

### Independent paths

| Path | Urutan simpul | Test case yang mewakili |
|---|---|---|
| U-P1 | 1–2(T)–7–9 | TC-U03 |
| U-P2 | 1–2(F)–3(T)–7–9 | TC-U04 |
| U-P3 | 1–2(F)–3(F)–4(T)–7–9 | TC-U05 |
| U-P4 | 1–2(F)–3(F)–4(F)–5(T)–6(T)–7–9 | TC-U01, TC-U02, TC-U10, TC-U11 |
| U-P5 | 1–2(F)–3(F)–4(F)–5(T)–6(F)–8–9 | TC-U06, TC-U07 |
| U-P6 | 1–2(F)–3(F)–4(F)–5(F)–8–9 | TC-PATH-04 |

TC-PATH-04 sudah ada untuk username dengan karakter pertama tidak diizinkan (`!abc`). Tidak perlu test path tambahan.

## `verifyOTP` (`src/services/OTPService.js`)

### Tabel simpul

| Simpul | Kondisi atau aksi |
|---:|---|
| 1 | Mulai `verifyOTP` |
| 2 | C1: `code === null`? |
| 3 | C2: `code === undefined`? |
| 4 | C3: `code === ''`? |
| 5 | C4: format kode tidak valid? |
| 6 | C5: record OTP ditemukan? |
| 7 | C6: attempt mencapai batas? |
| 8 | C7: OTP kedaluwarsa? |
| 9 | C8: kode tidak cocok? |
| 10 | Hasil `OTP_EMPTY` |
| 11 | Hasil `OTP_BAD_FORMAT` |
| 12 | Hasil `OTP_NOT_REQUESTED` |
| 13 | Hasil `OTP_BLOCKED` |
| 14 | Hasil `OTP_EXPIRED` |
| 15 | Catat percobaan salah (`OTP_WRONG` atau `OTP_BLOCKED`) |
| 16 | Hapus OTP dan kembalikan sukses |
| 17 | Selesai |

### Daftar sisi

| Dari | Ke | Kondisi |
|---:|---:|---|
| 1 | 2 | mulai |
| 2 | 10 | T |
| 2 | 3 | F |
| 3 | 10 | T |
| 3 | 4 | F |
| 4 | 10 | T |
| 4 | 5 | F |
| 5 | 11 | T |
| 5 | 6 | F |
| 6 | 7 | T |
| 6 | 12 | F |
| 7 | 13 | T |
| 7 | 8 | F |
| 8 | 14 | T |
| 8 | 9 | F |
| 9 | 15 | T |
| 9 | 16 | F |
| 10–16 | 17 | hasil selesai |

```mermaid
flowchart TD
  n1([Mulai]) --> n2{C1: code null?}
  n2 -- T --> n10[OTP_EMPTY]
  n2 -- F --> n3{C2: code undefined?}
  n3 -- T --> n10
  n3 -- F --> n4{C3: code kosong?}
  n4 -- T --> n10
  n4 -- F --> n5{C4: format tidak valid?}
  n5 -- T --> n11[OTP_BAD_FORMAT]
  n5 -- F --> n6{C5: OTP ditemukan?}
  n6 -- F --> n12[OTP_NOT_REQUESTED]
  n6 -- T --> n7{C6: attempt diblokir?}
  n7 -- T --> n13[OTP_BLOCKED]
  n7 -- F --> n8{C7: kedaluwarsa?}
  n8 -- T --> n14[OTP_EXPIRED]
  n8 -- F --> n9{C8: kode tidak cocok?}
  n9 -- T --> n15[Catat percobaan salah]
  n9 -- F --> n16[Hapus OTP; sukses]
  n10 --> n17([Selesai])
  n11 --> n17
  n12 --> n17
  n13 --> n17
  n14 --> n17
  n15 --> n17
  n16 --> n17
```

### Cyclomatic complexity

`N = 17`, `E = 24`; `V(G) = E - N + 2 = 24 - 17 + 2 = 9`.
Delapan keputusan C1–C8 menghasilkan `jumlah kondisi + 1 = 8 + 1 = 9`; hasilnya sama.

### Independent paths

| Path | Urutan simpul | Test case yang mewakili |
|---|---|---|
| O-P1 | 1–2(T)–10–17 | TC-PATH-01 |
| O-P2 | 1–2(F)–3(T)–10–17 | TC-PATH-02 |
| O-P3 | 1–2(F)–3(F)–4(T)–10–17 | TC-O04 |
| O-P4 | 1–2(F)–3(F)–4(F)–5(T)–11–17 | TC-O05, TC-O06 |
| O-P5 | 1–2(F)–3(F)–4(F)–5(F)–6(F)–12–17 | TC-O13 |
| O-P6 | 1–2(F)–3(F)–4(F)–5(F)–6(T)–7(T)–13–17 | TC-O07 |
| O-P7 | 1–2(F)–3(F)–4(F)–5(F)–6(T)–7(F)–8(T)–14–17 | TC-O03, TC-O10 |
| O-P8 | 1–2(F)–3(F)–4(F)–5(F)–6(T)–7(F)–8(F)–9(T)–15–17 | TC-O02 |
| O-P9 | 1–2(F)–3(F)–4(F)–5(F)–6(T)–7(F)–8(F)–9(F)–16–17 | TC-O01, TC-O09, TC-O11 |

TC-PATH-01 dan TC-PATH-02 menutup cabang `null` dan `undefined`; semua path verifyOTP kini punya test perwakilan.

## `login` (`src/services/AuthService.js`)

### Tabel simpul

| Simpul | Kondisi atau aksi |
|---:|---|
| 1 | Mulai `login` |
| 2 | C1: format username valid? |
| 3 | C2: format password valid? |
| 4 | C3: user ditemukan? |
| 5 | C4: hash password cocok? |
| 6 | C5: konfigurasi mewajibkan OTP? |
| 7 | Hasil validasi format ditolak |
| 8 | Hasil `LOGIN_FAILED` |
| 9 | Hasil `OTP_REQUIRED` |
| 10 | Buat sesi dan kembalikan sukses |
| 11 | Selesai |

### Daftar sisi

| Dari | Ke | Kondisi |
|---:|---:|---|
| 1 | 2 | mulai |
| 2 | 3 | T |
| 2 | 7 | F |
| 3 | 4 | T |
| 3 | 7 | F |
| 4 | 5 | T |
| 4 | 8 | F |
| 5 | 6 | T |
| 5 | 8 | F |
| 6 | 9 | T |
| 6 | 10 | F |
| 7–10 | 11 | hasil selesai |

```mermaid
flowchart TD
  n1([Mulai]) --> n2{C1: username valid?}
  n2 -- T --> n3{C2: password valid?}
  n2 -- F --> n7[Format ditolak]
  n3 -- T --> n4{C3: user ditemukan?}
  n3 -- F --> n7
  n4 -- T --> n5{C4: hash cocok?}
  n4 -- F --> n8[LOGIN_FAILED]
  n5 -- T --> n6{C5: wajib OTP?}
  n5 -- F --> n8
  n6 -- T --> n9[OTP_REQUIRED]
  n6 -- F --> n10[Buat sesi]
  n7 --> n11([Selesai])
  n8 --> n11
  n9 --> n11
  n10 --> n11
```

### Cyclomatic complexity

`N = 11`, `E = 15`; `V(G) = E - N + 2 = 15 - 11 + 2 = 6`.
Lima keputusan C1–C5 menghasilkan `jumlah kondisi + 1 = 5 + 1 = 6`; hasilnya sama.

### Independent paths

| Path | Urutan simpul | Test case yang mewakili |
|---|---|---|
| L-P1 | 1–2(F)–7–11 | TC-L03 |
| L-P2 | 1–2(T)–3(F)–7–11 | TC-PATH-03 |
| L-P3 | 1–2(T)–3(T)–4(F)–8–11 | TC-U09 |
| L-P4 | 1–2(T)–3(T)–4(T)–5(F)–8–11 | TC-L02 |
| L-P5 | 1–2(T)–3(T)–4(T)–5(T)–6(T)–9–11 | TC-L04 |
| L-P6 | 1–2(T)–3(T)–4(T)–5(T)–6(F)–10–11 | TC-L01 |

TC-PATH-03 sudah ada untuk jalur password login dengan format tidak valid. Semua path login kini punya test perwakilan.

## Branch coverage

`npm run test:coverage` melaporkan branch coverage per file, bukan per fungsi. Dari counter cabang pada tiap fungsi target, `check_username`, `verifyOTP`, dan `login` masing-masing mencapai **100% branch coverage** dengan test di atas. Persentase file lebih rendah karena juga mencakup helper dan fungsi lain.
