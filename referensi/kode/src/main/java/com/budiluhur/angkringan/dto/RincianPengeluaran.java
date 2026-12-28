package com.budiluhur.angkringan.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Satu baris pengeluaran apa adanya dari tabel pengeluaran.
 * kategori = UPAH (upah harian penjaga) atau LAINNYA (beli es, areng, plastik, dll.).
 */
public record RincianPengeluaran(
        String noPengeluaran,
        LocalDate tanggal,
        String kategori,
        String keterangan,
        BigDecimal nominal
) {

    public boolean upah() {
        return "UPAH".equals(kategori);
    }
}
