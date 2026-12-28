package com.budiluhur.angkringan.dto;

import com.budiluhur.angkringan.model.Cabang;
import java.math.BigDecimal;
import java.util.List;

/** Analisis satu tahun: untung tiap bulan, hari jualan vs libur, dan menu yang paling laku. */
public record AnalisisTahun(
        int tahun,
        Cabang cabang,
        List<Integer> tahunTersedia,
        List<Bulan> bulan,
        Ringkasan total,
        int hariLibur,
        List<MenuStat> perMenu
) {

    /** Satu bulan. bulan = "2026-11". hariLibur = hari bolong di antara hari jualan. */
    public record Bulan(
            String bulan,
            String label,
            Ringkasan ringkasan,
            int hariJualan,
            int hariLibur,
            BigDecimal rataRataUntung,
            String menuTerlaris,
            boolean nanti
    ) {
    }
}
