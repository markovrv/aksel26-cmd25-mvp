import { dbAll } from "../db/db.js";
import { callLLM } from "../llm/client.js";

/**
 * Генерация SVG-схемы маршрута.
 * Чистый Node.js, без внешних зависимостей.
 * @param {string} jobId - ID задачи
 * @param {string} form - форма перемещения (pedestrian | transport)
 * @param {string} [logDir] - директория для LLM_log.md
 * @returns {string} - SVG-разметка
 */
export async function generateSvgMap(jobId, form, logDir) {
	// Загружаем точки из БД (асинхронно)
	const stops = await dbAll(
		"SELECT * FROM stops WHERE job_id=? ORDER BY stop_order",
		[jobId],
	);

	if (stops.length === 0) {
		return generateEmptySvg();
	}

	// Параметры SVG
	const WIDTH = 900;
	const POINT_RADIUS = 14;
	const STEP_Y = 80;
	const HEIGHT = 200 + stops.length * STEP_Y;

	// Цвета в зависимости от формы
	const fillColor = form === "transport" ? "#F59E0B" : "#0F172A";

	// Формируем SVG
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="100%" height="auto">`;

	// Defs для стрелки
	svg += `
    <defs>
      <marker id="arrow-${jobId}" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
        <path d="M0,0 L0,6 L9,3 z" fill="#0F172A"/>
      </marker>
    </defs>
  `;

	// Маркеры для транспортной формы
	if (form === "transport") {
		svg += `<text x="20" y="35" fill="#16A34A" font-weight="bold" font-size="14">🟢 Старт</text>`;
	}

	// Точки и соединения
	stops.forEach((stop, i) => {
		const x = i % 2 === 0 ? 80 : 480;
		const y = 80 + i * STEP_Y;

		// Точка
		svg += `
      <circle cx="${x}" cy="${y}" r="${POINT_RADIUS}" fill="${fillColor}"/>
      <text x="${x}" y="${y + 5}" text-anchor="middle" fill="white" font-size="12" font-weight="600">
        ${form === "transport" ? "🚌" : i + 1}
      </text>
    `;

		// Tooltip
		svg += `<title>${stop.stop_name}: ${stop.main_info || ""}</title>`;

		// Название точки
		svg += `
      <text x="${x + 25}" y="${y - 5}" font-size="12" fill="#1E293B" font-weight="500">
        ${i + 1}. ${stop.stop_name || `Точка ${i + 1}`}
      </text>
    `;

		// Описание объекта показа
		if (stop.object_of_show) {
			svg += `
        <text x="${x + 25}" y="${y + 12}" font-size="10" fill="#64748B">
          ${stop.object_of_show}
        </text>
      `;
		}

		// Стрелка к следующей точке
		if (i < stops.length - 1) {
			const nextX = (i + 1) % 2 === 0 ? 80 : 480;
			const nextY = 80 + (i + 1) * STEP_Y;
			const midX = (x + nextX) / 2;

			// Линия
			svg += `
        <line x1="${x}" y1="${y + POINT_RADIUS}" 
              x2="${nextX}" y2="${nextY - POINT_RADIUS}" 
              stroke="#0F172A" stroke-width="2" 
              marker-end="url(#arrow-${jobId})"/>
      `;

			// Расстояние
			if (stop.distance_m > 0) {
				svg += `
          <text x="${midX}" y="${(y + nextY) / 2}" 
                text-anchor="middle" font-size="10" fill="#64748B">
            ${stop.distance_m} м
          </text>
        `;
			}
		}
	});

	// Финиш для транспортной формы
	if (form === "transport") {
		svg += `<text x="20" y="${HEIGHT - 25}" fill="#EF4444" font-weight="bold" font-size="14">🔴 Финиш</text>`;
	}

    svg += "</svg>";

    // Проверка и исправление SVG с помощью LLM
    try {
        const validationPrompt = JSON.stringify({ svg });
        const validationResult = await callLLM("validateSvg", validationPrompt, logDir);
        // Ожидаем, что LLM вернёт объект с полем `fixed_svg`
        if (validationResult && typeof validationResult.fixed_svg === "string") {
            return validationResult.fixed_svg;
        }
    } catch (e) {
        // Если проверка не удалась, логируем и возвращаем оригинал
        console.error("SVG validation error:", e);
    }

    return svg;
}

/**
 * Пустая SVG-заглушка.
 */
function generateEmptySvg() {
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100" width="100%" height="auto">
    <text x="200" y="50" text-anchor="middle" fill="#94A3B8" font-size="14">
      Точки маршрута не найдены
    </text>
  </svg>`;
}

export default generateSvgMap;
