import { useState } from "react";

/**
 * Форма входа в админ-панель.
 * Использует Basic Auth для авторизации.
 */
export default function AdminLogin({ onLogin }) {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [isLoading, setIsLoading] = useState(false);

	const handleSubmit = async (e) => {
		e.preventDefault();
		setError("");
		setIsLoading(true);

		try {
			// Формируем Basic Auth credentials
			const credentials = btoa(`${username}:${password}`);

			// Пробуем получить список промптов для проверки авторизации
			const response = await fetch("/api/admin/prompts", {
				headers: {
					Authorization: `Basic ${credentials}`,
				},
			});

			if (response.ok) {
				// Сохраняем credentials в sessionStorage
				sessionStorage.setItem("admin_credentials", credentials);
				onLogin(credentials);
			} else {
				setError("Неверный логин или пароль");
			}
		} catch (err) {
			setError("Ошибка соединения с сервером");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-bg px-4">
			<div className="bg-surface rounded-xl shadow-sm p-8 w-full max-w-sm">
				{/* Заголовок */}
				<div className="text-center mb-8">
					<h1 className="text-2xl font-bold text-primary mb-2">Админ-панель</h1>
					<p className="text-sm text-muted">Введите учётные данные для входа</p>
				</div>

				{/* Форма */}
				<form onSubmit={handleSubmit}>
					<div className="mb-4">
						<label
							htmlFor="username"
							className="block text-sm font-medium text-primary mb-2"
						>
							Логин
						</label>
						<input
							id="username"
							type="text"
							value={username}
							onChange={(e) => setUsername(e.target.value)}
							className="w-full px-4 py-3 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
							placeholder="admin"
							required
						/>
					</div>

					<div className="mb-6">
						<label
							htmlFor="password"
							className="block text-sm font-medium text-primary mb-2"
						>
							Пароль
						</label>
						<input
							id="password"
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							className="w-full px-4 py-3 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
							placeholder="••••••"
							required
						/>
					</div>

					{/* Ошибка */}
					{error && (
						<div className="mb-4 p-3 bg-error-bg border border-error rounded-md">
							<p className="text-sm text-error">{error}</p>
						</div>
					)}

					{/* Кнопка входа */}
					<button
						type="submit"
						disabled={isLoading}
						className="w-full py-3 bg-primary text-white rounded-lg font-semibold hover:opacity-85 transition-opacity disabled:opacity-50"
					>
						{isLoading ? "Вход..." : "Войти"}
					</button>
				</form>
			</div>
		</div>
	);
}