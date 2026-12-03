# Analisis path testing

Analisis ini mengikuti cabang aktual pada `validatePassword`, `verifyOtp`, dan `login`. Pemanggilan fungsi lain diperlakukan sebagai satu operasi di dalam node pemanggil; CFG tiap fungsi hanya menghitung keputusan yang berada di badan fungsi tersebut. Node `X` adalah exit bersama. Cabang loop `for...of` dihitung sebagai keputusan.

## `validatePassword(password)`

Urutan pemeriksaan sesuai fungsi: null, undefined, string kosong, tipe, batas panjang bawah, batas panjang atas, iterasi karakter (ASCII cetak), ada huruf besar, lalu ada huruf kecil. Label C1–C15 merujuk komentar pada `src/validators.js`.

### Simpul

| Simpul | Arti |
|---|---|
| S | Masuk fungsi |
| C1 | Input bernilai null? |
| R1 | Return `PASSWORD_EMPTY` (C1) |
| C2 | Input undefined? |
| R2 | Return `PASSWORD_EMPTY` (C2) |
| C3 | String kosong? |
| R3 | Return `PASSWORD_EMPTY` (C3) |
| C4 | Bukan string? |
| R4 | Return `PASSWORD_INVALID_CHAR` untuk tipe |
| C5 | Panjang di bawah minimum? |
| R5 | Return `PASSWORD_TOO_SHORT` |
| C6 | Panjang di atas maksimum? |
| R6 | Return `PASSWORD_TOO_LONG` |
| C9 | Masih ada karakter untuk diperiksa? (loop) |
| C7 | Kode karakter di bawah ASCII cetak? |
| R7 | Return `PASSWORD_INVALID_CHAR` untuk karakter rendah |
| C8 | Kode karakter di atas ASCII cetak? |
| R8 | Return `PASSWORD_INVALID_CHAR` untuk karakter tinggi |
| C10 | Kode karakter mencapai rentang huruf besar (`>= 65`)? |
| C11 | Kode karakter masih dalam rentang huruf besar (`<= 90`)? |
| A11 | Tandai huruf besar dan lanjutkan iterasi |
| C12 | Kode karakter mencapai rentang huruf kecil (`>= 97`)? |
| C13 | Kode karakter masih dalam rentang huruf kecil (`<= 122`)? |
| A13 | Tandai huruf kecil dan lanjutkan iterasi |
| C14 | Tidak ditemukan huruf besar? |
| R9 | Return `PASSWORD_NO_UPPERCASE` |
| C15 | Tidak ditemukan huruf kecil? |
| R10 | Return `PASSWORD_NO_LOWERCASE` |
| R11 | Return valid |
| X | Keluar fungsi |

### Sisi (edge)

| Asal | Tujuan |
|---|---|
| S | C1 |
| C1 benar / salah | R1 / C2 |
| R1 | X |
| C2 benar / salah | R2 / C3 |
| R2 | X |
| C3 benar / salah | R3 / C4 |
| R3 | X |
| C4 benar / salah | R4 / C5 |
| R4 | X |
| C5 benar / salah | R5 / C6 |
| R5 | X |
| C6 benar / salah | R6 / C9 |
| R6 | X |
| C9 benar / salah | C7 / C14 |
| C7 benar / salah | R7 / C8 |
| R7 | X |
| C8 benar / salah | R8 / C10 |
| R8 | X |
| C10 benar / salah | C11 / C12 |
| C11 benar / salah | A11 / C12 |
| A11 | C9 |
| C12 benar / salah | C13 / C9 |
| C13 benar / salah | A13 / C9 |
| A13 | C9 |
| C14 benar / salah | R9 / C15 |
| R9 | X |
| C15 benar / salah | R10 / R11 |
| R10, R11 | X |

