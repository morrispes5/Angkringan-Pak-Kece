package com.budiluhur.angkringan.repository;

import com.budiluhur.angkringan.model.Cabang;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class CabangRepository {

    private static final String BASE_SELECT = """
            SELECT c.kode_cabang, c.nama_cabang, c.alamat,
                   COALESCE(p.upah_harian, 0) AS upah_harian,
                   (SELECT COUNT(*) FROM penjualan pj WHERE pj.kode_cabang = c.kode_cabang) AS jumlah_hari
            FROM cabang c
            LEFT JOIN pengaturan p ON p.kode_cabang = c.kode_cabang
            """;

    private static final RowMapper<Cabang> ROW_MAPPER = (rs, rowNum) -> new Cabang(
            rs.getString("kode_cabang"),
            rs.getString("nama_cabang"),
            rs.getString("alamat"),
            rs.getBigDecimal("upah_harian"),
            rs.getInt("jumlah_hari")
    );

    private final JdbcTemplate jdbc;

    public CabangRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Cabang> findAll() {
        return jdbc.query(BASE_SELECT + " ORDER BY c.kode_cabang = 'ARP' DESC, c.nama_cabang ASC", ROW_MAPPER);
    }

    public Optional<Cabang> findByKode(String kode) {
        return jdbc.query(BASE_SELECT + " WHERE c.kode_cabang = ?", ROW_MAPPER, kode).stream().findFirst();
    }

    public boolean namaDipakai(String nama, String kecualiKode) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM cabang WHERE LOWER(nama_cabang) = LOWER(?) AND kode_cabang <> ?",
                Integer.class, nama, kecualiKode == null ? "" : kecualiKode);
        return count != null && count > 0;
    }

    public int jumlahTransaksi(String kode) {
        Integer count = jdbc.queryForObject("""
                SELECT (SELECT COUNT(*) FROM pembelian WHERE kode_cabang = ?)
                     + (SELECT COUNT(*) FROM penjualan WHERE kode_cabang = ?)
                     + (SELECT COUNT(*) FROM retur WHERE kode_cabang = ?)
                     + (SELECT COUNT(*) FROM pengeluaran WHERE kode_cabang = ?)
                """, Integer.class, kode, kode, kode, kode);
        return count == null ? 0 : count;
    }

    public void insert(String kode, String nama, String alamat, BigDecimal upahHarian) {
        jdbc.update("INSERT INTO cabang (kode_cabang, nama_cabang, alamat) VALUES (?, ?, ?)", kode, nama, alamat);
        jdbc.update("INSERT INTO pengaturan (kode_cabang, upah_harian) VALUES (?, ?)", kode, upahHarian);
    }

    public void update(String kode, String nama, String alamat, BigDecimal upahHarian) {
        jdbc.update("UPDATE cabang SET nama_cabang = ?, alamat = ? WHERE kode_cabang = ?", nama, alamat, kode);
        int updated = jdbc.update("UPDATE pengaturan SET upah_harian = ? WHERE kode_cabang = ?", upahHarian, kode);
        if (updated == 0) {
            jdbc.update("INSERT INTO pengaturan (kode_cabang, upah_harian) VALUES (?, ?)", kode, upahHarian);
        }
    }

    public void delete(String kode) {
        jdbc.update("DELETE FROM pengaturan WHERE kode_cabang = ?", kode);
        jdbc.update("DELETE FROM cabang WHERE kode_cabang = ?", kode);
    }
}
