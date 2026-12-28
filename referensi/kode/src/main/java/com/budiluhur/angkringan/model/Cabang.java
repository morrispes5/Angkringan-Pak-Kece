package com.budiluhur.angkringan.model;

import java.math.BigDecimal;

/** Cabang angkringan beserta pengaturannya (upah harian default). */
public record Cabang(
        String kodeCabang,
        String namaCabang,
        String alamat,
        BigDecimal upahHarian,
        int jumlahHari
) {
}