```mermaid
flowchart TD
    S([Start]) --> C1{C1: null?}
    C1 -- Ya --> R1[ PASSWORD_EMPTY ]
    C1 -- Tidak --> C2{C2: undefined?}
    R1 --> X([Exit])
    C2 -- Ya --> R2[ PASSWORD_EMPTY ]
    C2 -- Tidak --> C3{C3: string kosong?}
    R2 --> X
    C3 -- Ya --> R3[ PASSWORD_EMPTY ]
    C3 -- Tidak --> C4{C4: bukan string?}
    R3 --> X
    C4 -- Ya --> R4[ PASSWORD_INVALID_CHAR ]
    C4 -- Tidak --> C5{C5: terlalu pendek?}
    R4 --> X
    C5 -- Ya --> R5[ PASSWORD_TOO_SHORT ]
    C5 -- Tidak --> C6{C6: terlalu panjang?}
    R5 --> X
    C6 -- Ya --> R6[ PASSWORD_TOO_LONG ]
    C6 -- Tidak --> C9{C9: karakter tersisa?}
    R6 --> X
    C9 -- Ya --> C7{C7: code < 33?}
    C9 -- Tidak --> C14{C14: tanpa huruf besar?}
    C7 -- Ya --> R7[ PASSWORD_INVALID_CHAR ]
    C7 -- Tidak --> C8{C8: code > 126?}
    R7 --> X
    C8 -- Ya --> R8[ PASSWORD_INVALID_CHAR ]
    C8 -- Tidak --> C10{C10: code >= 65?}
    R8 --> X
    C10 -- Ya --> C11{C11: code <= 90?}
    C10 -- Tidak --> C12{C12: code >= 97?}
    C11 -- Ya --> A11[ Tandai uppercase; continue ]
    A11 --> C9
    C11 -- Tidak --> C12
    C12 -- Ya --> C13{C13: code <= 122?}
    C12 -- Tidak: angka/tanda baca --> C9
    C13 -- Ya --> A13[ Tandai lowercase; continue ]
    A13 --> C9
    C13 -- Tidak: tanda baca --> C9
    C14 -- Ya --> R9[ PASSWORD_NO_UPPERCASE ]
    C14 -- Tidak --> C15{C15: tanpa huruf kecil?}
    R9 --> X
    C15 -- Ya --> R10[ PASSWORD_NO_LOWERCASE ]
    C15 -- Tidak --> R11[ Valid ]
    R10 --> X
    R11 --> X
```

### Cyclomatic complexity

CFG memiliki `N = 30` simpul dan `E = 44` sisi, sehingga `V(G) = E - N + 2 = 44 - 30 + 2 = 16`. Ada 15 keputusan berlabel (termasuk keputusan loop C9), jadi pemeriksaan silang `jumlah kondisi + 1 = 15 + 1 = 16` cocok.

### Independent path dan test case

Untuk menyingkat rute di dalam loop, `U` berarti `C9(T)→C7(F)→C8(F)→C10(T)→C11(T)→A11`; `L` berarti `C9(T)→C7(F)→C8(F)→C10(T)→C11(F)→C12(T)→C13(T)→A13`; `D` berarti `C9(T)→C7(F)→C8(F)→C10(F)→C12(F)`; `P` berarti `C9(T)→C7(F)→C8(F)→C10(T)→C11(F)→C12(F)`; `Q` berarti `C9(T)→C7(F)→C8(F)→C10(T)→C11(F)→C12(T)→C13(F)`. Setiap rute berakhir kembali ke C9. `L×n` berarti rute L berulang sebanyak n kali.

| Path | Urutan simpul | Test case yang melaluinya |
|---|---|---|
| P1 | S → C1(ya) → R1 → X | TC-PATH-01 |
| P2 | S → C1(tidak) → C2(ya) → R2 → X | TC-PATH-02 |
| P3 | S → C1(tidak) → C2(tidak) → C3(ya) → R3 → X | TC-PW-01 |
| P4 | S → C1(tidak) → C2(tidak) → C3(tidak) → C4(ya) → R4 → X | TC-PATH-03 |
| P5 | S → C1(tidak) → C2(tidak) → C3(tidak) → C4(tidak) → C5(ya) → R5 → X | TC-PW-03 |
| P6 | S → C1(tidak) → C2(tidak) → C3(tidak) → C4(tidak) → C5(tidak) → C6(ya) → R6 → X | TC-PW-06 |
| P7 | S → C1–C6(tidak) → C9(ya) → C7(ya) → R7 → X | TC-PW-09 |
| P8 | S → C1–C6(tidak) → C9(ya) → C7(tidak) → C8(ya) → R8 → X | TC-PATH-04 |
| P9 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → U → L×13 → D×2 → C9(F) → C14(F) → C15(F) → R11 → X | TC-PW-05 |
| P10 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → U → L×5 → D → P → C9(F) → C14(F) → C15(F) → R11 → X | TC-PATH-05 (`[`) |
| P11 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → L → U → L×5 → D → C9(F) → C14(F) → C15(F) → R11 → X | TC-PATH-09 |
| P12 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → U → L×5 → D → Q → C9(F) → C14(F) → C15(F) → R11 → X | TC-PATH-06 (`{`) |
| P13 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → U → L×5 → D×2 → C9(F) → C14(F) → C15(F) → R11 → X | TC-PW-10 |
| P14 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → L×7 → D → C9(F) → C14(T) → R9 → X | TC-PW-07 |
| P15 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → U×7 → D → C9(F) → C14(F) → C15(T) → R10 → X | TC-PW-08 |
| P16 | S → C1(F) → C2(F) → C3(F) → C4(F) → C5(F) → C6(F) → U → L×6 → D → C9(F) → C14(F) → C15(F) → R11 → X | TC-PW-04 |

