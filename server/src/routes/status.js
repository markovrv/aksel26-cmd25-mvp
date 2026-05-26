import { Router } from "express";
import { dbGet } from "../db/db.js";

const router = Router();

// GET /api/status/:job_id — получение статуса задачи
router.get("/:job_id", async (req, res) => {
	try {
		const { job_id } = req.params;

		const job = await dbGet("SELECT * FROM jobs WHERE id=?", [job_id]);

		if (!job) {
			return res.status(404).json({ error: "Job not found" });
		}

		res.json({
			job_id: job.id,
			status: job.status,
			stage: job.stage,
			stage_label: job.stage_label,
			progress: job.progress,
			error_msg: job.error_msg,
			eta_seconds: job.status === "processing" ? 30 : 0,
		});
	} catch (err) {
		console.error("Status error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

export default router;
