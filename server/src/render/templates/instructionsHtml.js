import { renderHtml } from "../renderHtml.js";
import { renderMarkdown } from "../renderMarkdown.js";
import { dbRun } from "../../db/db.js";

/**
 * Генерация инструкции для экскурсантов (HTML + MD).
 * По п. 6.6.1 ГОСТ Р 50681-2010.
 * Адаптация языка под аудиторию.
 * @param {string} jobId - ID задачи
 * @param {object} instructionsData - данные из LLM
 * @param {string} audience - аудитория
 * @returns {Promise<object>} - { htmlPath, mdPath }
 */
export async function generateInstructions(jobId, instructionsData, audience) {
	const { title, sections } = instructionsData;

	// Эмодзи для школьников
	const emojis = {
		school: { bullet: "🔹", warning: "⚠️", danger: "🚨" },
		students: { bullet: "•", warning: "Внимание:", danger: "Важно:" },
		adults: {
			bullet: "—",
			warning: "Обратите внимание:",
			danger: "Запрещено:",
		},
		experts: {
			bullet: "1.",
			warning: "Примечание:",
			danger: "Не допускается:",
		},
	};

	const emoji = emojis[audience] || emojis.adults;

	// Формируем HTML
	let html = `
    <div class="header-block">
      <h1>${title || "Инструкция для экскурсантов"}</h1>
      <p>Адаптировано для: <strong>${audience}</strong></p>
    </div>
  `;

	if (sections && Array.isArray(sections)) {
		for (const section of sections) {
			html += `
        <div style="margin-bottom: 24px;">
          <h2>${section.section_name}</h2>
          <ul style="margin-left: 20px;">
      `;

			if (section.items && Array.isArray(section.items)) {
				for (const item of section.items) {
					// Адаптация: для школьников — короче, с эмодзи
					if (audience === "school") {
						html += `<li style="margin-bottom: 8px;">${emoji.bullet} ${item}</li>`;
					} else {
						html += `<li style="margin-bottom: 8px;">${item}</li>`;
					}
				}
			}

			html += `</ul></div>`;
		}
	}

	// Сохраняем HTML
	const htmlPath = await renderHtml(html, jobId, "instructions.html");


	// Формируем Markdown
	let md = `# ${title || "Инструкция для экскурсантов"}\n\n`;
	md += `**Аудитория:** ${audience}\n\n`;

	if (sections && Array.isArray(sections)) {
		for (const section of sections) {
			md += `## ${section.section_name}\n\n`;

			if (section.items && Array.isArray(section.items)) {
				for (const item of section.items) {
					md += `${emoji.bullet} ${item}\n`;
				}
			}

			md += "\n";
		}
	}

	// Сохраняем Markdown
	const mdPath = await renderMarkdown(md, jobId, "instructions.md");


	// Записываем информацию о документах в БД (асинхронно)
	await dbRun(
		`INSERT INTO documents (job_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)`,
		[jobId, "instructions", "instructions.html", htmlPath],
	);
	await dbRun(
		`INSERT INTO documents (job_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)`,
		[jobId, "instructions", "instructions.md", mdPath],
	);

	return { htmlPath, mdPath };
}

export default generateInstructions;
