package com.budiluhur.angkringan.dto;

import java.time.LocalDate;

/** Satu baris tabel rekap: satu hari, satu minggu, satu bulan, atau satu tahun. */
public record RekapBaris(
        String label,
        LocalDate mulai,
        LocalDate akhir,
        Ringkasan ringkasan
) {
}