TC-PATH-01 sampai TC-PATH-06 ditambahkan karena tabel C belum mencakup null, undefined, tipe non-string, karakter di atas ASCII cetak, dan dua cabang batas ASCII tanda baca. Semuanya menutup P1, P2, P4, P8, P10, dan P12. TC-PATH-09 menutup P11 dengan urutan iterasi huruf kecil sebelum huruf besar.

## `verifyOtp(phone, code)`

Label C1–C3 merujuk komentar di `src/otpService.js`. Pemanggilan `isValidCode` diperlakukan sebagai satu keputusan C3 di CFG fungsi ini.

### Simpul

| Simpul | Arti |
|---|---|
| S | Masuk fungsi dan ambil record nomor |
| C1 | Record OTP tidak ada? |
| R1 | Return `OTP_NOT_REQUESTED` |
| C2 | Usia OTP lebih dari TTL? |
| R2 | Return `OTP_EXPIRED` |
| C3 | Format/nilai kode salah? |
| R3 | Return `OTP_WRONG` |
| R4 | Hapus record dan return sukses |
| X | Keluar fungsi |

### Sisi (edge)

`S→C1`; `C1 benar→R1`; `C1 salah→C2`; `R1→X`; `C2 benar→R2`; `C2 salah→C3`; `R2→X`; `C3 benar→R3`; `C3 salah→R4`; `R3→X`; `R4→X`.

```mermaid
flowchart TD
    S([Start: ambil record]) --> C1{C1: record tidak ada?}
    C1 -- Ya --> R1[ OTP_NOT_REQUESTED ]
    C1 -- Tidak --> C2{C2: melewati TTL?}
    R1 --> X([Exit])
    C2 -- Ya --> R2[ OTP_EXPIRED ]
    C2 -- Tidak --> C3{C3: kode salah?}
    R2 --> X
    C3 -- Ya --> R3[ OTP_WRONG ]
    C3 -- Tidak --> R4[ Hapus OTP; sukses ]
    R3 --> X
    R4 --> X
```

### Cyclomatic complexity

CFG memiliki `N = 9` simpul dan `E = 11` sisi. `V(G) = 11 - 9 + 2 = 4`. Tiga keputusan C1–C3 memberi `3 + 1 = 4`, cocok.

### Independent path dan test case

| Path | Urutan simpul | Test case yang melaluinya |
|---|---|---|
| P1 | S → C1(ya) → R1 → X | TC-OT-07; TC-OT-11 verifikasi kedua |
| P2 | S → C1(tidak) → C2(ya) → R2 → X | TC-OT-06 |
| P3 | S → C1(tidak) → C2(tidak) → C3(ya) → R3 → X | TC-OT-02; TC-OT-03; TC-OT-04; TC-OT-09 kode lama |
| P4 | S → C1(tidak) → C2(tidak) → C3(tidak) → R4 → X | TC-OT-01; TC-OT-05; TC-OT-09 kode baru |

## `login(identifier, password)`

Label C1–C6 merujuk komentar di `src/authService.js`. Fungsi yang dipanggil untuk memeriksa kosong, password, nomor, akun, dan hash diperlakukan sebagai operasi di node terkait; kondisi internal fungsi-fungsi itu tidak dihitung ulang sebagai cabang `login`.

### Simpul

