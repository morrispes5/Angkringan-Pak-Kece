package com.budiluhur.angkringan.repository;

import com.budiluhur.angkringan.model.Admin;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class AdminRepository {

    private static final String BASE_SELECT = """
            SELECT a.username, a.nama_lengkap, a.dibuat_pada,
                   (SELECT COUNT(*) FROM penjualan pj WHERE pj.username = a.username) AS jumlah_catatan
            FROM admin a
            """;

    private static final RowMapper<Admin> ROW_MAPPER = (rs, rowNum) -> {
        Timestamp dibuat = rs.getTimestamp("dibuat_pada");
        return new Admin(
                rs.getString("username"),
                rs.getString("nama_lengkap"),
                dibuat == null ? null : dibuat.toLocalDateTime(),
                rs.getInt("jumlah_catatan")
        );
    };

    private final JdbcTemplate jdbc;

    public AdminRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Admin> findAll() {
        return jdbc.query(BASE_SELECT + " ORDER BY a.dibuat_pada ASC, a.username ASC", ROW_MAPPER);
    }

    public Optional<Admin> findByUsername(String username) {
        return jdbc.query(BASE_SELECT + " WHERE a.username = ?", ROW_MAPPER, username).stream().findFirst();
    }

    public boolean exists(String username) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM admin WHERE username = ?", Integer.class, username);
        return count != null && count > 0;
    }

    /** Ambil username asli & hash password untuk proses login (username tidak peka huruf besar/kecil). */
    public Optional<Credential> findCredential(String username) {
        return jdbc.query(
                "SELECT username, password_hash FROM admin WHERE LOWER(username) = LOWER(?)",
                (rs, rowNum) -> new Credential(rs.getString("username"), rs.getString("password_hash")),
                username
        ).stream().findFirst();
    }

    public void insert(String username, String namaLengkap, String passwordHash) {
        jdbc.update("INSERT INTO admin (username, nama_lengkap, password_hash) VALUES (?, ?, ?)",
                username, namaLengkap, passwordHash);
    }

    public void updateNama(String username, String namaLengkap) {
        jdbc.update("UPDATE admin SET nama_lengkap = ? WHERE username = ?", namaLengkap, username);
    }

    public void updatePassword(String username, String passwordHash) {
        jdbc.update("UPDATE admin SET password_hash = ? WHERE username = ?", passwordHash, username);
    }

    public void delete(String username) {
        jdbc.update("DELETE FROM admin WHERE username = ?", username);
    }

    public record Credential(String username, String passwordHash) {
    }
}
