import { Router } from "express";
import { join, dirname } from "path";
import { existsSync, createReadStream, readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dbGet, dbAll } from "../db/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = Router();

// GET /api/result/:job_id — получение результата
router.get("/:job_id", async (req, res) => {
	try {
		const { job_id } = req.params;

		const job = await dbGet("SELECT * FROM jobs WHERE id=?", [job_id]);

		if (!job) {
			return res.status(404).json({ error: "Job not found" });
		}

		// Если задача ещё не завершена
		if (job.status === "pending" || job.status === "processing") {
			return res.status(404).json({ error: "Job not completed" });
		}

		// Получаем файлы
		const files = await dbAll("SELECT * FROM documents WHERE job_id=?", [job_id]);

		// Получаем точки для подсчёта
		const stopsCount = await dbGet(
			"SELECT COUNT(*) as count FROM stops WHERE job_id=?",
			[job_id],
		);

		// Парсим result_json
		let resultData = {};
		try {
			resultData = JSON.parse(job.result_json || "{}");
		} catch {
			resultData = {};
		}

		// Читаем SVG-контент для встраивания в страницу
		const jobsDir = join(__dirname, "../../../storage/jobs", job_id);
		let svgContent = null;
		const svgPath = join(jobsDir, "route_map.svg");
		if (existsSync(svgPath)) {
			svgContent = readFileSync(svgPath, "utf-8");
		}

		// Читаем interactive.json для превью
		let interactivePreview = null;
		const interactivePath = join(jobsDir, "interactive.json");
		if (existsSync(interactivePath)) {
			try {
				interactivePreview = JSON.parse(readFileSync(interactivePath, "utf-8"));
			} catch {
				interactivePreview = null;
			}
		}

		res.json({
			status: job.status,
			job_id: job.id,
			excursion_title: resultData.excursion_title || "Промышленная экскурсия",
			total_duration_min: resultData.total_duration_min || 0,
			total_distance_m: resultData.total_distance_m || 0,
			stops_count: stopsCount?.count || 0,
			error_msg: job.error_msg || null,
			files: files.map((f) => ({
				name: f.file_name,
				url: `/storage/jobs/${job_id}/${f.file_name}`,
				size_kb: f.size_kb || 0,
			})),
			svg_content: svgContent,
			interactive_json_preview: interactivePreview,
			zip_url: `/storage/jobs/${job_id}/excursion_${job_id}.zip`,
		});
	} catch (err) {
		console.error("Result error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});


// GET /api/result/:job_id/zip — скачивание ZIP
router.get("/:job_id/zip", async (req, res) => {
	try {
		const { job_id } = req.params;

		const job = await dbGet("SELECT status FROM jobs WHERE id=?", [job_id]);

		if (!job || job.status !== "done") {
			return res.status(404).json({ error: "Job not found or not completed" });
		}

		const zipPath = join(
			__dirname,
			"../../../storage/jobs",
			job_id,
			`excursion_${job_id}.zip`,
		);

		if (!existsSync(zipPath)) {
			return res.status(404).json({ error: "ZIP file not found" });
		}

		res.setHeader("Content-Type", "application/zip");
		res.setHeader(
			"Content-Disposition",
			`attachment; filename="excursion_${job_id}.zip"`,
		);
		createReadStream(zipPath).pipe(res);
	} catch (err) {
		console.error("ZIP download error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

// GET /api/result/:job_id/svg — получение SVG-схемы
router.get("/:job_id/svg", async (req, res) => {
	try {
		const { job_id } = req.params;

		const job = await dbGet("SELECT status, form FROM jobs WHERE id=?", [job_id]);

		if (!job || job.status !== "done") {
			return res.status(404).json({ error: "Job not found or not completed" });
		}

		const svgPath = join(
			__dirname,
			"../../../storage/jobs",
			job_id,
			"route_map.svg",
		);

		if (!existsSync(svgPath)) {
			return res.status(404).json({ error: "SVG file not found" });
		}

		res.setHeader("Content-Type", "image/svg+xml");
		createReadStream(svgPath).pipe(res);
	} catch (err) {
		console.error("SVG error:", err);
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

export default router;
