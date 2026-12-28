package com.budiluhur.angkringan.controller;

import static com.budiluhur.angkringan.controller.HarianController.HEADER_CABANG;

import com.budiluhur.angkringan.dto.AnalisisBulan;
import com.budiluhur.angkringan.dto.AnalisisTahun;
import com.budiluhur.angkringan.service.AnalisisService;
import com.budiluhur.angkringan.service.CabangService;
import com.budiluhur.angkringan.service.ExcelExportService;
import java.util.Locale;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Tab Analisis: untung per bulan dalam setahun, lalu rincian hari per hari dalam satu bulan. */
@RestController
@RequestMapping("/api/analisis")
public class AnalisisController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final AnalisisService analisisService;
    private final CabangService cabangService;
    private final ExcelExportService excelExportService;

    public AnalisisController(AnalisisService analisisService, CabangService cabangService,
                              ExcelExportService excelExportService) {
        this.analisisService = analisisService;
        this.cabangService = cabangService;
        this.excelExportService = excelExportService;
    }

    @GetMapping
    public AnalisisTahun tahun(@RequestHeader(value = HEADER_CABANG, required = false) String header,
                               @RequestParam(required = false) String kodeCabang,
                               @RequestParam(required = false) Integer tahun) {
        return analisisService.tahun(cabangService.aktif(kodeCabang != null ? kodeCabang : header), tahun);
    }

    @GetMapping("/bulan")
    public AnalisisBulan bulan(@RequestHeader(value = HEADER_CABANG, required = false) String header,
                               @RequestParam(required = false) String kodeCabang,
                               @RequestParam(required = false) String bulan) {
        return analisisService.bulan(cabangService.aktif(kodeCabang != null ? kodeCabang : header),
                AnalisisService.bulan(bulan));
    }

    @GetMapping("/excel")
    public ResponseEntity<byte[]> excel(@RequestHeader(value = HEADER_CABANG, required = false) String header,
                                        @RequestParam(required = false) String kodeCabang,
                                        @RequestParam(required = false) String bulan) {
        AnalisisBulan data = analisisService.bulan(cabangService.aktif(kodeCabang != null ? kodeCabang : header),
                AnalisisService.bulan(bulan));
        String nama = "analisis-" + data.cabang().kodeCabang().toLowerCase(Locale.ROOT) + "-" + data.bulan() + ".xlsx";
        return ResponseEntity.ok()
                .contentType(XLSX)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nama).build().toString())
                .body(excelExportService.analisisBulan(data));
    }
}
