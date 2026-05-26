/**
 * Скрипт наполнения базы демонстрационными данными.
 * Запуск: npm run seed
 */
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import sqlite3 from "sqlite3";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "../../../data/doktur.db");

const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE, (err) => {
	if (err) {
		console.error("Failed to open database:", err.message);
		console.error("Run `npm run init-db` first.");
		process.exit(1);
	}
});

const demoJob = {
	id: "demo-001",
	audience: "school",
	form: "pedestrian",
	theme: "technological",
	route_text: "Обзорная экскурсия по производственному цеху завода.",
};

const demoStops = [
	{
		job_id: "demo-001",
		stop_order: 1,
		segment: "Проходная → Центральный зал",
		stop_name: "Центральный зал сборки",
		object_of_show: "Конвейерная линия №1",
		duration_min: 15,
		distance_m: 0,
		main_info: "Главный сборочный конвейер, длина 120 м.",
		org_notes: "Группа располагается вдоль ограждения с правой стороны.",
		method_notes: "Показать нарастающий темп сборки.",
	},
	{
		job_id: "demo-001",
		stop_order: 2,
		segment: "Центральный зал → Участок сварки",
		stop_name: "Роботизированный сварочный пост",
		object_of_show: "Сварочные роботы Fanuc",
		duration_min: 10,
		distance_m: 30,
		main_info: "6 сварочных роботов, производительность 15 дет./мин.",
		org_notes: "Стоять за жёлтой линией безопасности.",
		method_notes: "Обратить внимание на синхронность движений.",
	},
	{
		job_id: "demo-001",
		stop_order: 3,
		segment: "Участок сварки → Окрасочный цех",
		stop_name: "Камера окраски",
		object_of_show: "Окрасочная камера с электростатикой",
		duration_min: 8,
		distance_m: 50,
		main_info: "Окраска методом электростатического напыления.",
		org_notes: "Наблюдать через смотровое окно.",
		method_notes: "Спросить, почему краска ложится равномерно.",
	},
	{
		job_id: "demo-001",
		stop_order: 4,
		segment: "Окрасочный цех → Склад готовой продукции",
		stop_name: "Зона упаковки и отгрузки",
		object_of_show: "Автоматическая линия упаковки",
		duration_min: 10,
		distance_m: 40,
		main_info: "Скорость упаковки: 30 изд./мин.",
		org_notes: "Не подходить к движущимся механизмам.",
		method_notes: "Подвести итог по количеству этапов производства.",
	},
];

db.serialize(() => {
	db.run("PRAGMA foreign_keys = ON;");

	const insertJob = db.prepare(
		`INSERT OR REPLACE INTO jobs (id, status, audience, form, theme, route_text)
     VALUES (?, 'done', ?, ?, ?, ?)`,
	);
	insertJob.run(
		demoJob.id,
		demoJob.audience,
		demoJob.form,
		demoJob.theme,
		demoJob.route_text,
	);
	insertJob.finalize();

	const insertStop = db.prepare(
		`INSERT INTO stops (job_id, stop_order, segment, stop_name, object_of_show, duration_min, distance_m, main_info, org_notes, method_notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
	);

	for (const s of demoStops) {
		insertStop.run(
			s.job_id,
			s.stop_order,
			s.segment,
			s.stop_name,
			s.object_of_show,
			s.duration_min,
			s.distance_m,
			s.main_info,
			s.org_notes,
			s.method_notes,
		);
	}
	insertStop.finalize();

	console.log("Demo data seeded successfully");
	console.log(`  Job: ${demoJob.id}`);
	console.log(`  Stops: ${demoStops.length}`);
});

db.close();
