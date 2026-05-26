/**
 * Скрипт инициализации базы данных.
 * Создаёт файл БД и применяет schema.sql.
 * Запуск: npm run init-db
 */
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import sqlite3 from "sqlite3";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "../../../data/doktur.db");
const SCHEMA_PATH = join(__dirname, "schema.sql");

const db = new sqlite3.Database(
	DB_PATH,
	sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
	(err) => {
		if (err) {
			console.error("Failed to create database:", err.message);
			process.exit(1);
		}
	},
);

db.serialize(() => {
	db.run("PRAGMA foreign_keys = ON;");

	const schema = readFileSync(SCHEMA_PATH, "utf-8");
	db.exec(schema, (err) => {
		if (err) {
			console.error("Failed to apply schema:", err.message);
			process.exit(1);
		}
		console.log("Database initialized successfully");
		console.log("Path:", DB_PATH);
	});
});

db.close();
