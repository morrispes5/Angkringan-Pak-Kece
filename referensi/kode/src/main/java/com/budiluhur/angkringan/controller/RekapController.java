package com.budiluhur.angkringan.controller;

import static com.budiluhur.angkringan.controller.HarianController.HEADER_CABANG;

import com.budiluhur.angkringan.dto.BerandaResponse;
import com.budiluhur.angkringan.dto.RekapResponse;
import com.budiluhur.angkringan.service.CabangService;
import com.budiluhur.angkringan.service.ExcelExportService;
import com.budiluhur.angkringan.service.RekapService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class RekapController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final RekapService rekapService;
    private final CabangService cabangService;
    private final ExcelExportService excelExportService;

    public RekapController(RekapService rekapService, CabangService cabangService,
                           ExcelExportService excelExportService) {
        this.rekapService = rekapService;
        this.cabangService = cabangService;
        this.excelExportService = excelExportService;
    }

    @GetMapping("/beranda")
    public BerandaResponse beranda(@RequestHeader(value = HEADER_CABANG, required = false) String cabang) {
        return rekapService.beranda(cabangService.aktif(cabang));
    }

    /** periode = harian | mingguan | bulanan | tahunan. dari/sampai boleh kosong (pakai rentang bawaan). */
    @GetMapping("/rekap")
    public RekapResponse rekap(@RequestHeader(value = HEADER_CABANG, required = false) String cabang,
                               @RequestParam(defaultValue = "harian") String periode,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dari,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate sampai) {
        return rekapService.rekap(cabangService.aktif(cabang), RekapService.periode(periode), dari, sampai);
    }

    @GetMapping("/rekap/excel")
    public ResponseEntity<byte[]> excel(@RequestHeader(value = HEADER_CABANG, required = false) String cabang,
                                        @RequestParam(required = false) String kodeCabang,
                                        @RequestParam(defaultValue = "harian") String periode,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dari,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate sampai) {
        RekapResponse r = rekapService.rekap(cabangService.aktif(kodeCabang != null ? kodeCabang : cabang),
                RekapService.periode(periode), dari, sampai);
        return ResponseEntity.ok()
                .contentType(XLSX)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(excelExportService.namaFile(r)).build().toString())
                .body(excelExportService.rekap(r));
    }
}
