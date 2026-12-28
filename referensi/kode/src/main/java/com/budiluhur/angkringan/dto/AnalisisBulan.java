package com.budiluhur.angkringan.dto;

import com.budiluhur.angkringan.model.Cabang;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Analisis satu bulan, hari per hari (tanggal 1 sampai akhir bulan). Hari tanpa catatan
 * di antara hari-hari jualan berstatus LIBUR; hari sebelum catatan pertama atau sesudah catatan terakhir
 * berstatus NANTI (belum dicatat).
 */
public record AnalisisBulan(
        String bulan,
        String label,
        Cabang cabang,
        LocalDate dari,
        LocalDate sampai,
        List<Kolom> menu,
        List<Hari> hari,
        Ringkasan total,
        int hariJualan,
        int hariLibur,
        BigDecimal rataRataUntung,
        Hari hariTerbaik,
        Hari hariTerendah,
        List<PolaHari> polaHari,
        List<MenuStat> perMenu,
        Ringkasan bulanLalu,
        List<RincianPengeluaran> rincianPengeluaran
) {

    public enum Status { JUALAN, LIBUR, NANTI }

    /** Kolom menu untuk tabel harian (urutan sama dengan daftar menu). */
    public record Kolom(String kodeMenu, String namaMenu, String gambar) {
    }

    /** Satu tanggal. laku berisi jumlah laku tiap menu, urut sesuai kolom menu. */
    public record Hari(
            LocalDate tanggal,
            int tanggalKe,
            String hari,
            String label,
            Status status,
            List<Integer> laku,
            Ringkasan ringkasan
    ) {
    }

    /** Rata-rata per hari dalam seminggu (Senin..Minggu), hanya dari hari jualan. */
    public record PolaHari(String hari, int jumlahHari, BigDecimal rataRataUntung, BigDecimal rataRataLaku) {
    }
}
