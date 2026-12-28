package com.budiluhur.angkringan.repository;

import com.budiluhur.angkringan.model.KategoriMenu;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** Tabel kategori_menu: primary key = nama_kategori. */
@Repository
public class KategoriMenuRepository {

    private static final RowMapper<KategoriMenu> ROW_MAPPER = (rs, rowNum) -> new KategoriMenu(
            rs.getString("nama_kategori")
    );

    private final JdbcTemplate jdbc;

    public KategoriMenuRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<KategoriMenu> findAll() {
        return jdbc.query("SELECT nama_kategori FROM kategori_menu ORDER BY nama_kategori ASC", ROW_MAPPER);
    }

    /** Cari tanpa membedakan huruf besar/kecil. */
    public Optional<KategoriMenu> findByNama(String nama) {
        return jdbc.query("SELECT nama_kategori FROM kategori_menu WHERE LOWER(nama_kategori) = LOWER(?)",
                ROW_MAPPER, nama).stream().findFirst();
    }

    /** Ada kategori lain (selain {@code kecuali}) yang namanya sama? */
    public boolean namaDipakai(String nama, String kecuali) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM kategori_menu WHERE LOWER(nama_kategori) = LOWER(?) AND nama_kategori <> ?",
                Integer.class, nama, kecuali == null ? "" : kecuali);
        return count != null && count > 0;
    }

    public int countUsedByMenu(String nama) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM menu WHERE nama_kategori = ?", Integer.class, nama);
        return count == null ? 0 : count;
    }

    public void insert(String nama) {
        jdbc.update("INSERT INTO kategori_menu (nama_kategori) VALUES (?)", nama);
    }

    /** Ganti nama. Kolom menu.nama_kategori ikut berubah lewat ON UPDATE CASCADE. */
    public void rename(String namaLama, String namaBaru) {
        jdbc.update("UPDATE kategori_menu SET nama_kategori = ? WHERE nama_kategori = ?", namaBaru, namaLama);
    }

    public void delete(String nama) {
        jdbc.update("DELETE FROM kategori_menu WHERE nama_kategori = ?", nama);
    }
}
