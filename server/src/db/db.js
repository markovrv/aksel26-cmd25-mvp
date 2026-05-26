/**
 * Модуль работы с базой данных SQLite.
 * Использует асинхронный sqlite3 (осознанный выбор вместо better-sqlite3).
 * Все публичные методы возвращают Promise.
 */
import sqlite3 from "sqlite3";
import { readFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Путь к файлу базы данных
const DB_PATH = join(__dirname, "../../../data/doktur.db");

// Создаём директорию для данных, если её нет
mkdirSync(join(__dirname, "../../../data"), { recursive: true });

// Инициализация базы данных
const db = new sqlite3.Database(
	DB_PATH,
	sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
	(err) => {
		if (err) console.error("Error opening database:", err.message);
	},
);

// Включаем foreign keys
db.run("PRAGMA foreign_keys = ON;");

// Инициализируем схему
const schemaPath = join(__dirname, "schema.sql");
const schema = readFileSync(schemaPath, "utf-8");
db.exec(schema);

/**
 * Асинхронная обёртка для db.run.
 * @param {string} sql - SQL-запрос
 * @param {Array} params - параметры
 * @returns {Promise<object>} - результат (this)
 */
export function dbRun(sql, params = []) {
	return new Promise((resolve, reject) => {
		db.run(sql, params, function (err) {
			if (err) reject(err);
			else resolve(this);
		});
	});
}

/**
 * Асинхронная обёртка для db.get.
 * @param {string} sql - SQL-запрос
 * @param {Array} params - параметры
 * @returns {Promise<object|undefined>} - одна строка
 */
export function dbGet(sql, params = []) {
	return new Promise((resolve, reject) => {
		db.get(sql, params, (err, row) => {
			if (err) reject(err);
			else resolve(row);
		});
	});
}

/**
 * Асинхронная обёртка для db.all.
 * @param {string} sql - SQL-запрос
 * @param {Array} params - параметры
 * @returns {Promise<Array>} - массив строк
 */
export function dbAll(sql, params = []) {
	return new Promise((resolve, reject) => {
		db.all(sql, params, (err, rows) => {
			if (err) reject(err);
			else resolve(rows);
		});
	});
}

/**
 * Выполнение нескольких запросов в транзакции.
 * @param {Array<{sql: string, params: Array}>} queries - массив запросов
 * @returns {Promise<void>}
 */
export function dbTransaction(queries) {
	return new Promise((resolve, reject) => {
		db.serialize(() => {
			db.run("BEGIN TRANSACTION");
			try {
				for (const q of queries) {
					db.run(q.sql, q.params);
				}
				db.run("COMMIT", (err) => {
					if (err) reject(err);
					else resolve();
				});
			} catch (err) {
				db.run("ROLLBACK");
				reject(err);
			}
		});
	});
}

export default { dbRun, dbGet, dbAll, dbTransaction };
