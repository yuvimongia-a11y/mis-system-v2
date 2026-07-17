import * as XLSX from 'xlsx';
import PDFDocument from 'pdfkit';
import { Response } from 'express';

export const exportService = {
  // FR-4.6 - export report data to Excel
  toExcelBuffer(data: Record<string, unknown>[], sheetName = 'Report'): Buffer {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  },

  // FR-4.6 - export report data to CSV
  toCsv(data: Record<string, unknown>[]): string {
    const worksheet = XLSX.utils.json_to_sheet(data);
    return XLSX.utils.sheet_to_csv(worksheet);
  },

  // FR-4.6 - export report data to PDF (tabular)
  streamPdfTable(res: Response, title: string, rows: Record<string, unknown>[]): void {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${title.replace(/\s+/g, '_')}.pdf"`);
    doc.pipe(res);

    doc.fontSize(16).text(title, { align: 'center' });
    doc.moveDown();

    if (rows.length === 0) {
      doc.fontSize(11).text('No data available for the selected filters.');
      doc.end();
      return;
    }

    const headers = Object.keys(rows[0]);
    doc.fontSize(9);
    doc.text(headers.join(' | '));
    doc.moveDown(0.5);
    rows.forEach((row) => {
      doc.text(headers.map((h) => String(row[h] ?? '')).join(' | '));
    });
    doc.end();
  },

  // FR-3.11 - asset handover/return acknowledgment document
  streamHandoverDoc(
    res: Response,
    params: {
      type: 'ISSUE' | 'RETURN';
      assetTag: string;
      makeModel: string;
      serialNumber: string;
      employeeName: string;
      employeeCode: string;
      date: Date;
      condition: string;
    }
  ): void {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${params.type}_${params.assetTag}.pdf"`);
    doc.pipe(res);

    doc.fontSize(18).text('Asset Acknowledgment Document', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Document Type: ${params.type === 'ISSUE' ? 'Asset Handover (Issuance)' : 'Asset Return'}`);
    doc.text(`Date: ${params.date.toDateString()}`);
    doc.moveDown();

    doc.fontSize(13).text('Asset Details', { underline: true });
    doc.fontSize(11).text(`Asset Tag: ${params.assetTag}`);
    doc.text(`Make/Model: ${params.makeModel}`);
    doc.text(`Serial Number: ${params.serialNumber}`);
    doc.text(`Condition: ${params.condition}`);
    doc.moveDown();

    doc.fontSize(13).text('Employee Details', { underline: true });
    doc.fontSize(11).text(`Name: ${params.employeeName}`);
    doc.text(`Employee Code: ${params.employeeCode}`);
    doc.moveDown(2);

    doc.text('_______________________              _______________________');
    doc.text('Employee Signature                       Admin/IT Signature');

    doc.end();
  },
};
