import { useState, useEffect } from "react";

/**
 * Компонент редактирования промптов в админ-панели.
 * Показывает таблицу промптов и позволяет редактировать каждый.
 */
export default function AdminPrompts({ credentials, onLogout }) {
	const [prompts, setPrompts] = useState([]);
	const [selectedPrompt, setSelectedPrompt] = useState(null);
	const [editedText, setEditedText] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [successMessage, setSuccessMessage] = useState("");

	// Загрузка списка промптов
	useEffect(() => {
		loadPrompts();
	}, []);

	const loadPrompts = async () => {
		setIsLoading(true);
		try {
			const response = await fetch("/api/admin/prompts", {
				headers: {
					Authorization: `Basic ${credentials}`,
				},
			});

			if (response.ok) {
				const data = await response.json();
				setPrompts(data);
			} else if (response.status === 401) {
				onLogout();
			}
		} catch (err) {
			console.error("Ошибка загрузки промптов:", err);
		} finally {
			setIsLoading(false);
		}
	};

	// Открытие редактора
	const handleEdit = (prompt) => {
		setSelectedPrompt(prompt);
		setEditedText(prompt.system_text);
		setSuccessMessage("");
	};

	// Отмена редактирования
	const handleCancel = () => {
		setSelectedPrompt(null);
		setEditedText("");
	};

	// Сохранение изменений
	const handleSave = async () => {
		if (!selectedPrompt) return;

		setIsSaving(true);
		try {
			const response = await fetch(`/api/admin/prompts/${selectedPrompt.key}`, {
				method: "PUT",
				headers: {
					Authorization: `Basic ${credentials}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ system_text: editedText }),
			});

			if (response.ok) {
				const updated = await response.json();
				setPrompts((prev) =>
					prev.map((p) => (p.key === updated.key ? updated : p)),
				);
				setSelectedPrompt(null);
				setEditedText("");
				setSuccessMessage("Промпт успешно сохранён");
				setTimeout(() => setSuccessMessage(""), 3000);
			} else if (response.status === 401) {
				onLogout();
			}
		} catch (err) {
			console.error("Ошибка сохранения:", err);
		} finally {
			setIsSaving(false);
		}
	};

	// Форматирование даты
	const formatDate = (dateStr) => {
		const date = new Date(dateStr);
		return date.toLocaleString("ru-RU", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});
	};

	// Обрезка текста для preview
	const truncateText = (text, maxLength = 100) => {
		if (!text) return "";
		return text.length > maxLength
			? text.substring(0, maxLength) + "..."
			: text;
	};

	return (
		<div className="min-h-screen bg-bg">
			{/* Шапка */}
			<header className="bg-surface border-b border-border px-6 py-4">
				<div className="max-w-4xl mx-auto flex justify-between items-center">
					<div>
						<h1 className="text-lg font-bold text-primary">Админ-панель</h1>
						<p className="text-xs text-muted">Редактирование LLM-промптов</p>
					</div>
					<button
						onClick={onLogout}
						className="px-4 py-2 text-sm font-medium text-primary border border-border rounded-lg hover:bg-hover-bg transition-colors"
					>
						Выйти
					</button>
				</div>
			</header>

			{/* Контент */}
			<main className="max-w-4xl mx-auto px-6 py-8">
				{/* Уведомление об успехе */}
				{successMessage && (
					<div className="mb-6 p-4 bg-green-50 border border-green-500 rounded-lg">
						<p className="text-sm text-green-700 font-medium">
							{successMessage}
						</p>
					</div>
				)}

				{isLoading ? (
					<div className="text-center py-12">
						<p className="text-muted">Загрузка...</p>
					</div>
				) : selectedPrompt ? (
					/* Редактор промпта */
					<div className="bg-surface rounded-xl shadow-sm p-6">
						<div className="flex justify-between items-center mb-4">
							<h2 className="text-lg font-semibold text-primary">
								Редактирование:{" "}
								<span className="text-accent">{selectedPrompt.key}</span>
							</h2>
							<button
								onClick={handleCancel}
								className="text-sm text-muted hover:text-primary transition-colors"
							>
								← Назад к списку
							</button>
						</div>

						<p className="text-sm text-muted mb-4">
							Последнее изменение: {formatDate(selectedPrompt.updated_at)} (
							{selectedPrompt.updated_by})
						</p>

						<textarea
							value={editedText}
							onChange={(e) => setEditedText(e.target.value)}
							className="w-full min-h-[400px] p-4 border border-border rounded-md font-mono text-sm leading-relaxed resize-vertical focus:outline-none focus:ring-2 focus:ring-accent"
						/>

						<div className="flex justify-end gap-3 mt-4">
							<button
								onClick={handleCancel}
								className="px-6 py-3 text-sm font-medium text-primary border border-border rounded-lg hover:bg-hover-bg transition-colors"
							>
								Отмена
							</button>
							<button
								onClick={handleSave}
								disabled={isSaving}
								className="px-6 py-3 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
							>
								{isSaving ? "Сохранение..." : "Сохранить"}
							</button>
						</div>
					</div>
				) : (
					/* Таблица промптов */
					<div className="bg-surface rounded-xl shadow-sm overflow-hidden">
						<table className="w-full">
							<thead>
								<tr className="bg-hover-bg">
									<th className="px-6 py-4 text-left text-xs font-semibold text-primary uppercase tracking-wide">
										Ключ
									</th>
									<th className="px-6 py-4 text-left text-xs font-semibold text-primary uppercase tracking-wide">
										Превью
									</th>
									<th className="px-6 py-4 text-left text-xs font-semibold text-primary uppercase tracking-wide">
										Обновлено
									</th>
									<th className="px-6 py-4 text-left text-xs font-semibold text-primary uppercase tracking-wide">
										Автор
									</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border">
								{prompts.map((prompt) => (
									<tr
										key={prompt.key}
										onClick={() => handleEdit(prompt)}
										className="hover:bg-hover-bg cursor-pointer transition-colors"
									>
										<td className="px-6 py-4">
											<span className="text-sm font-mono text-accent">
												{prompt.key}
											</span>
										</td>
										<td className="px-6 py-4">
											<span className="text-sm text-muted">
												{truncateText(prompt.system_text)}
											</span>
										</td>
										<td className="px-6 py-4">
											<span className="text-sm text-muted">
												{formatDate(prompt.updated_at)}
											</span>
										</td>
										<td className="px-6 py-4">
											<span
												className={`text-sm px-2 py-1 rounded ${
													prompt.updated_by === "admin"
														? "bg-blue-100 text-blue-800"
														: "bg-gray-100 text-gray-800"
												}`}
											>
												{prompt.updated_by}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</main>
		</div>
	);
}