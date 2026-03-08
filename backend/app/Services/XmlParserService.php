<?php

namespace App\Services;

class XmlParserService
{
    public string $maCSKCB = '';
    public ?int $namQT = null;
    public ?int $thangQT = null;

    // XML1: XML field name → DB column name
    private const XML1_FIELD_MAP = [
        'MA_LK' => 'MA_LK',
        'STT' => 'STT',
        'MA_BN' => 'MA_BN',
        'HO_TEN' => 'HO_TEN',
        'SO_CCCD' => 'SO_CCCD',
        'NGAY_SINH' => 'NGAY_SINH',
        'GIOI_TINH' => 'GIOI_TINH',
        'NHOM_MAU' => 'NHOM_MAU',
        'MA_QUOCTICH' => 'MA_QUOCTICH',
        'MA_DANTOC' => 'MA_DANTOC',
        'MA_NGHE_NGHIEP' => 'MA_NGHE_NGHIEP',
        'DIA_CHI' => 'DIA_CHI',
        'MATINH_CU_TRU' => 'MATINH_CU_TRU',
        'MAHUYEN_CU_TRU' => 'MAHUYEN_CU_TRU',
        'MAXA_CU_TRU' => 'MAXA_CU_TRU',
        'DIEN_THOAI' => 'DIEN_THOAI',
        // Mapped fields (XML name differs from DB column)
        'MA_THE' => 'MA_THE_BHYT',
        'MA_DKBD' => 'MA_DKBD',
        'GT_THE_TU' => 'GT_THE_TU',
        'GT_THE_DEN' => 'GT_THE_DEN',
        'MIEN_CUNG_CT' => 'NGAY_MIEN_CCT',
        'MA_LYDO_VVIEN' => 'LY_DO_VV',
        'LY_DO_VNT' => 'LY_DO_VNT',
        'MA_LY_DO_VNT' => 'MA_LY_DO_VNT',
        'CHAN_DOAN_VAO' => 'CHAN_DOAN_VAO',
        'TEN_BENH' => 'CHAN_DOAN_RV',
        'MA_BENH' => 'MA_BENH_CHINH',
        'MA_BENHKHAC' => 'MA_BENH_KT',
        'MA_BENH_YHCT' => 'MA_BENH_YHCT',
        'MA_PTTT_QT' => 'MA_PTTT_QT',
        'MA_DOITUONG_KCB' => 'MA_DOITUONG_KCB',
        'MA_NOI_CHUYEN' => 'MA_NOI_DI',
        'MA_NOI_DEN' => 'MA_NOI_DEN',
        'MA_TAI_NAN' => 'MA_TAI_NAN',
        'NGAY_VAO' => 'NGAY_VAO',
        'NGAY_VAO_NOI_TRU' => 'NGAY_VAO_NOI_TRU',
        'NGAY_RA' => 'NGAY_RA',
        'GIAY_CHUYEN_TUYEN' => 'GIAY_CHUYEN_TUYEN',
        'SO_NGAY_DTRI' => 'SO_NGAY_DTRI',
        'PP_DIEU_TRI' => 'PP_DIEU_TRI',
        'KET_QUA_DTRI' => 'KET_QUA_DTRI',
        'TINH_TRANG_RV' => 'MA_LOAI_RV',
        'GHI_CHU' => 'GHI_CHU',
        'NGAY_TTOAN' => 'NGAY_TTOAN',
        'T_THUOC' => 'T_THUOC',
        'T_VTYT' => 'T_VTYT',
        'T_TONGCHI' => 'T_TONGCHI_BV',
        'T_TONGCHI_BH' => 'T_TONGCHI_BH',
        'T_BNTT' => 'T_BNTT',
        'T_BNCCT' => 'T_BNCCT',
        'T_BHTT' => 'T_BHTT',
        'T_NGUONKHAC' => 'T_NGUONKHAC',
        'T_NGOAIDS' => 'T_BHTT_GDV',
        'NAM_QT' => 'NAM_QT',
        'THANG_QT' => 'THANG_QT',
        'MA_LOAI_KCB' => 'MA_LOAI_KCB',
        'MA_KHOA' => 'MA_KHOA',
        'MA_CSKCB' => 'MA_CSKCB',
        'MA_KHUVUC' => 'MA_KHUVUC',
        'CAN_NANG' => 'CAN_NANG',
        'CAN_NANG_CON' => 'CAN_NANG_CON',
        'NAM_NAM_LIEN_TUC' => 'NAM_NAM_LIEN_TUC',
        'NGAY_TAI_KHAM' => 'NGAY_TAI_KHAM',
        'MA_HSBA' => 'MA_HSBA',
        'MA_TTDV' => 'MA_TTDV',
        'DU_PHONG' => 'DU_PHONG',
    ];

