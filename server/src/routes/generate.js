import { Router } from "express";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { join, dirname, extname } from "path";
import { fileURLToPath } from "url";
import { dbRun } from "../db/db.js";
import { validateInput } from "../middleware/validateInput.js";
import { processJob } from "../worker.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Настройка multer для загрузки файлов
const storage = multer.diskStorage({
	destination: join(__dirname, "../../../storage/uploads"),
	filename: (_req, file, cb) => {
		const uniqueName = `${Date.now()}-${uuidv4()}${extname(file.originalname)}`;
		cb(null, uniqueName);
	},
});

const upload = multer({
	storage,
	limits: { fileSize: 10 * 1024 * 1024 }, // 10 МБ
	fileFilter: (_req, file, cb) => {
		const allowed = [
			"application/pdf",
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			"application/msword",
			"image/png",
			"image/jpeg",
		];
		if (allowed.includes(file.mimetype)) {
			cb(null, true);
		} else {
			cb(new Error("Неподдерживаемый тип файла"));
		}
	},
});

const router = Router();

// POST /api/generate — запуск генерации
router.post("/", upload.array("files", 5), validateInput, async (req, res) => {
	try {
		const { audience, form, theme, route_text } = req.body;
		const files = req.files || [];

		// Генерируем ID задачи
		const jobId = uuidv4();

		// Сохраняем информацию о файлах (массив путей и MIME-типов)
		const filePaths = files.map(f => f.path);
		const fileMimeTypes = files.map(f => f.mimetype);
		const filePathsJson = filePaths.length > 0 ? JSON.stringify(filePaths) : null;

		// Создаём запись в БД
		await dbRun(
			`INSERT INTO jobs (id, status, audience, form, theme, route_text, file_path)
       VALUES (?, 'pending', ?, ?, ?, ?, ?)`,
			[jobId, audience, form, theme, route_text || "", filePathsJson],
		);

		// Запускаем реальный воркер (асинхронно, без ожидания)
		processJob({
			jobId,
			filePaths,
			fileMimeTypes,
			routeText: route_text,
			audience,
			form,
			theme,
		});

		res.status(200).json({
			job_id: jobId,
			status: "pending",
			eta_seconds: 60,
		});
	} catch (err) {
		console.error("Ошибка генерации:", err);
		res.status(500).json({
			status: "error",
			error: "Внутренняя ошибка сервера",
		});
	}
});


export default router;
