import { callLLM } from "../llm/client.js";
import { dbRun } from "../db/db.js";

/**
 * Проектирование маршрута с помощью LLM.
 * Сохраняет точки маршрута в БД.
 * @param {string} jobId - ID задачи
 * @param {string} extractedText - распознанный текст
 * @param {string} audience - аудитория
 * @param {string} form - форма перемещения
 * @param {string} theme - тематика
 * @param {string} [logDir] - директория для LLM_log.md
 * @returns {Promise<object>} - спроектированный маршрут
 */
export async function designRoute(jobId, extractedText, audience, form, theme, logDir) {
	// Формируем контекст для LLM
	const audienceLabels = {
		school: "школьники (язык A2–B1)",
		students: "студенты (язык B2)",
		adults: "взрослые (деловой стиль C1)",
		experts: "эксперты (технический язык)",
	};

	const formLabels = {
		pedestrian: "пешеходная экскурсия",
		transport: "экскурсия с использованием транспорта",
	};

	const themeLabels = {
		technological: "технологическая (акцент на оборудовании и процессах)",
		ecological: "экологическая (акцент на воздействии на среду)",
		historical: "историческая (акцент на истории предприятия)",
	};

	const userPrompt = JSON.stringify({
		extracted_text: extractedText,
		audience_label: audienceLabels[audience],
		form_label: formLabels[form],
		theme_label: themeLabels[theme],
		audience,
		form,
		theme,
	});

	// Вызываем LLM
	const result = await callLLM("designRoute", userPrompt, logDir);

	// Сохраняем точки маршрута в БД (асинхронно)
	if (result.stops && Array.isArray(result.stops)) {
		for (let i = 0; i < result.stops.length; i++) {
			const stop = result.stops[i];
			await dbRun(
				`INSERT INTO stops (job_id, stop_order, segment, stop_name, object_of_show,
          duration_min, distance_m, main_info, org_notes, method_notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
				[
					jobId,
					stop.order ?? (i + 1), // fallback на индекс, если order не передан
					stop.segment || "",
					stop.stop_name || "",
					stop.object_of_show || "",
					stop.duration_min || 10,
					stop.distance_to_next_m || 0,
					stop.main_info || "",
					stop.organization_notes || "",
					stop.methodical_notes || "",
				],
			);
		}
	}


	return result;
}

export default designRoute;