    // XML2: XML field name → DB column name
    private const XML2_FIELD_MAP = [
        'MA_LK' => 'MA_LK',
        'STT' => 'STT',
        'MA_THUOC' => 'MA_THUOC',
        'MA_PP_CHEBIEN' => 'MA_PP_CHEBIEN',
        'MA_CSKCB_THUOC' => 'MA_CSKCB_THUOC',
        'MA_NHOM' => 'MA_NHOM',
        'TEN_THUOC' => 'TEN_THUOC',
        'DON_VI_TINH' => 'DON_VI_TINH',
        'HAM_LUONG' => 'HAM_LUONG',
        'DUONG_DUNG' => 'DUONG_DUNG',
        'DANG_BAO_CHE' => 'DANG_BAO_CHE',
        'LIEU_DUNG' => 'LIEU_DUNG',
        'CACH_DUNG' => 'CACH_DUNG',
        'SO_DANG_KY' => 'SO_DANG_KY',
        'TT_THAU' => 'TT_THAU',
        'PHAM_VI' => 'PHAM_VI',
        'TYLE_TT' => 'TYLE_TT_BH',
        'SO_LUONG' => 'SO_LUONG',
        'DON_GIA' => 'DON_GIA',
        'THANH_TIEN' => 'THANH_TIEN_BV',
        'THANH_TIEN_BH' => 'THANH_TIEN_BH',
        'T_NGUONKHAC_NSNN' => 'T_NGUONKHAC_NSNN',
        'T_NGUONKHAC_VTNN' => 'T_NGUONKHAC_VTNN',
        'T_NGUONKHAC_VTTN' => 'T_NGUONKHAC_VTTN',
        'T_NGUONKHAC_CL' => 'T_NGUONKHAC_CL',
        'T_NGUONKHAC' => 'T_NGUONKHAC',
        'MUC_HUONG' => 'MUC_HUONG',
        'T_BNTT' => 'T_BNTT',
        'T_BNCCT' => 'T_BNCCT',
        'T_BHTT' => 'T_BHTT',
        'MA_KHOA' => 'MA_KHOA',
        'MA_BAC_SI' => 'MA_BAC_SI',
        'MA_DICH_VU' => 'MA_DICH_VU',
        'MA_BENH' => 'DU_PHONG', // MA_BENH in XML2 → store in DU_PHONG as extra info
        'NGAY_YL' => 'NGAY_YL',
        'NGAY_TH_YL' => 'NGAY_TH_YL',
        'MA_PTTT' => 'MA_PTTT',
        'NGUON_CTRA' => 'NGUON_CTRA',
        'VET_THUONG_TP' => 'VET_THUONG_TP',
        'DU_PHONG' => 'DU_PHONG',
    ];

