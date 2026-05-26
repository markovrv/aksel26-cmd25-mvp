/**
 * Worker для обработки задач генерации экскурсий.
 * Выполняет полный пайплайн: парсинг → проектирование → генерация документов → SVG → ZIP.
 * Каждый этап обновляет статус в SQLite.
 */
import { callLLM } from "./llm/client.js";
import { dbRun, dbGet, dbAll } from "./db/db.js";
import { parseMultipleFiles } from "./pipeline/parseFile.js";
import designRoute from "./pipeline/designRoute.js";
import generateSvgMap from "./pipeline/generateSvgMap.js";
import packZip from "./pipeline/packZip.js";
import { generateTechCard } from "./render/templates/techCardHtml.js";
import { generateGuideText } from "./render/templates/guideTextHtml.js";
import { generateInstructions } from "./render/templates/instructionsHtml.js";
import { writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);


// Максимальное время выполнения задачи (секунды)
const JOB_TIMEOUT_SEC = parseInt(process.env.JOB_TIMEOUT_SEC || "300");

/**
 * Обновление статуса задачи в БД.
 */
async function updateStatus(jobId, stage, label, progress, status = "processing") {
	await dbRun(
		`UPDATE jobs SET stage=?, stage_label=?, progress=?, status=?, updated_at=datetime('now') WHERE id=?`,
		[stage, label, progress, status, jobId],
	);
}

/**
 * Сохранение записи о документе в БД.
 */
async function insertDocument(jobId, docType, fileName, filePath) {
	await dbRun(
		`INSERT INTO documents (job_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)`,
		[jobId, docType, fileName, filePath],
	);
}

/**
 * Основной процесс обработки задачи.
 */
