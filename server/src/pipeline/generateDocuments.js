import { callLLM } from "../llm/client.js";
import db from "../db/db.js";

/**
 * Генерация всех документов через LLM и сохранение в БД.
 * @param {string} jobId - ID задачи
 * @param {object} routeData - данные маршрута
 * @param {string} extractedText - исходный текст
 * @param {string} audience - аудитория
 * @param {string} form - форма перемещения
 * @param {string} theme - тематика
 * @returns {Promise<object>} - результат со всеми документами
 */
export async function generateDocuments(
	jobId,
	routeData,
	extractedText,
	audience,
	form,
	theme,
) {
	const results = {};

	// Загружаем точки из БД
	const stops = db
		.prepare("SELECT * FROM stops WHERE job_id=? ORDER BY stop_order")
		.all(jobId);
	const stopsJson = JSON.stringify(stops);

	// Генерируем технологическую карту (дополняем колонки 5-7)
	if (stops.length > 0) {
		const techCardResult = await callLLM(
			"generateTechCard",
			JSON.stringify({
				audience,
				stops_json: stopsJson,
			}),
		);
		results.techCard = techCardResult;

		// Обновляем данные точек в БД
		if (Array.isArray(techCardResult)) {
			const updateStmt = db.prepare(`
        UPDATE stops SET main_info=?, org_notes=?, method_notes=?
        WHERE job_id=? AND stop_order=?
      `);
			for (const item of techCardResult) {
				updateStmt.run(
					item.main_info || "",
					item.organization_notes || "",
					item.methodical_notes || "",
					jobId,
					item.order,
				);
			}
		}
	}

	// Генерируем контрольный текст экскурсовода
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

	results.guideText = await callLLM(
		"generateGuideText",
		JSON.stringify({
			stops_json: stopsJson,
			theme_label: themeLabels[theme],
			audience_label: audienceLabels[audience],
		}),
	);

	// Генерируем инструкцию для экскурсантов
	results.instructions = await callLLM(
		"generateInstructions",
		JSON.stringify({
			extracted_text: extractedText,
			audience,
			form,
		}),
	);

	// Генерируем интерактивные материалы (если не experts)
	if (audience !== "experts") {
		results.interactive = await callLLM(
			"generateInteractive",
			JSON.stringify({
				stops_json: stopsJson,
				audience,
			}),
		);
	}

	return results;
}

export default generateDocuments;