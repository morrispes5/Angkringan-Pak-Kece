package com.budiluhur.angkringan;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

class AnalisisIntegrationTest extends TestSupport {

    /** Jualan Senin 23, Selasa 24, dan Senin 30 Nov 2026; 25–29 Nov libur. */
    private void isiNovember() throws Exception {
        kirim(put("/api/harian"), catatan("2026-11-23", 10, 10, 10, 10, 0, 0, 5000, 0)).andExpect(status().isOk());
        kirim(put("/api/harian"), catatan("2026-11-24", 10, 5, 10, 5, 0, 0, 5000, 0)).andExpect(status().isOk());
        kirim(put("/api/harian"), catatan("2026-11-30", 0, 0, 100, 50, 0, 0, 0, 0)).andExpect(status().isOk());
    }

    @Test
    void analisisBulanHariPerHariDenganHariLibur() throws Exception {
        isiNovember();

        kirim(get("/api/analisis/bulan").param("bulan", "2026-11"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.label", is("November 2026")))
                .andExpect(jsonPath("$.menu", hasSize(2)))
                .andExpect(jsonPath("$.hari", hasSize(30)))
                // sebelum mulai mencatat (23 Nov) tidak dihitung libur
                .andExpect(jsonPath("$.hari[0].status", is("NANTI")))
                .andExpect(jsonPath("$.hari[22].status", is("JUALAN")))
                .andExpect(jsonPath("$.hari[22].hari", is("Senin")))
                .andExpect(jsonPath("$.hari[22].laku[0]", is(10)))
                .andExpect(jsonPath("$.hari[22].ringkasan.untungBersih", is(15000.0)))
                .andExpect(jsonPath("$.hari[24].status", is("LIBUR")))
                .andExpect(jsonPath("$.hari[29].laku[1]", is(50)))
                .andExpect(jsonPath("$.hariJualan", is(3)))
                .andExpect(jsonPath("$.hariLibur", is(5)))
                .andExpect(jsonPath("$.total.untungBersih", is(70000.0)))
                .andExpect(jsonPath("$.rataRataUntung", is(23333)))
                .andExpect(jsonPath("$.hariTerbaik.tanggal", is("2026-11-30")))
                .andExpect(jsonPath("$.hariTerendah.tanggal", is("2026-11-24")))
                .andExpect(jsonPath("$.perMenu[0].namaMenu", is("Sate")))
                .andExpect(jsonPath("$.perMenu[0].laku", is(65)))
                .andExpect(jsonPath("$.perMenu[0].persenLaku", is(81.3)))
                .andExpect(jsonPath("$.polaHari[0].hari", is("Senin")))
                .andExpect(jsonPath("$.polaHari[0].jumlahHari", is(2)))
                .andExpect(jsonPath("$.polaHari[0].rataRataUntung", is(32500)))
                .andExpect(jsonPath("$.bulanLalu.hariDicatat", is(0)));

        kirim(get("/api/analisis/bulan").param("bulan", "11-2026")).andExpect(status().isBadRequest());
    }

    @Test
    void analisisTahunPerBulan() throws Exception {
        isiNovember();

        kirim(get("/api/analisis").param("tahun", "2026"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bulan", hasSize(12)))
                .andExpect(jsonPath("$.bulan[9].hariJualan", is(0)))
                .andExpect(jsonPath("$.bulan[9].hariLibur", is(0)))
                .andExpect(jsonPath("$.bulan[10].label", is("November 2026")))
                .andExpect(jsonPath("$.bulan[10].hariJualan", is(3)))
                .andExpect(jsonPath("$.bulan[10].hariLibur", is(5)))
                .andExpect(jsonPath("$.bulan[10].menuTerlaris", is("Sate")))
                .andExpect(jsonPath("$.bulan[10].ringkasan.untungBersih", is(70000.0)))
                .andExpect(jsonPath("$.bulan[11].hariLibur", is(0)))
                .andExpect(jsonPath("$.hariLibur", is(5)))
                .andExpect(jsonPath("$.total.laku", is(80)))
                .andExpect(jsonPath("$.perMenu[0].namaMenu", is("Sate")));
    }

    @Test
    void pengeluaranLainKelihatanRinciannya() throws Exception {
        kirim(put("/api/harian"), catatan("2026-11-23", 10, 10, 10, 10, 0, 0, 5000, 9000)).andExpect(status().isOk());
        kirim(put("/api/harian"), catatan("2026-11-24", 10, 5, 10, 5, 0, 0, 5000, 0)).andExpect(status().isOk());

        kirim(get("/api/analisis/bulan").param("bulan", "2026-11"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total.upah", is(10000.0)))
                .andExpect(jsonPath("$.total.pengeluaranLain", is(9000.0)))
                .andExpect(jsonPath("$.total.pengeluaran", is(19000.0)))
                .andExpect(jsonPath("$.hari[22].ringkasan.pengeluaranLain", is(9000.0)))
                .andExpect(jsonPath("$.rincianPengeluaran", hasSize(3)))
                .andExpect(jsonPath("$.rincianPengeluaran[1].kategori", is("LAINNYA")))
                .andExpect(jsonPath("$.rincianPengeluaran[1].keterangan", is("Beli areng")))
                .andExpect(jsonPath("$.rincianPengeluaran[1].nominal", is(9000.0)));
    }

    @Test
    void excelAnalisisBulanan() throws Exception {
        isiNovember();
        kirim(get("/api/analisis/excel").param("bulan", "2026-11"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("analisis-arp-2026-11.xlsx")));
    }
}
