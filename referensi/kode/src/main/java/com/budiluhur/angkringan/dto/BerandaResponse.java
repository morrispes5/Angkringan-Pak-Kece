package com.budiluhur.angkringan.dto;

import com.budiluhur.angkringan.model.Cabang;
import java.time.LocalDate;
import java.util.List;

public record BerandaResponse(
        Cabang cabang,
        LocalDate tanggal,
        boolean hariIniDicatat,
        Ringkasan hariIni,
        Ringkasan mingguIni,
        Ringkasan bulanIni,
        Ringkasan tahunIni,
        List<RekapBaris> tujuhHari
) {
}
