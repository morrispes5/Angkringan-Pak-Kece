package com.budiluhur.angkringan;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

class MasterDataIntegrationTest extends TestSupport {

    @Test
    void menuMemakaiKodeSebagaiKunciDanUntungPerPorsiDihitung() throws Exception {
        kirim(get("/api/menu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[1].kodeMenu", is("MN-002")))
                .andExpect(jsonPath("$[1].untungPerPorsi", is(1000.0)));
        kirim(get("/api/menu/kode-berikutnya")).andExpect(jsonPath("$.kodeMenu", is("MN-003")));

        kirim(post("/api/menu"), """
                {"kodeMenu":"mn-003","namaKategori":"Sate & Lauk","namaMenu":"Bacem","hargaBeli":1500,"hargaJual":2000,"gambar":"bacem"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.kodeMenu", is("MN-003")))
                .andExpect(jsonPath("$.gambar", is("bacem")));

        // Nama kembar & harga jual < harga beli ditolak
        kirim(post("/api/menu"), """
                {"kodeMenu":"MN-004","namaKategori":"Sate & Lauk","namaMenu":"bacem","hargaBeli":1500,"hargaJual":2000}
                """).andExpect(status().isConflict());
        kirim(post("/api/menu"), """
                {"kodeMenu":"MN-004","namaKategori":"Sate & Lauk","namaMenu":"Tempe","hargaBeli":2500,"hargaJual":2000}
                """).andExpect(status().isBadRequest());

        kirim(put("/api/menu/MN-003"), """
                {"kodeMenu":"MN-003","namaKategori":"Sate & Lauk","namaMenu":"Bacem Tahu","hargaBeli":1500,"hargaJual":2500,"gambar":"aneh"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.untungPerPorsi", is(1000.0)))
                .andExpect(jsonPath("$.gambar", is("lainnya")));

        kirim(delete("/api/menu/MN-003")).andExpect(status().isNoContent());
        kirim(get("/api/menu/MN-003")).andExpect(status().isNotFound());

        // Menu yang sudah pernah dijual tidak bisa dihapus.
        kirim(put("/api/harian"), catatan("2026-12-01", 5, 5, 0, 0, 0, 0, 0, 0)).andExpect(status().isOk());
        kirim(delete("/api/menu/MN-001")).andExpect(status().isConflict());
    }

    @Test
    void adminMemakaiUsernameSebagaiKunci() throws Exception {
        kirim(post("/api/admin"), """
                {"username":"Bayu","namaLengkap":"Bayu Penjaga","password":"bayu1234"}
                """).andExpect(status().isCreated()).andExpect(jsonPath("$.username", is("bayu")));
        kirim(post("/api/admin"), """
                {"username":"bayu","namaLengkap":"Bayu Lain","password":"bayu1234"}
                """).andExpect(status().isConflict());
        kirim(put("/api/admin/bayu"), """
                {"username":"bayu","namaLengkap":"Bayu Santoso","password":""}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.namaLengkap", is("Bayu Santoso")));
        kirim(delete("/api/admin/admin")).andExpect(status().isConflict());
        kirim(delete("/api/admin/bayu")).andExpect(status().isNoContent());
    }

    @Test
    void cabangBisaDitambahDiubahDanDihapus() throws Exception {
        kirim(get("/api/cabang"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].kodeCabang", is("ARP")))
                .andExpect(jsonPath("$[0].upahHarian", is(50000.0)));

        kirim(post("/api/cabang"), """
                {"kodeCabang":"BSD","namaCabang":"Cabang BSD","alamat":"BSD, Tangerang Selatan","upahHarian":55000}
                """).andExpect(status().isCreated());
        kirim(post("/api/cabang"), """
                {"kodeCabang":"BSD","namaCabang":"Cabang BSD 2","alamat":"BSD","upahHarian":55000}
                """).andExpect(status().isConflict());
        kirim(post("/api/cabang"), """
                {"kodeCabang":"terlalupanjang","namaCabang":"X","alamat":"X","upahHarian":1}
                """).andExpect(status().isBadRequest());

        kirim(put("/api/cabang/bsd"), """
                {"kodeCabang":"BSD","namaCabang":"Cabang BSD Raya","alamat":"BSD","upahHarian":60000}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.upahHarian", is(60000.0)));

        kirim(delete("/api/cabang/BSD")).andExpect(status().isNoContent());
        kirim(delete("/api/cabang/ARP")).andExpect(status().isConflict());
    }

    @Test
    void kategoriYangMasihDipakaiTidakBisaDihapus() throws Exception {
        kirim(delete("/api/kategori/Nasi")).andExpect(status().isConflict());
    }

    @Test
    void kategoriPakaiNamaSebagaiKunci() throws Exception {
        kirim(get("/api/kategori"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].namaKategori", is("Nasi")))
                .andExpect(jsonPath("$[0].idKategori").doesNotExist());

        kirim(post("/api/kategori"), """
                {"namaKategori":"nasi"}
                """).andExpect(status().isConflict());
        kirim(post("/api/kategori"), """
                {"namaKategori":"Minuman"}
                """).andExpect(status().isCreated());
        kirim(delete("/api/kategori/Minuman")).andExpect(status().isNoContent());

        // Ganti nama: menu yang memakai kategori itu ikut berubah (ON UPDATE CASCADE)
        kirim(put("/api/kategori/{nama}", "Sate & Lauk"), """
                {"namaKategori":"Lauk"}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.namaKategori", is("Lauk")));
        kirim(get("/api/menu/MN-002")).andExpect(jsonPath("$.namaKategori", is("Lauk")));

        // Menu dengan kategori yang tidak ada ditolak
        kirim(post("/api/menu"), """
                {"kodeMenu":"MN-009","namaKategori":"Tidak Ada","namaMenu":"Es Teh","hargaBeli":1000,"hargaJual":2000}
                """).andExpect(status().isBadRequest());
    }
}
