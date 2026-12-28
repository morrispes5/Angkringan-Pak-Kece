package com.budiluhur.angkringan.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record MenuRequest(
        @NotBlank(message = "Kode menu wajib diisi")
        @Size(max = 20, message = "Kode menu maksimal 20 karakter")
        @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Kode menu hanya huruf, angka, dan tanda minus")
        String kodeMenu,

        @NotBlank(message = "Kategori wajib dipilih")
        @Size(max = 50, message = "Kategori tidak valid")
        String namaKategori,

        @NotBlank(message = "Nama menu wajib diisi")
        @Size(max = 100, message = "Nama menu maksimal 100 karakter")
        String namaMenu,

        @NotNull(message = "Harga beli wajib diisi")
        @DecimalMin(value = "0", message = "Harga beli tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Format harga beli tidak valid")
        BigDecimal hargaBeli,

        @NotNull(message = "Harga jual wajib diisi")
        @DecimalMin(value = "0", message = "Harga jual tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Format harga jual tidak valid")
        BigDecimal hargaJual,

        @Size(max = 20, message = "Gambar tidak valid")
        String gambar
) {
}
