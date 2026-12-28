package com.budiluhur.angkringan.repository;

import com.budiluhur.angkringan.model.Menu;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class MenuRepository {

    private static final String BASE_SELECT = """
            SELECT m.kode_menu, m.nama_kategori, m.nama_menu, m.harga_beli, m.harga_jual, m.gambar,
                   (SELECT COUNT(*) FROM detail_pembelian d WHERE d.kode_menu = m.kode_menu) AS dipakai
            FROM menu m
            """;

    private static final RowMapper<Menu> ROW_MAPPER = (rs, rowNum) -> {
        BigDecimal beli = rs.getBigDecimal("harga_beli");
        BigDecimal jual = rs.getBigDecimal("harga_jual");
        return new Menu(
                rs.getString("kode_menu"),
                rs.getString("nama_kategori"),
                rs.getString("nama_menu"),
                beli,
                jual,
                jual.subtract(beli),
                rs.getString("gambar"),
                rs.getInt("dipakai") > 0
        );
    };

    private final JdbcTemplate jdbc;

    public MenuRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Menu> findAll() {
        return jdbc.query(BASE_SELECT + " ORDER BY m.kode_menu ASC", ROW_MAPPER);
    }

    public Optional<Menu> findByKode(String kode) {
        return jdbc.query(BASE_SELECT + " WHERE m.kode_menu = ?", ROW_MAPPER, kode).stream().findFirst();
    }

    public boolean namaDipakai(String nama, String kecualiKode) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM menu WHERE LOWER(nama_menu) = LOWER(?) AND kode_menu <> ?",
                Integer.class, nama, kecualiKode == null ? "" : kecualiKode);
        return count != null && count > 0;
    }

    public List<String> semuaKode() {
        return jdbc.queryForList("SELECT kode_menu FROM menu", String.class);
    }

    public void insert(String kode, String kategori, String nama, BigDecimal hargaBeli, BigDecimal hargaJual, String gambar) {
        jdbc.update("""
                INSERT INTO menu (kode_menu, nama_kategori, nama_menu, harga_beli, harga_jual, gambar)
                VALUES (?, ?, ?, ?, ?, ?)
                """, kode, kategori, nama, hargaBeli, hargaJual, gambar);
    }

    public void update(String kode, String kategori, String nama, BigDecimal hargaBeli, BigDecimal hargaJual, String gambar) {
        jdbc.update("""
                UPDATE menu SET nama_kategori = ?, nama_menu = ?, harga_beli = ?, harga_jual = ?, gambar = ?
                WHERE kode_menu = ?
                """, kategori, nama, hargaBeli, hargaJual, gambar, kode);
    }

    public void delete(String kode) {
        jdbc.update("DELETE FROM menu WHERE kode_menu = ?", kode);
    }
}
