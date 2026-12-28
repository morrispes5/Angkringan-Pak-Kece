package com.budiluhur.angkringan.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Data tambah/ubah admin. Saat mengubah admin, password boleh dikosongkan
 * agar password lama tetap dipakai.
 */
public record AdminRequest(
        @NotBlank(message = "Username wajib diisi")
        @Size(min = 3, max = 50, message = "Username 3 sampai 50 karakter")
        @Pattern(regexp = "^[A-Za-z0-9._]+$", message = "Username hanya boleh huruf, angka, titik, dan garis bawah")
        String username,

        @NotBlank(message = "Nama lengkap wajib diisi")
        @Size(max = 100, message = "Nama lengkap maksimal 100 karakter")
        String namaLengkap,

        @Size(max = 100, message = "Password maksimal 100 karakter")
        String password
) {
}
