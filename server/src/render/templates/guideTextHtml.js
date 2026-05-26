import { renderHtml } from "../renderHtml.js";
import { renderMarkdown } from "../renderMarkdown.js";
import { dbRun } from "../../db/db.js";

/**
 * Генерация контрольного текста экскурсовода (HTML + MD).
 * По п. 6.6.2 ГОСТ Р 50681-2010.
 * @param {string} jobId - ID задачи
 * @param {object} guideTextData - данные из LLM
 * @param {string} audience - аудитория
 * @returns {Promise<object>} - { htmlPath, mdPath }
 */
export async function generateGuideText(jobId, guideTextData, audience) {
	const { guide_text_title, stops_texts } = guideTextData;

	// Формируем HTML
	let html = `
    <div class="header-block">
      <h1>КОНТРОЛЬНЫЙ ТЕКСТ ЭКСКУРСИИ</h1>
      <p>${guide_text_title || "Промышленная экскурсия"}</p>
    </div>

    <p style="margin-bottom: 24px; color: #64748B;">
      Адаптация для аудитории: <strong>${audience}</strong>
    </p>
  `;

	if (stops_texts && Array.isArray(stops_texts)) {
		for (const stop of stops_texts) {
			html += `
        <div style="margin-bottom: 32px; padding-bottom: 24px; border-bottom: 1px solid #E2E8F0;">
          <h2>${stop.stop_order}. ${stop.stop_name || "Точка " + stop.stop_order}</h2>
          
          ${stop.intro ? `<p><strong>Вступительная фраза:</strong> ${stop.intro}</p>` : ""}
          
          ${stop.main_text ? `<p style="margin-top: 12px;">${stop.main_text}</p>` : ""}
          
          ${
						stop.engagement
							? `
            <div style="margin-top: 16px; padding: 12px; background: #F0F9FF; border-left: 3px solid #3B82F6; border-radius: 4px;">
              <strong>Вовлекающий элемент:</strong> ${stop.engagement}
            </div>
          `
							: ""
					}
          
          ${
						stop.transition
							? `
            <p style="margin-top: 12px; color: #64748B; font-style: italic;">
              <strong>Сигнал перехода:</strong> ${stop.transition}
            </p>
          `
							: ""
					}
        </div>
      `;
		}
	}

	// Сохраняем HTML
	const htmlPath = await renderHtml(html, jobId, "guide_text.html");


	// Формируем Markdown
	let md = `# ${guide_text_title || "Контрольный текст экскурсии"}\n\n`;
	md += `**Аудитория:** ${audience}\n\n`;

	if (stops_texts && Array.isArray(stops_texts)) {
		for (const stop of stops_texts) {
			md += `## ${stop.stop_order}. ${stop.stop_name || "Точка " + stop.stop_order}\n\n`;
			if (stop.intro) md += `**Вступительная фраза:** ${stop.intro}\n\n`;
			if (stop.main_text) md += `${stop.main_text}\n\n`;
			if (stop.engagement)
				md += `> **Вовлекающий элемент:** ${stop.engagement}\n\n`;
			if (stop.transition) md += `*${stop.transition}*\n\n`;
		}
	}

	// Сохраняем Markdown
	const mdPath = await renderMarkdown(md, jobId, "guide_text.md");


	// Записываем информацию о документах в БД (асинхронно)
	await dbRun(
		`INSERT INTO documents (job_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)`,
		[jobId, "guide_text", "guide_text.html", htmlPath],
	);
	await dbRun(
		`INSERT INTO documents (job_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)`,
		[jobId, "guide_text", "guide_text.md", mdPath],
	);

	return { htmlPath, mdPath };
}

export default generateGuideText;
