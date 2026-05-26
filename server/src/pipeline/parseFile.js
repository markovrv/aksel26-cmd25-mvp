import { readFileSync } from "fs";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import Tesseract from "tesseract.js";

/**
 * Парсинг одного файла по его MIME-типу.
 * @param {string} filePath - путь к файлу
 * @param {string} mimeType - MIME-тип файла
 * @returns {Promise<{text: string, confidence: number}>}
 */
async function parseSingleFile(filePath, mimeType) {
	let text = "";
	let confidence = 0.5;

	try {
		if (mimeType === "application/pdf") {
			const data = await pdfParse(readFileSync(filePath));
			text = data.text;
			confidence = 0.85;
		} else if (
			mimeType ===
				"application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
			mimeType === "application/msword"
		) {
			const result = await mammoth.extractRawText({ path: filePath });
			text = result.value;
			confidence = 0.9;
		} else if (mimeType === "image/png" || mimeType === "image/jpeg") {
			const {
				data: { text: ocrText },
			} = await Tesseract.recognize(filePath, "rus+eng", { logger: () => {} });
			text = ocrText;
			confidence = 0.7;
		} else {
			throw new Error(`Неподдерживаемый тип файла: ${mimeType}`);
		}
	} catch (err) {
		throw new Error(`Ошибка парсинга файла: ${err.message}`);
	}

	// Проверка качества распознавания
	if (text.trim().length < 20) {
		confidence = 0.2;
	}

	return { text, confidence };
}

/**
 * Парсинг одного файла или использование route_text.
 * @param {string} filePath - путь к файлу
 * @param {string} routeText - текстовое описание
 * @param {string} mimeType - MIME-тип файла
 * @returns {Promise<object>} - { extracted_text, detected_objects, parse_confidence }
 */
export async function parseFile(filePath, routeText, mimeType) {
	// Если есть текст — используем его
	if (routeText && routeText.trim()) {
		return {
			extracted_text: routeText.trim(),
			detected_objects: extractObjectsFromText(routeText),
			parse_confidence: 1.0,
		};
	}

	// Если нет файла — ошибка (но это должно быть отсечено validateInput)
	if (!filePath) {
		throw new Error("Нет файла и нет текстового описания");
	}

	const { text, confidence } = await parseSingleFile(filePath, mimeType);

	return {
		extracted_text: text,
		detected_objects: extractObjectsFromText(text),
		parse_confidence: confidence,
	};
}

/**
 * Парсинг нескольких файлов и склеивание их содержимого в единый контекст.
 * Каждый файл отделяется заголовком с именем файла.
 * @param {string[]} filePaths - массив путей к файлам
 * @param {string[]} mimeTypes - массив MIME-типов файлов
 * @param {string} routeText - текстовое описание (опционально)
 * @returns {Promise<object>} - { extracted_text, detected_objects, parse_confidence }
 */
export async function parseMultipleFiles(filePaths, mimeTypes, routeText) {
	// Если есть текст — используем его как основу
	let combinedText = "";
	if (routeText && routeText.trim()) {
		combinedText = routeText.trim() + "\n\n";
	}

	// Если нет файлов — используем только текст
	if (!filePaths || filePaths.length === 0) {
		if (combinedText.trim()) {
			return {
				extracted_text: combinedText.trim(),
				detected_objects: extractObjectsFromText(combinedText),
				parse_confidence: 1.0,
			};
		}
		throw new Error("Нет файлов и нет текстового описания");
	}

	// Парсим каждый файл и склеиваем
	const allObjects = new Set();
	let totalConfidence = 0;
	let fileCount = 0;

	for (let i = 0; i < filePaths.length; i++) {
		const { text, confidence } = await parseSingleFile(filePaths[i], mimeTypes[i] || "application/pdf");

		// Добавляем заголовок с именем файла для контекста
		const fileName = filePaths[i].split(/[/\\]/).pop();
		combinedText += `=== Файл: ${fileName} ===\n${text}\n\n`;

		// Собираем объекты
		const objects = extractObjectsFromText(text);
		for (const obj of objects) {
			allObjects.add(obj);
		}

		totalConfidence += confidence;
		fileCount++;
	}

	// Средняя уверенность
	const avgConfidence = fileCount > 0 ? totalConfidence / fileCount : 0.5;

	return {
		extracted_text: combinedText.trim(),
		detected_objects: Array.from(allObjects).slice(0, 20),
		parse_confidence: avgConfidence,
	};
}


/**
 * Извлечение названий объектов из текста.
 * @param {string} text - текст для анализа
 * @returns {string[]} - массив названий объектов
 */
function extractObjectsFromText(text) {
	// Простой regex для поиска потенциальных названий объектов
	const patterns = [
		/(?:цех|участок|отделение|линия|установка|оборудование)[\s:]+([А-Яа-яёЁA-Za-z\s\d,.-]+?)(?:\n|,|\\.)/gi,
		/(?:производств|территори|здани)[\s:]+([А-Яа-яёЁA-Za-z\s\d,.-]+?)(?:\n|,|\\.)/gi,
	];

	const objects = new Set();

	for (const pattern of patterns) {
		let match;
		while ((match = pattern.exec(text)) !== null) {
			const obj = match[1].trim();
			if (obj.length > 2 && obj.length < 100) {
				objects.add(obj);
			}
		}
	}

	return Array.from(objects).slice(0, 20); // Ограничиваем 20 объектами
}

export default parseFile;