import { useState, useCallback } from "react";

/**
 * Компонент "Мои экскурсии" — без авторизации.
 * Открывает модальное окно со списком всех завершённых экскурсий.
 * Кнопки: Удалить, Просмотр (загружает результат на главную).
 */
export default function MyExcursions({ onViewResult }) {
	const [isOpen, setIsOpen] = useState(false);
	const [excursions, setExcursions] = useState([]);
	const [loading, setLoading] = useState(false);
	const [deleting, setDeleting] = useState(null);

	// Загрузка списка экскурсий
	const fetchExcursions = useCallback(async () => {
		setLoading(true);
		try {
			const res = await fetch("/api/excursions");
			if (res.ok) {
				const data = await res.json();
				setExcursions(data);
			}
		} catch (err) {
			console.error("Failed to fetch excursions:", err);
		} finally {
			setLoading(false);
		}
	}, []);

	// Открытие модалки
	const handleOpen = () => {
		setIsOpen(true);
		fetchExcursions();
	};

	// Закрытие
	const handleClose = () => {
		setIsOpen(false);
	};

	// Удаление
	const handleDelete = async (id) => {
		if (!confirm("Удалить экскурсию? Все файлы будут безвозвратно удалены.")) return;
		setDeleting(id);
		try {
			const res = await fetch(`/api/excursions/${id}`, { method: "DELETE" });
			if (res.ok) {
				setExcursions((prev) => prev.filter((e) => e.id !== id));
			}
		} catch (err) {
			console.error("Failed to delete excursion:", err);
		} finally {
			setDeleting(null);
		}
	};

	// Просмотр — загружаем результат и закрываем модалку
	const handleView = async (id) => {
		try {
			const res = await fetch(`/api/result/${id}`);
			if (res.ok) {
				const resultData = await res.json();
				onViewResult(resultData);
				handleClose();
			}
		} catch (err) {
			console.error("Failed to load excursion result:", err);
		}
	};

	const audienceLabels = {
		school: "Школьники",
		students: "Студенты",
		adults: "Взрослые",
		experts: "Эксперты",
	};

	return (
		<>
			{/* Кнопка открытия */}
			<button
				onClick={handleOpen}
				className="px-4 py-2.5 border border-border rounded-lg text-sm font-medium text-primary hover:bg-hover-bg hover:border-primary transition-colors"
			>
				Мои экскурсии
			</button>

			{/* Модальное окно */}
			{isOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
					<div className="bg-surface rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col">
						{/* Шапка */}
						<div className="flex items-center justify-between px-6 py-4 border-b border-border">
							<h2 className="text-lg font-semibold text-primary">
								Мои экскурсии
							</h2>
							<button
								onClick={handleClose}
								className="p-2 text-muted hover:text-primary transition-colors"
							>
								<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
								</svg>
							</button>
						</div>

						{/* Список */}
						<div className="flex-1 overflow-y-auto p-6">
							{loading ? (
								<div className="text-center py-8 text-muted">Загрузка...</div>
							) : excursions.length === 0 ? (
								<div className="text-center py-8 text-muted">
									Ещё нет ни одной сгенерированной экскурсии
								</div>
							) : (
								<ul className="space-y-3">
									{excursions.map((exc) => (
										<li
											key={exc.id}
											className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-hover-bg transition-colors"
										>
											<div className="min-w-0 flex-1 mr-4">
												<div className="text-sm font-medium text-primary truncate">
													{exc.title}
												</div>
												<div className="text-xs text-muted mt-1 space-x-2">
													<span>{audienceLabels[exc.audience] || exc.audience}</span>
													<span>•</span>
													<span>{exc.form === "pedestrian" ? "Пешеходная" : "Транспортная"}</span>
													<span>•</span>
													<span>{exc.stops_count} точек</span>
													<span>•</span>
													<span>{exc.files_count} файлов</span>
													{exc.total_duration_min > 0 && (
														<>
															<span>•</span>
															<span>{exc.total_duration_min} мин</span>
														</>
													)}
												</div>
												<div className="text-xs text-muted mt-1">
													{new Date(exc.created_at).toLocaleString("ru-RU")}
												</div>
											</div>
											<div className="flex items-center gap-2 shrink-0">
												<button
													onClick={() => handleView(exc.id)}
													className="px-3 py-1.5 text-sm font-medium text-white bg-primary rounded-md hover:opacity-85 transition-opacity"
												>
													Просмотр
												</button>
												<button
													onClick={() => handleDelete(exc.id)}
													disabled={deleting === exc.id}
													className="px-3 py-1.5 text-sm font-medium text-error border border-error rounded-md hover:bg-error-bg transition-colors disabled:opacity-50"
												>
													{deleting === exc.id ? "..." : "Удалить"}
												</button>
											</div>
										</li>
									))}
								</ul>
							)}
						</div>
					</div>
				</div>
			)}
		</>
	);
}