    // XML3: XML field name → DB column name
    private const XML3_FIELD_MAP = [
        'MA_LK' => 'MA_LK',
        'STT' => 'STT',
        'MA_DICH_VU' => 'MA_DICH_VU',
        'MA_PTTT_QT' => 'MA_PTTT_QT',
        'MA_VAT_TU' => 'MA_VAT_TU',
        'MA_NHOM' => 'MA_NHOM',
        'GOI_VTYT' => 'GOI_VTYT',
        'TEN_VAT_TU' => 'TEN_VAT_TU',
        'TEN_DICH_VU' => 'TEN_DICH_VU',
        'MA_XANG_DAU' => 'MA_XANG_DAU',
        'DON_VI_TINH' => 'DON_VI_TINH',
        'PHAM_VI' => 'PHAM_VI',
        'SO_LUONG' => 'SO_LUONG',
        'DON_GIA' => 'DON_GIA_BV',
        'DON_GIA_BH' => 'DON_GIA_BH',
        'TT_THAU' => 'TT_THAU',
        'TYLE_TT' => 'TYLE_TT_DV',
        'TYLE_TT_BH' => 'TYLE_TT_BH',
        'THANH_TIEN' => 'THANH_TIEN_BV',
        'THANH_TIEN_BH' => 'THANH_TIEN_BH',
        'T_TRANTT' => 'T_TRANTT',
        'MUC_HUONG' => 'MUC_HUONG',
        'T_NGUONKHAC_NSNN' => 'T_NGUONKHAC_NSNN',
        'T_NGUONKHAC_VTNN' => 'T_NGUONKHAC_VTNN',
        'T_NGUONKHAC_VTTN' => 'T_NGUONKHAC_VTTN',
        'T_NGUONKHAC_CL' => 'T_NGUONKHAC_CL',
        'T_NGUONKHAC' => 'T_NGUONKHAC',
        'T_BNTT' => 'T_BNTT',
        'T_BNCCT' => 'T_BNCCT',
        'T_BHTT' => 'T_BHTT',
        'MA_KHOA' => 'MA_KHOA',
        'MA_GIUONG' => 'MA_GIUONG',
        'MA_BAC_SI' => 'MA_BAC_SI',
        'NGUOI_THUC_HIEN' => 'NGUOI_THUC_HIEN',
        'MA_BENH' => 'MA_BENH',
        'MA_BENH_YHCT' => 'MA_BENH_YHCT',
        'NGAY_YL' => 'NGAY_YL',
        'NGAY_TH_YL' => 'NGAY_TH_YL',
        'NGAY_KQ' => 'NGAY_KQ',
        'MA_PTTT' => 'MA_PTTT',
        'VET_THUONG_TP' => 'VET_THUONG_TP',
        'PP_VO_CAM' => 'PP_VO_CAM',
        'VI_TRI_TH_DVKT' => 'VI_TRI_TH_DVKT',
        'MA_MAY' => 'MA_MAY',
        'MA_HIEU_SP' => 'MA_HIEU_SP',
        'TAI_SU_DUNG' => 'TAI_SU_DUNG',
        'DU_PHONG' => 'DU_PHONG',
    ];

    /**
     * Parse VNPT medical XML content (GIAMDINHHS format).
     *
     * Structure:
     * <GIAMDINHHS>
     *   <THONGTINDONVI><MACSKCB>93007</MACSKCB></THONGTINDONVI>
     *   <THONGTINHOSO>
     *     <DANHSACHHOSO>
     *       <HOSO>
     *         <FILEHOSO>
     *           <LOAIHOSO>XML1</LOAIHOSO>
     *           <NOIDUNGFILE>base64 encoded XML</NOIDUNGFILE>
     *         </FILEHOSO>
     *       </HOSO>
     *     </DANHSACHHOSO>
     *   </THONGTINHOSO>
     * </GIAMDINHHS>
     */
    public function parse(string $xmlContent): array
    {
        $xmlContent = $this->normalizeEncoding($xmlContent);

        $xml = @simplexml_load_string($xmlContent);
        if ($xml === false) {
            throw new \RuntimeException('Invalid XML format');
        }

        $result = [
            'xml1' => [],
            'xml2' => [],
            'xml3' => [],
            'ma_cskcb' => '',
            'nam_qt' => null,
            'thang_qt' => null,
        ];

        // Parse THONGTINDONVI
        if (isset($xml->THONGTINDONVI)) {
            $this->parseThongTinDonVi($xml->THONGTINDONVI);
        }

        // Path: THONGTINHOSO → DANHSACHHOSO → HOSO
        $hoSoList = null;
        if (isset($xml->THONGTINHOSO->DANHSACHHOSO->HOSO)) {
            $hoSoList = $xml->THONGTINHOSO->DANHSACHHOSO->HOSO;
        } elseif (isset($xml->THONGTINHOSO->HOSO)) {
            $hoSoList = $xml->THONGTINHOSO->HOSO;
        } elseif (isset($xml->HOSO)) {
            $hoSoList = $xml->HOSO;
        }

        if ($hoSoList) {
            foreach ($hoSoList as $hoSo) {
                $this->parseHoSo($hoSo, $result);
            }
        }

        $result['ma_cskcb'] = $this->maCSKCB;
        $result['nam_qt'] = $this->namQT;
        $result['thang_qt'] = $this->thangQT;

        return $result;
    }

    private function parseThongTinDonVi($donVi): void
    {
        // Field is MACSKCB (no underscore) in actual XML
        $this->maCSKCB = (string) ($donVi->MACSKCB ?? $donVi->MA_CSKCB ?? '');
        $this->namQT = isset($donVi->NAM_QT) ? (int) $donVi->NAM_QT : null;
        $this->thangQT = isset($donVi->THANG_QT) ? (int) $donVi->THANG_QT : null;
    }

