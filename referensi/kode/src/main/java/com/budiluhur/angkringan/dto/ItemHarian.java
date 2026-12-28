package com.budiluhur.angkringan.dto;

import java.math.BigDecimal;

/** Satu baris menu seperti di Excel: Bawa, Laku, Sisa, Total Setor, Total Untung. */
public record ItemHarian(
        String kodeMenu,
        String namaMenu,
        String gambar,
        BigDecimal hargaJual,
        BigDecimal hargaBeli,
        BigDecimal untungPerPorsi,
        int bawa,
        int laku,
        int sisa,
        BigDecimal omzet,
        BigDecimal setor,
        BigDecimal untung
) {
}
