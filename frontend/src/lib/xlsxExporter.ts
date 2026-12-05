import ExcelJS from 'exceljs';

export async function buildApplicationsXlsxBuffer(params: {
  fieldsList: string[];
  fieldLabels: Record<string, string>;
  rows: Record<string, string>[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'The Top Percentile Admissions CRM';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet('Applications');

  sheet.columns = params.fieldsList.map((f) => ({
    header: params.fieldLabels[f] || f,
    key: f,
    width: f === 'answers_json' ? 40 : 22,
  }));

  // Style header row in TTP Deep Forest Green
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF123C35' } };

  params.rows.forEach((rowObj) => {
    sheet.addRow(rowObj);
  });

  const arrBuf = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrBuf);
}
