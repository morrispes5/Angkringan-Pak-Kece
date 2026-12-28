package com.budiluhur.angkringan.dto;

import java.math.BigDecimal;

/**
 * Angka-angka satu periode (sehari, seminggu, sebulan, atau setahun).
 * <ul>
 *   <li>omzet = laku x harga jual</li>
 *   <li>setor = laku x harga beli (yang disetor ke pusat)</li>
 *   <li>untungBarang = omzet - setor</li>
 *   <li>pengeluaran = upah + pengeluaranLain</li>
 *   <li>untungBersih = untungBarang - pengeluaran</li>
 *   <li>uangMasuk = uangQris + uangTunai; selisihKas = uangMasuk - omzet</li>
 * </ul>
 */
public record Ringkasan(
        int hariDicatat,
        int bawa,
        int laku,
        int sisa,
        BigDecimal omzet,
        BigDecimal setor,
        BigDecimal untungBarang,
        BigDecimal uangQris,
        BigDecimal uangTunai,
        BigDecimal uangMasuk,
        BigDecimal upah,
        BigDecimal pengeluaranLain,
        BigDecimal pengeluaran,
        BigDecimal untungBersih
) {

    /** Uang yang benar-benar masuk dikurangi uang yang seharusnya diterima (negatif = uang kurang). */
    public BigDecimal selisihKas() {
        return uangMasuk.subtract(omzet);
    }

    public static final Ringkasan KOSONG = new Akumulasi().hasil();

    /** Penjumlah sederhana untuk menyusun Ringkasan dari banyak hari. */
    public static final class Akumulasi {
        private int hari;
        private int bawa;
        private int laku;
        private int sisa;
        private BigDecimal omzet = BigDecimal.ZERO;
        private BigDecimal setor = BigDecimal.ZERO;
        private BigDecimal qris = BigDecimal.ZERO;
        private BigDecimal tunai = BigDecimal.ZERO;
        private BigDecimal pengeluaran = BigDecimal.ZERO;
        private BigDecimal lain = BigDecimal.ZERO;

        public Akumulasi hari(int n) { hari += n; return this; }
        public Akumulasi bawa(int n) { bawa += n; return this; }
        public Akumulasi laku(int n) { laku += n; return this; }
        public Akumulasi sisa(int n) { sisa += n; return this; }
        public Akumulasi omzet(BigDecimal v) { omzet = omzet.add(nol(v)); return this; }
        public Akumulasi setor(BigDecimal v) { setor = setor.add(nol(v)); return this; }
        public Akumulasi qris(BigDecimal v) { qris = qris.add(nol(v)); return this; }
        public Akumulasi tunai(BigDecimal v) { tunai = tunai.add(nol(v)); return this; }
        /** Total pengeluaran (upah + lain). */
        public Akumulasi pengeluaran(BigDecimal v) { pengeluaran = pengeluaran.add(nol(v)); return this; }
        /** Bagian dari pengeluaran yang bukan upah (beli es, areng, dll.). */
        public Akumulasi lain(BigDecimal v) { lain = lain.add(nol(v)); return this; }

        public Akumulasi tambah(Ringkasan r) {
            return hari(r.hariDicatat()).bawa(r.bawa()).laku(r.laku()).sisa(r.sisa())
                    .omzet(r.omzet()).setor(r.setor()).qris(r.uangQris()).tunai(r.uangTunai())
                    .pengeluaran(r.pengeluaran()).lain(r.pengeluaranLain());
        }

        public Ringkasan hasil() {
            BigDecimal untungBarang = omzet.subtract(setor);
            return new Ringkasan(hari, bawa, laku, sisa, omzet, setor, untungBarang,
                    qris, tunai, qris.add(tunai), pengeluaran.subtract(lain), lain, pengeluaran,
                    untungBarang.subtract(pengeluaran));
        }

        private static BigDecimal nol(BigDecimal v) {
            return v == null ? BigDecimal.ZERO : v;
        }
    }
}
