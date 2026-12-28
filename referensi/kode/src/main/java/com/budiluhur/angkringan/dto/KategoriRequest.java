package com.budiluhur.angkringan.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record KategoriRequest(
        @NotBlank(message = "Nama kategori wajib diisi")
        @Size(max = 50, message = "Nama kategori maksimal 50 karakter")
        @Pattern(regexp = "^[^/\\\\]*$", message = "Nama kategori tidak boleh memakai garis miring")
        String namaKategori
) {
}
