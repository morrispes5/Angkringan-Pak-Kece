package com.budiluhur.angkringan.dto;

import java.math.BigDecimal;

/**
 * Statistik satu menu dalam satu periode: berapa yang dibawa dan laku, porsinya dari total laku,
 * untungnya, dan rata-rata laku per hari jualan.
 */
public record MenuStat(
        String kodeMenu,
        String namaMenu,
        String gambar,
        int bawa,
        int laku,
        int sisa,
        BigDecimal persenLaku,
        BigDecimal persenTerjual,
        BigDecimal untung,
        BigDecimal rataRataLaku
) {
}
