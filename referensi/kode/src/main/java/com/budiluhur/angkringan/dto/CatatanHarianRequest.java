package com.budiluhur.angkringan.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Isi form "Catat Harian": per menu berapa yang dibawa dan berapa yang laku.
 * Sisa (dibalikin ke pusat) dihitung otomatis = bawa - laku.
 * Uang masuk dan pengeluaran boleh dikosongkan (dianggap 0).
 */
public record CatatanHarianRequest(
        @NotNull(message = "Tanggal wajib diisi")
        LocalDate tanggal,

        @NotEmpty(message = "Isi minimal satu menu")
        @Valid
        List<Item> items,

        @DecimalMin(value = "0", message = "Uang QRIS tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Format uang QRIS tidak valid")
        BigDecimal uangQris,

        @DecimalMin(value = "0", message = "Uang tunai tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Format uang tunai tidak valid")
        BigDecimal uangTunai,

        @DecimalMin(value = "0", message = "Upah harian tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Format upah harian tidak valid")
        BigDecimal upahHarian,

        @DecimalMin(value = "0", message = "Pengeluaran lain tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Format pengeluaran lain tidak valid")
        BigDecimal pengeluaranLain,

        @Size(max = 100, message = "Keterangan maksimal 100 karakter")
        String keteranganLain
) {

    public record Item(
            @NotBlank(message = "Kode menu wajib diisi")
            String kodeMenu,

            @NotNull(message = "Jumlah bawa wajib diisi")
            @Min(value = 0, message = "Jumlah bawa tidak boleh negatif")
            @Max(value = 100000, message = "Jumlah bawa terlalu besar")
            Integer bawa,

            @NotNull(message = "Jumlah laku wajib diisi")
            @Min(value = 0, message = "Jumlah laku tidak boleh negatif")
            @Max(value = 100000, message = "Jumlah laku terlalu besar")
            Integer laku
    ) {
    }
}
