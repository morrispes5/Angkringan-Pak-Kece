package com.budiluhur.angkringan.dto;

import com.budiluhur.angkringan.model.Cabang;
import java.time.LocalDate;
import java.util.List;

public record RekapResponse(
        String periode,
        LocalDate dari,
        LocalDate sampai,
        Cabang cabang,
        List<RekapBaris> baris,
        Ringkasan total,
        List<ItemHarian> perMenu
) {
}
