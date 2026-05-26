import { useState } from "react";

/**
 * Компонент интерактивного предпросмотра квиза и квеста.
 * tabs: school — «Квиз» и «Квест», students/adults — только «Квиз», experts — текстовое сообщение
 */
export default function InteractivePreview({ data, audience }) {
	const [activeTab, setActiveTab] = useState(
		audience === "school" ? "quiz" : "quiz",
	);
	const [quizAnswers, setQuizAnswers] = useState({});
	const [questCompleted, setQuestCompleted] = useState({});

	// Для экспертов — нет интерактивных материалов
	if (audience === "experts" || !data) {
		return (
			<div className="mt-8 pt-6 border-t border-border">
				<div className="text-center py-8">
					<svg
						className="w-12 h-12 mx-auto text-muted mb-4"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
					>
						<circle cx="12" cy="12" r="10" />
						<line x1="12" y1="8" x2="12" y2="12" />
						<line x1="12" y1="16" x2="12.01" y2="16" />
					</svg>
					<p className="text-muted text-sm">
						Интерактивные материалы не предусмотрены для данной аудитории
					</p>
				</div>
			</div>
		);
	}

	// Обработка выбора ответа в квизе
	const handleQuizAnswer = (questionId, optionIndex, isCorrect) => {
		setQuizAnswers((prev) => ({
			...prev,
			[questionId]: {
				selected: optionIndex,
				isCorrect,
				showExplanation: !isCorrect,
			},
		}));
	};

	// Переключение между квизом и квестом
	const renderTabs = () => {
		if (audience !== "school") return null;

		return (
			<div className="flex gap-2 mb-4">
				<button
					className={`
            px-4 py-2 rounded-md text-sm font-medium transition-colors
            ${
							activeTab === "quiz"
								? "bg-primary text-white"
								: "bg-hover-bg text-muted hover:bg-border"
						}
          `}
					onClick={() => setActiveTab("quiz")}
				>
					Квиз
				</button>
				<button
					className={`
            px-4 py-2 rounded-md text-sm font-medium transition-colors
            ${
							activeTab === "quest"
								? "bg-primary text-white"
								: "bg-hover-bg text-muted hover:bg-border"
						}
          `}
					onClick={() => setActiveTab("quest")}
				>
					Квест
				</button>
			</div>
		);
	};

	// Рендер квиза
	const renderQuiz = () => (
		<div className="space-y-4">
			{data.items?.map((item) => {
				const answer = quizAnswers[item.id];
				const isAnswered = answer !== undefined;

				return (
					<div
						key={item.id}
						className="bg-surface border border-border rounded-lg p-4"
					>
						<p className="text-sm font-medium text-primary mb-3">
							{item.id}. {item.text}
						</p>
						<div className="space-y-2">
							{item.options?.map((option, idx) => {
								let optionClass =
									"bg-hover-bg border-border hover:border-primary";

								if (isAnswered) {
									if (idx === item.correct) {
										optionClass = "bg-green-50 border-green-500 text-green-700";
									} else if (idx === answer.selected && !answer.isCorrect) {
										optionClass = "bg-error-bg border-error text-error";
									} else {
										optionClass = "bg-hover-bg border-border text-muted";
									}
								}

								return (
									<button
										key={idx}
										className={`
                      w-full text-left px-4 py-3 rounded-md text-sm
                      border transition-all duration-200
                      ${optionClass}
                      ${!isAnswered ? "cursor-pointer" : "cursor-default"}
                    `}
										onClick={() =>
											!isAnswered &&
											handleQuizAnswer(item.id, idx, idx === item.correct)
										}
										disabled={isAnswered}
									>
										{option}
									</button>
								);
							})}
						</div>

						{/* Объяснение при неправильном ответе */}
						{answer?.showExplanation && (
							<div className="mt-3 p-3 bg-blue-50 border border-accent/20 rounded-md">
								<p className="text-xs text-accent">
									<span className="font-medium">Правильный ответ:</span>{" "}
									{item.options[item.correct]}
								</p>
								{item.explanation && (
									<p className="text-xs text-muted mt-2">{item.explanation}</p>
								)}
							</div>
						)}

						{/* Объяснение при правильном ответе */}
						{answer?.isCorrect && item.explanation && (
							<div className="mt-3 p-3 bg-green-50 border border-green-500/20 rounded-md">
								<p className="text-xs text-green-700">{item.explanation}</p>
							</div>
						)}
					</div>
				);
			})}
		</div>
	);

	// Рендер квеста
	const renderQuest = () => (
		<div className="space-y-4">
			{data.quest_steps?.map((step) => (
				<div
					key={step.step}
					className="bg-surface border border-border rounded-lg p-4"
				>
					<div className="flex items-center gap-3 mb-3">
						<div
							className={`
              w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold
              ${questCompleted[step.step] ? "bg-green-500 text-white" : "bg-accent text-white"}
            `}
						>
							{questCompleted[step.step] ? "✓" : step.step}
						</div>
						<span className="text-sm font-semibold text-primary">
							{step.stop_name}
						</span>
					</div>

					<p className="text-sm text-primary ml-10 mb-2">{step.task}</p>

					<p className="text-xs text-muted ml-10 mb-3">
						<span className="font-medium text-primary">Подсказка:</span>{" "}
						{step.hint}
					</p>

					<button
						className={`
              ml-10 px-4 py-2 rounded-md text-sm font-medium transition-colors
              ${
								questCompleted[step.step]
									? "bg-primary text-white"
									: "bg-green-50 border border-green-500 text-green-700 hover:bg-green-500 hover:text-white"
							}
            `}
						onClick={() =>
							setQuestCompleted((prev) => ({ ...prev, [step.step]: true }))
						}
					>
						{questCompleted[step.step] ? "Выполнено ✓" : "Выполнено"}
					</button>
				</div>
			))}
		</div>
	);

	return (
		<div className="mt-8 pt-6 border-t border-border">
			<h3 className="text-lg font-semibold text-primary mb-4">
				Интерактивные материалы
			</h3>

			{renderTabs()}

			<div className="tab-content">
				{activeTab === "quiz" ? renderQuiz() : renderQuest()}
			</div>
		</div>
	);
}