    private function parseHoSo($hoSo, array &$result): void
    {
        if (!isset($hoSo->FILEHOSO)) return;

        foreach ($hoSo->FILEHOSO as $fileHoSo) {
            $loai = strtoupper(trim((string) ($fileHoSo->LOAIHOSO ?? '')));
            $noiDung = (string) ($fileHoSo->NOIDUNGFILE ?? $fileHoSo->NOIDUNGHOSO ?? '');

            if (empty($noiDung)) continue;

            // Base64 decode
            $decoded = @base64_decode($noiDung, true);
            $content = $decoded !== false ? $decoded : $noiDung;

            // Parse the inner XML
            $innerXml = @simplexml_load_string($content);
            if ($innerXml === false) {
                // Try wrapping in root element
                $innerXml = @simplexml_load_string('<ROOT>' . $content . '</ROOT>');
                if ($innerXml === false) continue;
            }

            switch ($loai) {
                case 'XML1':
                case '1':
                    $this->parseXml1($innerXml, $result);
                    break;
                case 'XML2':
                case '2':
                    $this->parseXml2($innerXml, $result);
                    break;
                case 'XML3':
                case '3':
                    $this->parseXml3($innerXml, $result);
                    break;
            }
        }
    }

    public function parseXml1($xml, array &$result): void
    {
        // The decoded content is <TONG_HOP>...</TONG_HOP>
        // simplexml makes TONG_HOP the root, so fields are direct children
        $item = $xml;
        if (isset($xml->TONG_HOP)) {
            $item = $xml->TONG_HOP;
        }

        $record = [];
        foreach (self::XML1_FIELD_MAP as $xmlField => $dbField) {
            $value = isset($item->$xmlField) ? trim((string) $item->$xmlField) : null;
            $record[$dbField] = ($value === '' || $value === null) ? null : $value;
        }

        // Extract ma_cskcb and period info
        if (!empty($record['MA_CSKCB']) && empty($this->maCSKCB)) {
            $this->maCSKCB = $record['MA_CSKCB'];
        }
        if (!empty($record['NAM_QT']) && $this->namQT === null) {
            $this->namQT = (int) $record['NAM_QT'];
        }
        if (!empty($record['THANG_QT']) && $this->thangQT === null) {
            $this->thangQT = (int) $record['THANG_QT'];
        }

        $record['status'] = 'done';
        $result['xml1'][] = $record;
    }

    public function parseXml2($xml, array &$result): void
    {
        // Wrapper: <DSACH_CHI_TIET_THUOC>/<CHI_TIET_THUOC>
        $items = null;
        if (isset($xml->DSACH_CHI_TIET_THUOC->CHI_TIET_THUOC)) {
            $items = $xml->DSACH_CHI_TIET_THUOC->CHI_TIET_THUOC;
        } elseif (isset($xml->CHI_TIET_THUOC)) {
            $items = $xml->CHI_TIET_THUOC;
        }
        // Fallback: old format without underscore
        elseif (isset($xml->DSACH_CHITIET_THUOC->CHITIET_THUOC)) {
            $items = $xml->DSACH_CHITIET_THUOC->CHITIET_THUOC;
        }

        if (!$items) return;

        foreach ($items as $item) {
            $record = [];
            foreach (self::XML2_FIELD_MAP as $xmlField => $dbField) {
                $value = isset($item->$xmlField) ? trim((string) $item->$xmlField) : null;
                // Don't overwrite if dbField already set (handles duplicate mappings)
                if (!isset($record[$dbField]) || $record[$dbField] === null) {
                    $record[$dbField] = ($value === '' || $value === null) ? null : $value;
                }
            }

            $result['xml2'][] = $record;
        }
    }

    public function parseXml3($xml, array &$result): void
    {
        // Wrapper: <DSACH_CHI_TIET_DVKT>/<CHI_TIET_DVKT>
        $items = null;
        if (isset($xml->DSACH_CHI_TIET_DVKT->CHI_TIET_DVKT)) {
            $items = $xml->DSACH_CHI_TIET_DVKT->CHI_TIET_DVKT;
        } elseif (isset($xml->CHI_TIET_DVKT)) {
            $items = $xml->CHI_TIET_DVKT;
        }
        // Fallback: old format
        elseif (isset($xml->DSACH_CHITIET_DVKT->CHITIET_DVKT)) {
            $items = $xml->DSACH_CHITIET_DVKT->CHITIET_DVKT;
        }

        if (!$items) return;

        foreach ($items as $item) {
            $record = [];
            foreach (self::XML3_FIELD_MAP as $xmlField => $dbField) {
                $value = isset($item->$xmlField) ? trim((string) $item->$xmlField) : null;
                if (!isset($record[$dbField]) || $record[$dbField] === null) {
                    $record[$dbField] = ($value === '' || $value === null) ? null : $value;
                }
            }

            $result['xml3'][] = $record;
        }
    }

