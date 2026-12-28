package com.budiluhur.angkringan.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CabangRequest(
        @NotBlank(message = "Kode cabang wajib diisi")
        @Pattern(regexp = "^[A-Za-z0-9]{2,5}$", message = "Kode cabang 2 sampai 5 huruf/angka, contoh ARP")
        String kodeCabang,

        @NotBlank(message = "Nama cabang wajib diisi")
        @Size(max = 100, message = "Nama cabang maksimal 100 karakter")
        String namaCabang,

        @NotBlank(message = "Alamat wajib diisi")
        @Size(max = 255, message = "Alamat maksimal 255 karakter")
        String alamat,

        @NotNull(message = "Upah harian wajib diisi")
        @DecimalMin(value = "0", message = "Upah harian tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Format upah harian tidak valid")
        BigDecimal upahHarian
) {
}
