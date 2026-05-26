import { writeFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Универсальная функция для сохранения HTML-документа.
 * Включает CSS для печати на A4.
 * @param {string} content - HTML-контент
 * @param {string} jobId - ID задачи
 * @param {string} fileName - имя файла
 * @returns {string} - полный путь к файлу
 */
export function renderHtml(content, jobId, fileName) {
	// Путь относительно корня проекта (на уровень выше от server/)
	const dir = join(__dirname, "../../../storage", "jobs", jobId);



	// Создаём директорию
	if (!existsSync(dir)) {
		mkdirSync(dir, { recursive: true });
	}

	// Формируем полный HTML-документ
	const fullHtml = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${fileName}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 12px;
      line-height: 1.5;
      color: #1E293B;
      padding: 20mm 15mm;
    }
    
    h1, h2, h3, h4 {
      color: #0F172A;
      margin-bottom: 12px;
    }
    
    h1 { font-size: 20px; }
    h2 { font-size: 16px; }
    h3 { font-size: 14px; }
    
    p {
      margin-bottom: 8px;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 11px;
    }
    
    th, td {
      border: 1px solid #E2E8F0;
      padding: 8px;
      text-align: left;
      vertical-align: top;
    }
    
    th {
      background: #F8FAFC;
      font-weight: 600;
    }
    
    .header-block {
      text-align: center;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 2px solid #0F172A;
    }
    
    .meta-table {
      margin-bottom: 24px;
    }
    
    .meta-table td:first-child {
      font-weight: 600;
      width: 200px;
    }
    
    @media print {
      body {
        padding: 0;
      }
      
      @page {
        margin: 20mm 15mm;
      }
      
      table {
        page-break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  ${content}
</body>
</html>`;

	const filePath = join(dir, fileName);
	writeFileSync(filePath, fullHtml, "utf-8");
	return filePath;
}

export default renderHtml;