| Simpul | Arti |
|---|---|
| S | Masuk fungsi |
| C1 | Identifier kosong? |
| R1 | Return `LOGIN_FAILED` |
| C2 | Password kosong? |
| R2 | Return `LOGIN_FAILED` |
| C3 | Password tidak valid menurut aturan? |
| R3 | Return `LOGIN_FAILED` |
| C4 | Identifier bukan nomor HP valid? |
| R4 | Return `LOGIN_FAILED` |
| C5 | Akun tidak ditemukan? |
| R5 | Return `LOGIN_FAILED` |
| C6 | Hash password tidak cocok? |
| R6 | Return `LOGIN_FAILED` |
| R7 | Aktifkan sesi dan return sukses |
| X | Keluar fungsi |

### Sisi (edge)

`S→C1`; `C1 benar→R1`, `C1 salah→C2`; `R1→X`; `C2 benar→R2`, `C2 salah→C3`; `R2→X`; `C3 benar→R3`, `C3 salah→C4`; `R3→X`; `C4 benar→R4`, `C4 salah→C5`; `R4→X`; `C5 benar→R5`, `C5 salah→C6`; `R5→X`; `C6 benar→R6`, `C6 salah→R7`; `R6→X`; `R7→X`.

```mermaid
flowchart TD
    S([Start]) --> C1{C1: identifier kosong?}
    C1 -- Ya --> R1[ LOGIN_FAILED ]
    C1 -- Tidak --> C2{C2: password kosong?}
    R1 --> X([Exit])
    C2 -- Ya --> R2[ LOGIN_FAILED ]
    C2 -- Tidak --> C3{C3: password tidak valid?}
    R2 --> X
    C3 -- Ya --> R3[ LOGIN_FAILED ]
    C3 -- Tidak --> C4{C4: identifier bukan nomor valid?}
    R3 --> X
    C4 -- Ya --> R4[ LOGIN_FAILED ]
    C4 -- Tidak --> C5{C5: akun tidak ditemukan?}
    R4 --> X
    C5 -- Ya --> R5[ LOGIN_FAILED ]
    C5 -- Tidak --> C6{C6: hash tidak cocok?}
    R5 --> X
    C6 -- Ya --> R6[ LOGIN_FAILED ]
    C6 -- Tidak --> R7[ Aktifkan sesi; sukses ]
    R6 --> X
    R7 --> X
```

### Cyclomatic complexity

CFG memiliki `N = 15` simpul dan `E = 20` sisi. `V(G) = 20 - 15 + 2 = 7`. Enam keputusan C1–C6 memberi `6 + 1 = 7`, cocok.

### Independent path dan test case

| Path | Urutan simpul | Test case yang melaluinya |
|---|---|---|
| P1 | S → C1(ya) → R1 → X | TC-LG-04 (identifier kosong) |
| P2 | S → C1(tidak) → C2(ya) → R2 → X | TC-LG-04 (password kosong) |
| P3 | S → C1–C2(tidak) → C3(ya) → R3 → X | TC-PATH-07 |
| P4 | S → C1–C3(tidak) → C4(ya) → R4 → X | TC-PATH-08 |
| P5 | S → C1–C4(tidak) → C5(ya) → R5 → X | TC-LG-03 |
| P6 | S → C1–C5(tidak) → C6(ya) → R6 → X | TC-LG-02 |
| P7 | S → C1–C6(tidak) → R7 → X | TC-LG-01 |

TC-PATH-07 dan TC-PATH-08 ditambahkan karena tabel C tidak memiliki input password nonkosong dengan format invalid maupun identifier nonkosong yang bukan nomor HP. Keduanya menutup P3 dan P4.

## Branch coverage

Coverage diperoleh dari `npm run test:coverage` dengan Jest `coverageProvider=v8`. Jest menampilkan agregat per file; angka di bawah dihitung dari branch map V8 pada rentang badan fungsi yang dianalisis.

| Fungsi | Cabang terlewati / total | Branch coverage |
|---|---:|---:|
| `validatePassword` | 28 / 28 | 100% |
| `verifyOtp` | 7 / 7 | 100% |
| `login` | 12 / 12 | 100% |

Agregat file tetap lebih rendah karena mencakup fungsi lain di `validators.js`, `otpService.js`, dan `authService.js` yang tidak termasuk analisis ini.
