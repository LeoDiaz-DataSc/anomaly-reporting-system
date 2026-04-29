<?php
require_once 'models/Report.php';
require_once 'utils/auth.php';
require_once 'utils/api_response.php';
require_once __DIR__ . '/../vendor/autoload.php'; // Carga el autoloader de Composer para PhpSpreadsheet

use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class ExportController {
    /**
     * Directorio de exportaciones (definido en config o por defecto)
     * @var string
     */
    private $exportDir;
    /**
     * Ruta pública base para descarga
     * @var string
     */
    private $exportPublicPath;

    private $db;
    private $conn;
    private $report;
    private $auth;
    
    public function __construct($db) {
        $this->db = $db;
        $this->conn = $db;
        $this->report = new Report($db);
        $this->auth = new Auth();
        // Configurar rutas de exportación (puedes mover a Config)
        $this->exportDir = dirname(__DIR__) . '/exports/';
        $this->exportPublicPath = '/cfeapirest/exports/';
    }
    
    /**
     * Exportar reportes a XLSX según filtros
     * @param string $start_date Fecha inicial (YYYY-MM-DD)
     * @param string $end_date Fecha final (YYYY-MM-DD)
     * @param string $status Estado del reporte
     */
    public function exportReportsToXlsx($start_date = null, $end_date = null, $status = null) {
        // Verificar autenticación (solo roles administrativos)
        $user_data = $this->auth->validateToken();
        
        // Verificar permisos administrativos
        if ($user_data->role != 'JEFE_AREA' && $user_data->role != 'SOBRESTANTE') {
            ApiResponse::forbidden("No tiene permisos para exportar reportes");
            return;
        }
        
        // Obtener los datos filtrados
        $stmt = $this->report->getForExport($start_date, $end_date, $status);
        $num = $stmt->rowCount();
        
        if ($num == 0) {
            ApiResponse::error("No hay datos para exportar con los filtros especificados", 404);
            return;
        }
        
        // Crear una nueva hoja de cálculo
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Reportes');
        
        // Definir encabezados de columnas
        $headers = [
            'ID', 'Matrícula', 'Grupo', 'Anomalía', 'Material', 'Descripción',
            'Latitud', 'Longitud', 'Estado', 'Creado por', 'Rol', 'Fecha Creación', 'Última Actualización'
        ];
        // Estilo para encabezados
        $headerStyle = [
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '086C4C'], // Color primario de la aplicación
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                ],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
            ],
        ];
        // Aplicar encabezados y estilo
        foreach ($headers as $colIndex => $header) {
            $colLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIndex + 1);
            $sheet->setCellValue($colLetter . '1', $header);
        }
        $sheet->getStyle('A1:M1')->applyFromArray($headerStyle);
        // Insertar datos
        $row = 2;
        while ($report = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $sheet->setCellValue('A' . $row, $report['id']);
            $sheet->setCellValue('B' . $row, $report['matricula']);
            $sheet->setCellValue('C' . $row, $report['grupo']);
            $sheet->setCellValue('D' . $row, $report['anomalia']);
            $sheet->setCellValue('E' . $row, $report['material']);
            $sheet->setCellValue('F' . $row, $report['descripcion']);
            $sheet->setCellValue('G' . $row, $report['latitude']);
            $sheet->setCellValue('H' . $row, $report['longitude']);
            $sheet->setCellValue('I' . $row, $report['status']);
            $sheet->setCellValue('J' . $row, $report['creado_por']);
            $sheet->setCellValue('K' . $row, $report['rol_usuario']);
            $sheet->setCellValue('L' . $row, $report['created_at']);
            $sheet->setCellValue('M' . $row, $report['updated_at']);
            
            $row++;
        }
        
        // Auto-ajustar anchos de columna
        foreach (range('A', 'M') as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        // ------------------ Guardar archivo ------------------
        try {
            [$downloadUrl, $filename] = $this->saveSpreadsheet($spreadsheet, 'reportes');
        } catch (\Throwable $e) {
            api_log('error', 'Export failed', ['error'=>$e->getMessage()]);
            ApiResponse::error('Error al generar el archivo de exportación',500);
            return;
        }

        ApiResponse::success('Reporte generado exitosamente', [
            'download_url' => $downloadUrl,
            'filename' => $filename,
            'record_count' => $num
        ]);
    }

    /**
     * Exportar un único reporte a XLSX
     * @param int $report_id
     */
    public function exportSingleReportToXlsx($report_id) {
        $user_data = $this->auth->validateToken();
        if ($user_data->role != 'JEFE_AREA' && $user_data->role != 'SOBRESTANTE') {
            ApiResponse::forbidden("No tiene permisos para exportar reportes");
            return;
        }
        if (!$report_id) {
            ApiResponse::error("ID de reporte inválido",400);
            return;
        }
        // Obtener datos del modelo
        $data = $this->report->getExportDataById($report_id);
        if (!$data) {
            ApiResponse::error('Reporte no encontrado',404);
            return;
        }

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Reporte');

        $headers = array_keys($data);
        foreach ($headers as $idx => $header) {
            $sheet->setCellValueByColumnAndRow($idx+1,1,strtoupper($header));
        }
        $col = 1;
        foreach ($data as $value) {
            $sheet->setCellValueByColumnAndRow($col++,2,$value);
        }

        foreach (range('A', 
            \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex(count($headers))) as $c) {
            $sheet->getColumnDimension($c)->setAutoSize(true);
        }
        // Guardar archivo con método común
        try {
            [$downloadUrl, $filename] = $this->saveSpreadsheet($spreadsheet, 'reporte_'.$report_id);
        } catch (\Throwable $e) {
            api_log('error', 'Export failed', ['error'=>$e->getMessage()]);
            ApiResponse::error('Error al generar el archivo de exportación',500);
            return;
        }
        ApiResponse::success('Reporte generado exitosamente',[ 'download_url'=>$downloadUrl, 'filename'=>$filename]);
    }
    /**
     * Guarda un Spreadsheet en el disco y devuelve [url, filename]
     * @param Spreadsheet $spreadsheet
     * @param string $prefix prefijo del nombre de archivo
     * @return array [downloadUrl, filename]
     * @throws \RuntimeException cuando no puede escribirse el archivo
     */
    private function saveSpreadsheet(Spreadsheet $spreadsheet, string $prefix): array {
        // Limpiar prefijo y generar nombre único impredecible
        $safePrefix = preg_replace('/[^A-Za-z0-9_-]/','', $prefix);
        $filename   = $safePrefix . '_' . bin2hex(random_bytes(4)) . '_' . date('Ymd_His') . '.xlsx';

        if (!is_dir($this->exportDir) && !mkdir($this->exportDir, 0750, true)) {
            throw new \RuntimeException('No se pudo crear la carpeta de exportaciones');
        }

        $filepath = $this->exportDir . $filename;
        $writer   = new Xlsx($spreadsheet);
        $writer->save($filepath);

        // Registrar exportación en log
        api_log('info', 'Export created', ['file'=>$filename, 'path'=>$filepath]);

        return [$this->exportPublicPath . $filename, $filename];
    }
}
?>
