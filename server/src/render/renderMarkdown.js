import { writeFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Сохранение Markdown-файла.
 * @param {string} mdContent - Markdown-контент
 * @param {string} jobId - ID задачи
 * @param {string} fileName - имя файла (должно заканчиваться на .md)
 * @returns {string} - полный путь к файлу
 */
export function renderMarkdown(mdContent, jobId, fileName) {
	// Путь относительно корня проекта (на уровень выше от server/)
	const dir = join(__dirname, "../../../storage", "jobs", jobId);



	// Создаём директорию
	if (!existsSync(dir)) {
		mkdirSync(dir, { recursive: true });
	}

	const filePath = join(dir, fileName);
	writeFileSync(filePath, mdContent, "utf-8");
	return filePath;
}

export default renderMarkdown;