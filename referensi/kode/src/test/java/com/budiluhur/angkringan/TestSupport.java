package com.budiluhur.angkringan;

import com.budiluhur.angkringan.auth.AuthInterceptor;
import com.budiluhur.angkringan.auth.PasswordHasher;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Dasar semua integration test: database H2 dikosongkan sebelum tiap test, lalu diisi
 * cabang ARP (Arya Putra), 2 menu sesuai Excel (Nasi 3.000/4.000, Sate 2.000/3.000),
 * dan admin "admin" (password: rahasia123) yang sudah login lewat session.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class TestSupport {

    static final String PASSWORD_TEST = "rahasia123";

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected JdbcTemplate jdbc;

    @Autowired
    protected PasswordHasher passwordHasher;

    protected MockHttpSession session;

    @BeforeEach
    void resetDatabaseDanLogin() {
        for (String tabel : new String[]{"pengeluaran", "detail_retur", "retur", "detail_penjualan", "penjualan",
                "detail_pembelian", "pembelian", "menu", "kategori_menu", "admin", "pengaturan", "cabang"}) {
            jdbc.execute("DELETE FROM " + tabel);
        }
        jdbc.update("INSERT INTO cabang (kode_cabang, nama_cabang, alamat) VALUES ('ARP', 'Cabang Arya Putra', "
                + "'Jl. Arya Putra, Pamulang, Kota Tangerang Selatan')");
        jdbc.update("INSERT INTO pengaturan (kode_cabang, upah_harian) VALUES ('ARP', 50000)");
        jdbc.update("INSERT INTO admin (username, nama_lengkap, password_hash) VALUES (?, ?, ?)",
                "admin", "Admin Demo", passwordHasher.hash(PASSWORD_TEST));
        jdbc.update("INSERT INTO kategori_menu (nama_kategori) VALUES ('Nasi'), ('Sate & Lauk')");
        jdbc.update("INSERT INTO menu (kode_menu, nama_kategori, nama_menu, harga_beli, harga_jual, gambar) VALUES "
                + "('MN-001', 'Nasi', 'Nasi', 3000, 4000, 'nasi'), ('MN-002', 'Sate & Lauk', 'Sate', 2000, 3000, 'sate')");
        session = new MockHttpSession();
        session.setAttribute(AuthInterceptor.SESSION_USERNAME, "admin");
    }

    /** Request JSON dengan session admin yang sudah login. */
    protected ResultActions kirim(MockHttpServletRequestBuilder builder, String json) throws Exception {
        builder.session(session);
        if (json != null) {
            builder.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        return mockMvc.perform(builder);
    }

    protected ResultActions kirim(MockHttpServletRequestBuilder builder) throws Exception {
        return kirim(builder, null);
    }


    /** JSON catatan harian: nasi & sate (bawa, laku), uang masuk, upah, pengeluaran lain. */
    protected static String catatan(String tanggal, int nasiBawa, int nasiLaku, int sateBawa, int sateLaku,
                                    int qris, int tunai, int upah, int lain) {
        return """
                {"tanggal":"%s","items":[
                  {"kodeMenu":"MN-001","bawa":%d,"laku":%d},
                  {"kodeMenu":"MN-002","bawa":%d,"laku":%d}],
                 "uangQris":%d,"uangTunai":%d,"upahHarian":%d,"pengeluaranLain":%d,"keteranganLain":"Beli areng"}
                """.formatted(tanggal, nasiBawa, nasiLaku, sateBawa, sateLaku, qris, tunai, upah, lain);
    }
}
