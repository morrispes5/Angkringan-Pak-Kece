package com.budiluhur.angkringan.model;

import java.time.LocalDateTime;

/** Data admin yang aman dikirim ke frontend (tanpa hash password). */
public record Admin(
        String username,
        String namaLengkap,
        LocalDateTime dibuatPada,
        int jumlahCatatan
) {
}
