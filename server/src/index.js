/**
 * Главный файл сервера «ДокТур Ассистент».
 * Express 4 + CORS + статические файлы + API routes.
 */
import "dotenv/config";
import express from "express";
import cors from "cors";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { existsSync, mkdirSync } from "fs";

// Инициализируем БД
import "./db/db.js";

// Роуты
import generateRoute from "./routes/generate.js";
import statusRoute from "./routes/status.js";
import resultRoute from "./routes/result.js";
import adminRoute from "./routes/admin.js";
import excursionsRoute from "./routes/excursions.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Порт из .env или 3001
const PORT = parseInt(process.env.PORT || "3001");
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

// Создаём приложение
const app = express();

// === Middleware ===
app.use(
	cors({
		origin: CORS_ORIGIN,
		credentials: true,
	}),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Создаём директории для storage
const storageUploads = join(__dirname, "../../storage/uploads");
const storageJobs = join(__dirname, "../../storage/jobs");
if (!existsSync(storageUploads)) mkdirSync(storageUploads, { recursive: true });
if (!existsSync(storageJobs)) mkdirSync(storageJobs, { recursive: true });

// === Static files ===
app.use("/storage", express.static(join(__dirname, "../../storage")));

// Serve built client production bundle
const publicDir = join(__dirname, "../public");
app.use(express.static(publicDir));

// === API Routes ===
app.use("/api/generate", generateRoute);
app.use("/api/status", statusRoute);
app.use("/api/result", resultRoute);
app.use("/api/admin", adminRoute);
app.use("/api/excursions", excursionsRoute);

// === Health check ===
app.get("/api/health", (req, res) => {
	res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// === SPA fallback: не-API маршруты → index.html ===
app.use((req, res, next) => {
	if (req.path.startsWith("/api") || req.path.startsWith("/storage")) {
		return next();
	}
	res.sendFile(join(publicDir, "index.html"));
});

// === 404 handler ===
app.use((req, res) => {
	res.status(404).json({ error: "Not found" });
});

// === Error handler ===
app.use((err, req, res, next) => {
	console.error("Server error:", err);
	res.status(500).json({
		error: "Внутренняя ошибка сервера",
		message: process.env.NODE_ENV === "development" ? err.message : undefined,
	});
});

// === Запуск сервера ===
app.listen(PORT, "0.0.0.0", () => {
	console.log(`ДокТур Ассистент сервер запущен на порту ${PORT}`);
	console.log(`CORS origin: ${CORS_ORIGIN}`);
});

export default app;