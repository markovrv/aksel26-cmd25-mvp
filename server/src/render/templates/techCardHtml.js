import { renderHtml } from "../renderHtml.js";
import { renderMarkdown } from "../renderMarkdown.js";
import { dbAll, dbRun } from "../../db/db.js";

/**
 * Генерация технологической карты (HTML + MD).
 * По Приложению Д ГОСТ Р 50681-2010.
 * @param {string} jobId - ID задачи
 * @param {object} routeData - данные маршрута
 * @returns {Promise<object>} - { htmlPath, mdPath }
 */
export async function generateTechCard(jobId, routeData) {
	// Загружаем точки из БД (асинхронно)
	const stops = await dbAll(
		"SELECT * FROM stops WHERE job_id=? ORDER BY stop_order",
		[jobId],
	);

	// Формируем HTML
	let html = `
    <div class="header-block">
      <h1>УТВЕРЖДАЮ</h1>
      <p>Руководитель предприятия: ________________</p>
    </div>

    <h2>ТЕХНОЛОГИЧЕСКАЯ КАРТА ЭКСКУРСИИ</h2>
    <p><strong>Тема:</strong> ${routeData.excursion_title || "Промышленная экскурсия"}</p>

    <table class="meta-table">
      <tr><td>Продолжительность:</td><td>${routeData.total_duration_min || 0} минут</td></tr>
      <tr><td>Протяжённость маршрута:</td><td>${routeData.total_distance_m || 0} метров</td></tr>
      <tr><td>Целевая аудитория:</td><td>${routeData.audience || "не указана"}</td></tr>
      <tr><td>Форма перемещения:</td><td>${routeData.form || "не указана"}</td></tr>
      <tr><td>Тематика:</td><td>${routeData.theme || "не указана"}</td></tr>
    </table>

    <h2>МАРШРУТНЫЙ ЛИСТ</h2>
    <table>
      <thead>
        <tr>
          <th>№</th>
          <th>Участки перемещения</th>
          <th>Места остановок</th>
          <th>Объект показа</th>
          <th>Время (мин)</th>
          <th>Основное содержание информации</th>
          <th>Указания по организации*</th>
          <th>Методические указания**</th>
        </tr>
      </thead>
      <tbody>
  `;

	for (const stop of stops) {
		html += `
        <tr>
          <td>${stop.stop_order}</td>
          <td>${stop.segment || "—"}</td>
          <td>${stop.stop_name || "—"}</td>
          <td>${stop.object_of_show || "—"}</td>
          <td>${stop.duration_min || 0}</td>
          <td>${stop.main_info || "—"}</td>
          <td>${stop.org_notes || "—"}</td>
          <td>${stop.method_notes || "—"}</td>
        </tr>
    `;
	}

	html += `
      </tbody>
    </table>

    <div style="margin-top: 24px; font-size: 10px; color: #64748B;">
      <p>* Указания по организации: точки стояния группы, ракурсы осмотра, момент начала рассказа</p>
      <p>** Методические указания: приёмы активизации, вопросы к группе, эмоциональный настрой</p>
    </div>
  `;

	// Сохраняем HTML
	const htmlPath = await renderHtml(html, jobId, "tech_card.html");


	// Формируем Markdown
	let md = `# ТЕХНОЛОГИЧЕСКАЯ КАРТА ЭКСКУРСИИ\n\n`;
	md += `**Тема:** ${routeData.excursion_title || "Промышленная экскурсия"}\n\n`;
	md += `| Параметр | Значение |\n|---------|----------|\n`;
	md += `| Продолжительность | ${routeData.total_duration_min || 0} минут |\n`;
	md += `| Протяжённость | ${routeData.total_distance_m || 0} м |\n`;
	md += `| Аудитория | ${routeData.audience || "—"} |\n\n`;

	md += `## Маршрутный лист\n\n`;
	md += `| № | Остановка | Объект показа | Время | Содержание |\n`;
	md += `|---|-----------|---------------|-------|------------|\n`;

	for (const stop of stops) {
		md += `| ${stop.stop_order} | ${stop.stop_name || "—"} | ${stop.object_of_show || "—"} | ${stop.duration_min || 0} | ${(stop.main_info || "—").substring(0, 50)}... |\n`;
	}

	// Сохраняем Markdown
	const mdPath = await renderMarkdown(md, jobId, "tech_card.md");


	// Записываем информацию о документах в БД (асинхронно)
	await dbRun(
		`INSERT INTO documents (job_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)`,
		[jobId, "tech_card", "tech_card.html", htmlPath],
	);
	await dbRun(
		`INSERT INTO documents (job_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)`,
		[jobId, "tech_card", "tech_card.md", mdPath],
	);

	return { htmlPath, mdPath };
}

export default generateTechCard;
