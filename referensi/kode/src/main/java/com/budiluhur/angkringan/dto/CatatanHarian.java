package com.budiluhur.angkringan.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Catatan satu hari di satu cabang (dipakai form "Catat Harian"). */
public record CatatanHarian(
        LocalDate tanggal,
        String kodeCabang,
        boolean sudahDicatat,
        String dicatatOleh,
        List<ItemHarian> items,
        BigDecimal uangQris,
        BigDecimal uangTunai,
        BigDecimal upahHarian,
        BigDecimal pengeluaranLain,
        String keteranganLain,
        Ringkasan ringkasan
) {
}
