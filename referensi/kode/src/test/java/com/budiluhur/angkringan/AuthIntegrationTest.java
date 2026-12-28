package com.budiluhur.angkringan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

class AuthIntegrationTest extends TestSupport {

    @Test
    void semuaTabelAdaDenganKunciAlamiDanHalamanDepanBisaDibuka() throws Exception {
        List<String> tables = jdbc.queryForList(
                "SELECT LOWER(table_name) FROM information_schema.tables WHERE LOWER(table_schema) = 'public'",
                String.class);
        assertThat(tables).contains("cabang", "pengaturan", "admin", "kategori_menu", "menu", "pembelian",
                "detail_pembelian", "penjualan", "detail_penjualan", "retur", "detail_retur", "pengeluaran");

        // Tidak ada lagi kolom id_admin, id_menu, id_pembelian, id_penjualan, id_retur.
        List<String> kolomId = jdbc.queryForList("""
                SELECT LOWER(column_name) FROM information_schema.columns
                WHERE LOWER(table_schema) = 'public' AND LOWER(column_name) IN
                ('id_admin', 'id_menu', 'id_pembelian', 'id_penjualan', 'id_retur', 'id_pengeluaran')
                """, String.class);
        assertThat(kolomId).isEmpty();

        mockMvc.perform(get("/index.html"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Angkringan Pak Kece")));
        mockMvc.perform(get("/tidak-ada.png")).andExpect(status().isNotFound());
    }

    @Test
    void apiDitolakTanpaLogin() throws Exception {
        mockMvc.perform(get("/api/menu"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.pesan", containsString("login")));
        mockMvc.perform(get("/api/beranda")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/harian")).andExpect(status().isUnauthorized());
    }

    @Test
    void loginSalahDitolakDanLoginBenarMembuatSesi() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"salah\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.pesan", is("Username atau password salah.")));

        MockHttpSession login = new MockHttpSession();
        MvcResult result = mockMvc.perform(post("/api/auth/login").session(login)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"ADMIN\",\"password\":\"" + PASSWORD_TEST + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username", is("admin")))
                .andExpect(jsonPath("$.namaLengkap", is("Admin Demo")))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();
        MockHttpSession sesi = (MockHttpSession) result.getRequest().getSession(false);

        mockMvc.perform(get("/api/auth/me").session(sesi))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username", is("admin")));

        mockMvc.perform(post("/api/auth/logout").session(sesi)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/auth/me").session(new MockHttpSession())).andExpect(status().isUnauthorized());
    }

    @Test
    void passwordTersimpanSebagaiHashBukanTeksAsli() {
        String hash = jdbc.queryForObject("SELECT password_hash FROM admin WHERE username = 'admin'", String.class);
        assertThat(hash).startsWith("pbkdf2_sha256$").doesNotContain(PASSWORD_TEST);
        assertThat(passwordHasher.matches(PASSWORD_TEST, hash)).isTrue();
        assertThat(passwordHasher.matches("salah", hash)).isFalse();
    }
}