    private function normalizeEncoding(string $content): string
    {
        // Remove BOM if present
        $bom = pack('H*', 'EFBBBF');
        $content = preg_replace("/^$bom/", '', $content);

        // If XML declares encoding, let simplexml handle it
        if (preg_match('/encoding=["\']([^"\']+)["\']/i', $content, $matches)) {
            $encoding = strtoupper($matches[1]);
            if ($encoding !== 'UTF-8') {
                $content = mb_convert_encoding($content, 'UTF-8', $encoding);
                $content = preg_replace('/encoding=["\'][^"\']+["\']/i', 'encoding="UTF-8"', $content);
            }
        }

        return $content;
    }

    /**
     * Quick count of HOSO elements using XMLReader (streaming, low memory).
     */
    public function countHoSo(string $filePath): int
    {
        $this->stripBomFromFile($filePath);

        $reader = new \XMLReader();
        $reader->open($this->xmlReaderUri($filePath));
        $count = 0;
        while ($reader->read()) {
            if ($reader->nodeType === \XMLReader::ELEMENT && $reader->localName === 'HOSO') {
                $count++;
                $reader->next(); // skip children, move to next sibling
            }
        }
        $reader->close();
        return $count;
    }

    /**
     * Streaming parse using XMLReader. Processes one HOSO at a time.
     * Memory usage: ~few MB at any point (vs 500MB+ with simplexml_load_string).
     *
     * @param string $filePath Full path to XML file
     * @param callable $onHoSo Called with ($index, $hoSoResult) for each HOSO
     * @return array Meta info: ma_cskcb, nam_qt, thang_qt
     */
    public function parseFile(string $filePath, callable $onHoSo): array
    {
        $this->stripBomFromFile($filePath);

        $reader = new \XMLReader();
        $reader->open($this->xmlReaderUri($filePath));
        $index = 0;

        while ($reader->read()) {
            if ($reader->nodeType !== \XMLReader::ELEMENT) continue;

            // Parse THONGTINDONVI for metadata
            if ($reader->localName === 'THONGTINDONVI') {
                $outerXml = $reader->readOuterXml();
                $donVi = @simplexml_load_string($outerXml);
                if ($donVi !== false) {
                    $this->parseThongTinDonVi($donVi);
                }
                unset($outerXml, $donVi);
                continue;
            }

            // Stream each HOSO element
            if ($reader->localName === 'HOSO') {
                $outerXml = $reader->readOuterXml();
                $hoSoXml = @simplexml_load_string($outerXml);
                if ($hoSoXml !== false) {
                    $result = ['xml1' => [], 'xml2' => [], 'xml3' => []];
                    $this->parseHoSo($hoSoXml, $result);
                    $onHoSo($index, $result);
                    $index++;
                    unset($result);
                }
                unset($outerXml, $hoSoXml);
            }
        }

        $reader->close();

        return [
            'ma_cskcb' => $this->maCSKCB,
            'nam_qt' => $this->namQT,
            'thang_qt' => $this->thangQT,
        ];
    }

    /**
     * Strip BOM from file in-place if present (XMLReader doesn't handle BOM well).
     */
    private function stripBomFromFile(string $filePath): void
    {
        $handle = fopen($filePath, 'r');
        $bom = fread($handle, 3);
        fclose($handle);

        if ($bom === "\xEF\xBB\xBF") {
            $content = file_get_contents($filePath);
            file_put_contents($filePath, substr($content, 3));
        }
    }

    /**
     * Convert filesystem path to XMLReader-safe URI.
     * XMLReader uses libxml which interprets % as URL encoding.
     * Paths with literal % (e.g. %20 in directory names) must be double-encoded.
     */
    private function xmlReaderUri(string $filePath): string
    {
        if (str_contains($filePath, '%')) {
            return 'file://' . str_replace('%', '%25', $filePath);
        }
        return $filePath;
    }
}
