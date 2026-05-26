import OpenAI from "openai";
import { dbGet } from "../db/db.js";
import { appendFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

// Инициализация OpenAI-клиента
const client = new OpenAI({
	baseURL: process.env.OPENAI_API_BASE_URL || "https://api.openai.com/v1",
	apiKey: process.env.OPENAI_API_KEY || "sk-placeholder",
	timeout: parseInt(process.env.LLM_TIMEOUT_MS || "60000"),
	maxRetries: parseInt(process.env.LLM_RETRY_COUNT || "2"),
});

/**
 * Вызов LLM с загрузкой system prompt из БД.
 * @param {string} promptKey - ключ промпта (designRoute, generateTechCard и т.д.)
 * @param {string} userPrompt - пользовательский контекст (JSON)
 * @param {string} [logDir] - директория для записи LLM_log.md (если не указана, лог не пишется)
 * @returns {Promise<object>} - распарсенный JSON-ответ
 */
export async function callLLM(promptKey, userPrompt, logDir) {
	try {
		// Загружаем systemPrompt из БД (асинхронно)
		const row = await dbGet(
			"SELECT system_text FROM prompts WHERE key=?",
			[promptKey],
		);
		if (!row) {
			throw new Error(`Prompt key "${promptKey}" не найден в базе данных`);
		}

		// Отладка: вывод запроса к LLM
		console.log(`\n[LLM REQUEST] promptKey: ${promptKey}`);
		console.log(`[LLM REQUEST] model: ${process.env.OPENAI_MODEL || "gpt-4o"}`);
		console.log(`[LLM REQUEST] system (первые 200 символов): ${row.system_text.substring(0, 200)}...`);
		console.log(`[LLM REQUEST] user (первые 500 символов): ${userPrompt.substring(0, 500)}...`);

		const response = await client.chat.completions.create({
			model: process.env.OPENAI_MODEL || "gpt-4o",
			max_tokens: parseInt(process.env.MAX_TOKENS || "4096"),
			temperature: parseFloat(process.env.TEMPERATURE || "0.3"),
			messages: [
				{ role: "system", content: row.system_text },
				{ role: "user", content: userPrompt },
			],
			response_format: { type: "json_object" },
		});

		const rawContent = response.choices[0].message.content;

		// Отладка: вывод ответа от LLM
		console.log(`[LLM RESPONSE] promptKey: ${promptKey}`);
		console.log(`[LLM RESPONSE] raw (первые 500 символов): ${rawContent.substring(0, 500)}...`);
		console.log(`[LLM RESPONSE] finish_reason: ${response.choices[0].finish_reason}`);
		console.log(`[LLM RESPONSE] usage: ${JSON.stringify(response.usage || {})}`);

		const parsed = JSON.parse(rawContent);

		if (!parsed || typeof parsed !== "object") {
			throw new Error("LLM вернул некорректный JSON: пустой объект");
		}

		// Запись в LLM_log.md, если указана директория
		if (logDir) {
			if (!existsSync(logDir)) mkdirSync(logDir, { recursive: true });
			const logPath = join(logDir, "LLM_log.md");
			const timestamp = new Date().toISOString();
			const logEntry = [
				"---",
				`# LLM Call Log — ${timestamp}`,
				"",
				"## Request",
				`- **Prompt Key:** ${promptKey}`,
				`- **Model:** ${process.env.OPENAI_MODEL || "gpt-4o"}`,
				`- **Temperature:** ${process.env.TEMPERATURE || "0.3"}`,
				`- **Max Tokens:** ${process.env.MAX_TOKENS || "4096"}`,
				"",
				"### System Prompt",
				"```",
				row.system_text,
				"```",
				"",
				"### User Prompt",
				"```json",
				userPrompt,
				"```",
				"",
				"## Response",
				"```json",
				rawContent,
				"```",
				`- **Finish Reason:** ${response.choices[0].finish_reason}`,
				`- **Usage:** ${JSON.stringify(response.usage || {}, null, 2)}`,
				"",
			].join("\n");
			appendFileSync(logPath, logEntry, "utf-8");
		}

		return parsed;
	} catch (err) {
		// Отладка: вывод ошибки
		console.error(`[LLM ERROR] promptKey: ${promptKey}`);
		console.error(`[LLM ERROR] message: ${err.message}`);
		if (err.status) console.error(`[LLM ERROR] status: ${err.status}`);
		if (err.code) console.error(`[LLM ERROR] code: ${err.code}`);

		throw new Error(`LLM call failed: ${err.message}`);
	}
}


export default client;
