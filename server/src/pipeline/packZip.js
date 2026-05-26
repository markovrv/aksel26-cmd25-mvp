import archiver from "archiver";
import { createWriteStream, readFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Упаковка файлов в ZIP-архив.
 * @param {string} jobId - ID задачи
 * @param {string[]} files - массив относительных путей к файлам (относительно storage/jobs/{jobId}/)
 * @returns {Promise<string>} - путь к созданному архиву
 */
export function packZip(jobId, files) {
	return new Promise((resolve, reject) => {
		const outputDir = join(__dirname, "../../../storage/jobs", jobId);
		const outputPath = join(outputDir, `excursion_${jobId}.zip`);

		// Создаём директорию, если нет
		mkdirSync(outputDir, { recursive: true });

		// Создаём архив
		const output = createWriteStream(outputPath);
		const archive = archiver("zip", {
			zlib: { level: 9 }, // Максимальное сжатие
		});

		output.on("close", () => {
			resolve(outputPath);
		});

		archive.on("error", (err) => {
			reject(err);
		});

		archive.pipe(output);

		// Добавляем файлы в архив
		for (const file of files) {
			const filePath = join(outputDir, file);
			if (existsSync(filePath)) {
				archive.file(filePath, { name: file });
			}
		}

		archive.finalize();
	});
}

/**
 * Получение размера файла в КБ.
 * @param {string} filePath - путь к файлу
 * @returns {number} - размер в КБ
 */
export function getFileSizeKb(filePath) {
	if (!existsSync(filePath)) return 0;
	const stats = readFileSync(filePath);
	return Math.round(stats.length / 1024);
}

export default packZip;