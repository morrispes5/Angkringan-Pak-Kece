package com.budiluhur.angkringan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class HarianIntegrationTest extends TestSupport {

    private static final String TGL = "2026-12-01";

    @Test
    void contohPengelola400Sate100NasiLaku300UntungTigaRatusRibuSisa200Dibalikin() throws Exception {
        // Bawa 400 sate + 100 nasi = 500. Laku 220 sate + 80 nasi = 300 porsi, untung Rp1.000 per porsi.
        kirim(put("/api/harian"), catatan(TGL, 100, 80, 400, 220, 0, 0, 0, 0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sudahDicatat", is(true)))
                .andExpect(jsonPath("$.ringkasan.bawa", is(500)))
                .andExpect(jsonPath("$.ringkasan.laku", is(300)))
                .andExpect(jsonPath("$.ringkasan.sisa", is(200)))
                .andExpect(jsonPath("$.ringkasan.untungBarang", is(300000.0)))
                .andExpect(jsonPath("$.ringkasan.setor", is(680000.0)))
                .andExpect(jsonPath("$.items[1].namaMenu", is("Sate")))
                .andExpect(jsonPath("$.items[1].sisa", is(180)));

        // Tersimpan ke 4 tabel dengan nomor transaksi sebagai primary key.
        assertThat(jdbc.queryForObject("SELECT no_pembelian FROM pembelian", String.class)).isEqualTo("PB-ARP-261201");
        assertThat(jdbc.queryForObject("SELECT no_nota FROM penjualan", String.class)).isEqualTo("PJ-ARP-261201");
        assertThat(jdbc.queryForObject("SELECT SUM(qty) FROM detail_pembelian", Integer.class)).isEqualTo(500);
        assertThat(jdbc.queryForObject("SELECT SUM(qty) FROM detail_penjualan", Integer.class)).isEqualTo(300);
        assertThat(jdbc.queryForObject("SELECT SUM(qty) FROM detail_retur WHERE no_retur = 'RT-ARP-261201'",
                Integer.class)).isEqualTo(200);
    }

    @Test
    void dataAsliExcel26OktoberCocokDenganUntungBersih() throws Exception {
        // Nasi 35 bawa, 23 laku; Sate 105 bawa, 66 laku. Upah 50.000 + areng 50.000.
        kirim(put("/api/harian"), catatan("2026-10-26", 35, 23, 105, 66, 200000, 90000, 50000, 50000))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ringkasan.untungBarang", is(89000.0)))
                .andExpect(jsonPath("$.ringkasan.pengeluaran", is(100000.0)))
                .andExpect(jsonPath("$.ringkasan.untungBersih", is(-11000.0)))
                .andExpect(jsonPath("$.ringkasan.uangMasuk", is(290000.0)));

        assertThat(jdbc.queryForList("SELECT kategori FROM pengeluaran ORDER BY no_pengeluaran", String.class))
                .containsExactly("UPAH", "LAINNYA");

        kirim(get("/api/harian").param("tanggal", "2026-10-26"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.upahHarian", is(50000.0)))
                .andExpect(jsonPath("$.pengeluaranLain", is(50000.0)))
                .andExpect(jsonPath("$.keteranganLain", is("Beli areng")))
                .andExpect(jsonPath("$.dicatatOleh", is("admin")));
    }

    @Test
    void simpanUlangMenggantiCatatanBukanMenambahDanHargaLamaTetap() throws Exception {
        kirim(put("/api/harian"), catatan(TGL, 10, 5, 20, 10, 0, 0, 50000, 0)).andExpect(status().isOk());
        jdbc.update("UPDATE menu SET harga_jual = 5000 WHERE kode_menu = 'MN-002'");

        kirim(put("/api/harian"), catatan(TGL, 10, 8, 20, 20, 0, 0, 50000, 0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ringkasan.laku", is(28)))
                .andExpect(jsonPath("$.ringkasan.untungBarang", is(28000.0)));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM penjualan", Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM pengeluaran", Integer.class)).isEqualTo(1);
        // Semua sate laku -> tidak ada sisa sate yang dibalikin.
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM detail_retur WHERE kode_menu = 'MN-002'", Integer.class))
                .isZero();

        kirim(delete("/api/harian").param("tanggal", TGL)).andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM pembelian", Integer.class)).isZero();
        kirim(get("/api/harian").param("tanggal", TGL))
                .andExpect(jsonPath("$.sudahDicatat", is(false)))
                .andExpect(jsonPath("$.upahHarian", is(50000.0)));
    }

    @Test
    void lakuLebihDariBawaDanTanggalBesokDitolak() throws Exception {
        kirim(put("/api/harian"), catatan(TGL, 10, 11, 0, 0, 0, 0, 0, 0))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.pesan", containsString("tidak boleh lebih dari bawa")));

        kirim(put("/api/harian"), catatan(LocalDate.now().plusDays(1).toString(), 10, 5, 0, 0, 0, 0, 0, 0))
                .andExpect(status().isBadRequest());

        kirim(put("/api/harian"), catatan(TGL, 0, 0, 0, 0, 0, 0, 0, 0))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.pesan", containsString("minimal")));

        kirim(put("/api/harian"), catatan(TGL, -1, 0, 0, 0, 0, 0, 0, 0))
                .andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM pembelian", Integer.class)).isZero();
    }

    @Test
    void catatanTerpisahPerCabang() throws Exception {
        kirim(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/cabang"), """
                {"kodeCabang":"ctr","namaCabang":"Cabang Ciputat","alamat":"Ciputat, Tangerang Selatan","upahHarian":60000}
                """).andExpect(status().isCreated()).andExpect(jsonPath("$.kodeCabang", is("CTR")));

        kirim(put("/api/harian").header("X-Cabang", "ARP"), catatan(TGL, 10, 10, 10, 10, 0, 0, 0, 0))
                .andExpect(status().isOk());
        kirim(put("/api/harian").header("X-Cabang", "CTR"), catatan(TGL, 5, 1, 0, 0, 0, 0, 0, 0))
                .andExpect(status().isOk());

        kirim(get("/api/harian").header("X-Cabang", "ARP").param("tanggal", TGL))
                .andExpect(jsonPath("$.ringkasan.laku", is(20)));
        kirim(get("/api/harian").header("X-Cabang", "CTR").param("tanggal", TGL))
                .andExpect(jsonPath("$.ringkasan.laku", is(1)));
        kirim(get("/api/harian").header("X-Cabang", "CTR").param("tanggal", "2026-12-02"))
                .andExpect(jsonPath("$.upahHarian", is(60000.0)));
        kirim(get("/api/harian").header("X-Cabang", "XXX")).andExpect(status().isNotFound());

        assertThat(jdbc.queryForObject("SELECT no_nota FROM penjualan WHERE kode_cabang = 'CTR'", String.class))
                .isEqualTo("PJ-CTR-261201");
        // Cabang yang sudah punya catatan tidak bisa dihapus.
        kirim(delete("/api/cabang/CTR")).andExpect(status().isConflict());
    }
}
