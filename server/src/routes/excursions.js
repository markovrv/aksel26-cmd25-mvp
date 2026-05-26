import { Router } from "express";
import { join, dirname } from "path";
import { existsSync, rmSync } from "fs";
import { fileURLToPath } from "url";
import { dbAll, dbGet, dbRun } from "../db/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = Router();

// GET /api/excursions — список всех завершённых экскурсий
router.get("/", async (req, res) => {
	try {
		const jobs = await dbAll(
			`SELECT j.id, j.status, j.audience, j.form, j.theme, j.route_text, j.result_json, j.created_at,
			  (SELECT COUNT(*) FROM stops WHERE job_id = j.id) as stops_count,
			  (SELECT COUNT(*) FROM documents WHERE job_id = j.id) as files_count
			 FROM jobs j
			 WHERE j.status = 'done'
			 ORDER BY j.created_at DESC`,
		);

		const list = jobs.map((job) => {
			let resultData = {};
			try {
				resultData = JSON.parse(job.result_json || "{}");
			} catch {
				resultData = {};
			}
			return {
				id: job.id,
				title: resultData.excursion_title || "Промышленная экскурсия",
				audience: job.audience,
				form: job.form,
				theme: job.theme,
				stops_count: job.stops_count || 0,
				files_count: job.files_count || 0,
				total_duration_min: resultData.total_duration_min || 0,
				created_at: job.created_at,
			};
		});

		res.json(list);
	} catch (err) {
		console.error("Excursions list error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

// DELETE /api/excursions/:job_id — удаление экскурсии
router.delete("/:job_id", async (req, res) => {
	try {
		const { job_id } = req.params;

		const job = await dbGet("SELECT id FROM jobs WHERE id=?", [job_id]);
		if (!job) {
			return res.status(404).json({ error: "Excursion not found" });
		}

		// Удаляем файлы из storage
		const jobsDir = join(__dirname, "../../../storage/jobs", job_id);
		if (existsSync(jobsDir)) {
			rmSync(jobsDir, { recursive: true, force: true });
		}

		// Удаляем из БД (каскадно удалятся stops и documents)
		await dbRun("DELETE FROM documents WHERE job_id=?", [job_id]);
		await dbRun("DELETE FROM stops WHERE job_id=?", [job_id]);
		await dbRun("DELETE FROM jobs WHERE id=?", [job_id]);

		res.json({ success: true });
	} catch (err) {
		console.error("Excursion delete error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

export default router;