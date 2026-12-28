package com.budiluhur.angkringan.model;

/** Kategori menu. Nama kategori sudah unik, jadi langsung dipakai sebagai primary key (tanpa kolom id). */
public record KategoriMenu(
        String namaKategori
) {
}