export async function processJob(data) {
	const { jobId, filePaths, fileMimeTypes, routeText, audience, form, theme } = data;

	// Таймаут выполнения задачи
	const timeout = setTimeout(async () => {
		await dbRun(
			`UPDATE jobs SET status='error', error_msg=?, updated_at=datetime('now') WHERE id=?`,
			["Время генерации истекло. Попробуйте упростить описание маршрута.", jobId],
		);
	}, JOB_TIMEOUT_SEC * 1000);

	try {
		// === Этап 1: Парсинг файла(ов) ===
		await updateStatus(jobId, "parsing", "Распознаю описание маршрута...", 10);

		// Парсим все загруженные файлы и склеиваем их содержимое
		const parseResult = await parseMultipleFiles(filePaths || [], fileMimeTypes || [], routeText);


		if (parseResult.parse_confidence < 0.3) {
			throw new Error(
				"Не удалось распознать объекты. Добавьте текстовое описание маршрута в поле ниже.",
			);
		}

	// === Этап 2: Проектирование маршрута ===
		await updateStatus(jobId, "designing_route", "Проектирую маршрут по ГОСТ...", 30);

		const jobsDir = join(__dirname, "../../storage", "jobs", jobId);
		if (!existsSync(jobsDir)) mkdirSync(jobsDir, { recursive: true });

		const routeData = await designRoute(
			jobId,
			parseResult.extracted_text,
			audience,
			form,
			theme,
			jobsDir,
		);

		// === Этап 3: Генерация технологической карты ===
		await updateStatus(jobId, "generating_tech_card", "Составляю технологическую карту...", 50);

		// Дополняем колонки 5-7 через LLM
		const stops = await dbAll(
			"SELECT * FROM stops WHERE job_id=? ORDER BY stop_order",
			[jobId],
		);

		if (stops.length > 0) {
			const techCardResult = await callLLM(
				"generateTechCard",
				JSON.stringify({
					audience,
					stops_json: JSON.stringify(stops),
				}),
				jobsDir,
			);

			// Обновляем данные точек в БД
			if (Array.isArray(techCardResult)) {
				for (let i = 0; i < techCardResult.length; i++) {
					const item = techCardResult[i];
					await dbRun(
						`UPDATE stops SET main_info=?, org_notes=?, method_notes=? WHERE job_id=? AND stop_order=?`,
						[
							item.main_info || "",
							item.organization_notes || "",
							item.methodical_notes || "",
							jobId,
							item.order ?? (i + 1),
						],
					);
				}
			}

		}

		// Рендерим технологическую карту в HTML и MD
		const { htmlPath: techCardHtmlPath, mdPath: techCardMdPath } = await generateTechCard(jobId, routeData);


		// === Этап 4: Генерация контрольного текста ===
		await updateStatus(jobId, "generating_guide_text", "Пишу контрольный текст экскурсовода...", 65);

		const themeLabels = {
			technological: "технологическая",
			ecological: "экологическая",
			historical: "историческая",
		};

		const audienceLabels = {
			school: "школьники",
			students: "студенты",
			adults: "взрослые",
			experts: "эксперты",
		};

		const guideData = await callLLM(
			"generateGuideText",
			JSON.stringify({
				stops_json: JSON.stringify(stops),
				theme_label: themeLabels[theme] || theme,
				audience_label: audienceLabels[audience] || audience,
			}),
			jobsDir,
		);

		const { htmlPath: guideHtmlPath, mdPath: guideMdPath } = await generateGuideText(jobId, guideData, audience);


		// === Этап 5: Генерация инструкции ===
		await updateStatus(jobId, "generating_instructions", "Формирую инструкцию для экскурсантов...", 75);

		const instructionsData = await callLLM(
			"generateInstructions",
			JSON.stringify({
				extracted_text: parseResult.extracted_text,
				audience,
				form,
			}),
			jobsDir,
		);

		const { htmlPath: instrHtmlPath, mdPath: instrMdPath } = await generateInstructions(jobId, instructionsData, audience);


		// === Этап 6: Генерация интерактивных материалов ===
		if (audience !== "experts") {
			await updateStatus(jobId, "generating_interactive", "Создаю интерактивные материалы...", 82);

			const interactiveData = await callLLM(
				"generateInteractive",
				JSON.stringify({
					stops_json: JSON.stringify(stops),
					audience,
				}),
				jobsDir,
			);

			// Сохраняем интерактивный JSON (jobsDir уже определён на этапе 2)
			const interactivePath = join(jobsDir, "interactive.json");
			writeFileSync(interactivePath, JSON.stringify(interactiveData, null, 2));

			await insertDocument(jobId, "interactive", "interactive.json", interactivePath);
		}

		// === Этап 7: Генерация SVG ===
		await updateStatus(jobId, "generating_map", "Строю схему маршрута...", 90);

		const svgContent = await generateSvgMap(jobId, form, jobsDir);
		const svgPath = join(jobsDir, "route_map.svg");
		writeFileSync(svgPath, svgContent);

		await insertDocument(jobId, "route_map", "route_map.svg", svgPath);

		// === Этап 8: Упаковка в ZIP ===
		await updateStatus(jobId, "packing_zip", "Упаковываю архив...", 100);

		const allFiles = [
			"tech_card.html",
			"tech_card.md",
			"guide_text.html",
			"guide_text.md",
			"instructions.html",
			"instructions.md",
			"route_map.svg",
			"LLM_log.md",
		];
		if (audience !== "experts") {
			allFiles.push("interactive.json");
		}

		const zipPath = await packZip(jobId, allFiles);

		// Завершение — сохраняем результат
		const resultJson = JSON.stringify({
			excursion_title: routeData.excursion_title || "Промышленная экскурсия",
			total_duration_min: routeData.total_duration_min || 0,
			total_distance_m: routeData.total_distance_m || 0,
			stops_count: stops.length,
		});

		await dbRun(
			`UPDATE jobs SET status='done', stage=NULL, stage_label='Готово', progress=100,
			 result_json=?, updated_at=datetime('now') WHERE id=?`,
			[resultJson, jobId],
		);

		clearTimeout(timeout);
	} catch (err) {
		clearTimeout(timeout);
		console.error(`Job ${jobId} failed:`, err);

		await dbRun(
			`UPDATE jobs SET status='error', error_msg=?, updated_at=datetime('now') WHERE id=?`,
			[err.message, jobId],
		);
	}
}

export default { processJob };
