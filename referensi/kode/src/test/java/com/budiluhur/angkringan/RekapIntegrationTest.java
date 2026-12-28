package com.budiluhur.angkringan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.jupiter.api.Test;

class RekapIntegrationTest extends TestSupport {

    private void isiDesember() throws Exception {
        // Senin 23 Nov, Selasa 24 Nov, Senin 30 Nov 2026
        kirim(put("/api/harian"), catatan("2026-11-23", 10, 10, 10, 10, 0, 0, 5000, 0)).andExpect(status().isOk());
        kirim(put("/api/harian"), catatan("2026-11-24", 10, 5, 10, 5, 0, 0, 5000, 0)).andExpect(status().isOk());
        kirim(put("/api/harian"), catatan("2026-11-30", 0, 0, 100, 50, 0, 0, 0, 0)).andExpect(status().isOk());
    }

    @Test
    void rekapHarianMingguanBulananTahunan() throws Exception {
        isiDesember();

        kirim(get("/api/rekap").param("periode", "harian").param("dari", "2026-11-24").param("sampai", "2026-11-30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.baris", hasSize(2)))
                .andExpect(jsonPath("$.baris[0].label", is("Sel, 24 Nov 2026")))
                .andExpect(jsonPath("$.total.laku", is(60)))
                .andExpect(jsonPath("$.total.untungBersih", is(55000.0)))
                .andExpect(jsonPath("$.perMenu[1].sisa", is(55)));

        // Minggu Senin–Minggu: 23–29 Nov berisi 2 hari, 30 Nov–6 Des berisi 1 hari.
        kirim(get("/api/rekap").param("periode", "mingguan").param("dari", "2026-11-23").param("sampai", "2026-12-06"))
                .andExpect(jsonPath("$.baris", hasSize(2)))
                .andExpect(jsonPath("$.baris[0].label", is("23–29 Nov 2026")))
                .andExpect(jsonPath("$.baris[0].ringkasan.hariDicatat", is(2)))
                .andExpect(jsonPath("$.baris[0].ringkasan.untungBersih", is(20000.0)))
                .andExpect(jsonPath("$.baris[1].ringkasan.untungBersih", is(50000.0)));

        kirim(get("/api/rekap").param("periode", "bulanan").param("dari", "2026-01-01").param("sampai", "2026-12-31"))
                .andExpect(jsonPath("$.baris", hasSize(12)))
                .andExpect(jsonPath("$.baris[10].label", is("November 2026")))
                .andExpect(jsonPath("$.baris[10].ringkasan.untungBersih", is(70000.0)))
                .andExpect(jsonPath("$.baris[11].ringkasan.hariDicatat", is(0)))
                .andExpect(jsonPath("$.total.untungBersih", is(70000.0)));

        kirim(get("/api/rekap").param("periode", "tahunan"))
                .andExpect(jsonPath("$.baris[0].label", is("2026")))
                .andExpect(jsonPath("$.baris[0].ringkasan.laku", is(80)));

        kirim(get("/api/rekap").param("periode", "bulanan").param("dari", "2026-12-31").param("sampai", "2026-01-01"))
                .andExpect(status().isBadRequest());
        kirim(get("/api/rekap").param("periode", "kuartal")).andExpect(status().isBadRequest());
    }

    @Test
    void berandaMenampilkanHariIniDanTujuhHari() throws Exception {
        String hariIni = LocalDate.now().toString();
        kirim(get("/api/beranda"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cabang.namaCabang", is("Cabang Arya Putra")))
                .andExpect(jsonPath("$.hariIniDicatat", is(false)))
                .andExpect(jsonPath("$.tujuhHari", hasSize(7)));

        kirim(put("/api/harian"), catatan(hariIni, 100, 80, 400, 220, 0, 0, 50000, 0)).andExpect(status().isOk());
        kirim(get("/api/beranda"))
                .andExpect(jsonPath("$.hariIniDicatat", is(true)))
                .andExpect(jsonPath("$.hariIni.untungBarang", is(300000.0)))
                .andExpect(jsonPath("$.hariIni.untungBersih", is(250000.0)))
                .andExpect(jsonPath("$.tujuhHari[6].ringkasan.laku", is(300)))
                .andExpect(jsonPath("$.bulanIni.untungBersih", is(250000.0)));
    }

    @Test
    void eksporExcelMenghasilkanFileXlsxDenganDuaSheet() throws Exception {
        kirim(put("/api/harian"), catatan("2026-10-26", 35, 23, 105, 66, 0, 0, 50000, 50000)).andExpect(status().isOk());
        byte[] file = kirim(get("/api/rekap/excel").param("periode", "bulanan")
                        .param("dari", "2026-01-01").param("sampai", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.containsString("rekap-bulanan-arp-2026-01-01_sd_2026-12-31.xlsx")))
                .andReturn().getResponse().getContentAsByteArray();

        Map<String, String> isi = new HashMap<>();
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(file))) {
            ZipEntry e;
            while ((e = zip.getNextEntry()) != null) {
                isi.put(e.getName(), new String(zip.readAllBytes(), StandardCharsets.UTF_8));
            }
        }
        assertThat(isi).containsKeys("[Content_Types].xml", "xl/workbook.xml", "xl/styles.xml",
                "xl/worksheets/sheet5.xml", "xl/charts/chart1.xml", "xl/drawings/drawing1.xml");
        assertThat(isi.get("xl/workbook.xml")).contains("name=\"Ringkasan\"", "name=\"Harian\"", "name=\"Barang\"",
                "name=\"Pengeluaran\"", "name=\"Per Menu\"");
        // Ringkasan menjelaskan omzet vs uang masuk, dan rekap per bulan: Oktober untung bersih -11.000 dari rumus Harian
        assertThat(isi.get("xl/worksheets/sheet1.xml")).contains("Kenapa bisa beda?", "Selisih kas", "Oktober 2026",
                "TOTAL", "<v>-11000</v>", "SUMIFS(Harian!");
        // Barang: data mentah yang bisa diubah, laku = bawa - sisa
        assertThat(isi.get("xl/worksheets/sheet3.xml")).contains("<v>105</v>", "<f>E6-F6</f>");
        // Pengeluaran lain kelihatan beserta keterangannya
        assertThat(isi.get("xl/worksheets/sheet4.xml")).contains("Beli areng", "Upah", "Lain");
    }
}
