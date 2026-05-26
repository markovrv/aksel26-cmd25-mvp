import { Router } from "express";
import { dbAll, dbGet, dbRun } from "../db/db.js";
import { adminAuth } from "../middleware/adminAuth.js";

const router = Router();

// GET /api/admin/prompts — список всех промптов
router.get("/prompts", adminAuth, async (req, res) => {
	try {
		const prompts = await dbAll("SELECT * FROM prompts ORDER BY key");
		res.json(prompts);
	} catch (err) {
		console.error("Admin prompts error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

// PUT /api/admin/prompts/:key — обновление промпта
router.put("/prompts/:key", adminAuth, async (req, res) => {
	try {
		const { key } = req.params;
		const { system_text } = req.body;

		if (!system_text) {
			return res.status(400).json({ error: "system_text обязателен" });
		}

		// Проверяем существование ключа
		const existing = await dbGet("SELECT key FROM prompts WHERE key=?", [key]);
		if (!existing) {
			return res.status(404).json({ error: "Prompt key not found" });
		}

		// Обновляем
		await dbRun(
			`UPDATE prompts SET system_text=?, updated_at=datetime('now'), updated_by='admin' WHERE key=?`,
			[system_text, key],
		);

		// Возвращаем обновлённый промпт
		const prompt = await dbGet("SELECT * FROM prompts WHERE key=?", [key]);
		res.json(prompt);
	} catch (err) {
		console.error("Admin update error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

export default router;
