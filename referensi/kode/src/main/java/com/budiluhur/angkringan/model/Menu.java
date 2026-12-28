package com.budiluhur.angkringan.model;

import java.math.BigDecimal;

/** Menu angkringan. Harga beli = setor ke pusat per porsi. */
public record Menu(
        String kodeMenu,
        String namaKategori,
        String namaMenu,
        BigDecimal hargaBeli,
        BigDecimal hargaJual,
        BigDecimal untungPerPorsi,
        String gambar,
        boolean pernahDijual
) {
}
