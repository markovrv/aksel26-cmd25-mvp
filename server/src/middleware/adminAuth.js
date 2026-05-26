/**
 * Middleware авторизации для админ-панели.
 * Проверяет Basic Auth заголовок.
 */

// Сравнение логина и пароля с .env
const ADMIN_LOGIN = process.env.ADMIN_LOGIN || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

/**
 * Проверка Basic Auth.
 * @param {object} req - Express request
 * @param {object} res - Express response
 * @param {function} next - Next middleware
 */
export function adminAuth(req, res, next) {
	const authHeader = req.headers.authorization;

	if (!authHeader || !authHeader.startsWith("Basic ")) {
		return res.status(401).json({ error: "Требуется авторизация" });
	}

	// Декодируем credentials
	const base64Credentials = authHeader.slice(6);
	const credentials = Buffer.from(base64Credentials, "base64").toString(
		"utf-8",
	);
	const [login, password] = credentials.split(":");

	if (login !== ADMIN_LOGIN || password !== ADMIN_PASSWORD) {
		return res.status(401).json({ error: "Неверный логин или пароль" });
	}

	next();
}

export default adminAuth;