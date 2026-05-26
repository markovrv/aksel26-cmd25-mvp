/**
 * Компонент отображения прогресса выполнения.
 * Показывает полосу прогресса и текст текущего этапа.
 */
export default function ProgressBar({ progress, stageLabel, status }) {
	// Определение статуса для отображения
	const isError = status === "error";
	const isComplete = status === "done";

	return (
		<div className="bg-surface rounded-xl shadow-sm p-8 mb-6">
			{/* Контейнер прогресса */}
			<div className="mb-4">
				{/* Фоновая полоса */}
				<div className="h-2 bg-border rounded-full overflow-hidden">
					{/* Заполненная часть */}
					<div
						className={`
              h-full rounded-full transition-all duration-500 ease-out
              ${isError ? "bg-error" : isComplete ? "bg-green-500" : "bg-accent"}
            `}
						style={{ width: `${progress}%` }}
					/>
				</div>

				{/* Подписи */}
				<div className="flex justify-between items-center mt-3">
					<span
						className={`text-sm font-medium ${isError ? "text-error" : "text-primary"}`}
					>
						{isError ? "Произошла ошибка" : stageLabel || "Обработка..."}
					</span>
					<span className="text-sm text-muted font-medium">{progress}%</span>
				</div>
			</div>

			{/* Блок ошибки */}
			{isError && (
				<div className="mt-4 p-4 bg-error-bg border border-error rounded-lg">
					<p className="text-sm text-error font-medium">
						При обработке запроса произошла ошибка. Попробуйте изменить
						параметры или повторить позже.
					</p>
				</div>
			)}

			{/* Этапы выполнения */}
			<div className="mt-6 pt-4 border-t border-border">
				<p className="text-xs text-muted mb-3 font-medium uppercase tracking-wide">
					Этапы выполнения
				</p>
				<div className="grid grid-cols-4 gap-2 text-xs">
					{[
						{ percent: 10, label: "Распознавание" },
						{ percent: 30, label: "Проектирование" },
						{ percent: 50, label: "Тех. карта" },
						{ percent: 65, label: "Текст" },
						{ percent: 75, label: "Инструкция" },
						{ percent: 82, label: "Интерактив" },
						{ percent: 90, label: "Схема" },
						{ percent: 100, label: "Архив" },
					].map((step, i) => (
						<div
							key={i}
							className={`
                text-center p-2 rounded
                ${
									progress >= step.percent
										? "bg-accent text-white"
										: "bg-hover-bg text-muted"
								}
              `}
						>
							{step.label}
						</div>
					))}
				</div>
			</div>
		</div>
	);
}