import { useState } from "react";

/**
 * Форма выбора параметров экскурсии.
 * Три select: аудитория, форма перемещения, тематика.
 */
export default function ParamsForm({
	audience,
	form,
	theme,
	onAudienceChange,
	onFormChange,
	onThemeChange,
}) {
	const [focusedSelect, setFocusedSelect] = useState(null);

	// Варианты для каждого select
	const audienceOptions = [
		{ value: "", label: "Выберите..." },
		{ value: "school", label: "Школьники" },
		{ value: "students", label: "Студенты" },
		{ value: "adults", label: "Взрослые" },
		{ value: "experts", label: "Эксперты" },
	];

	const formOptions = [
		{ value: "", label: "Выберите..." },
		{ value: "pedestrian", label: "Пешеходная" },
		{ value: "transport", label: "Транспортная" },
	];

	const themeOptions = [
		{ value: "", label: "Выберите..." },
		{ value: "technological", label: "Технологическая" },
		{ value: "ecological", label: "Экологическая" },
		{ value: "historical", label: "Историческая" },
	];

	// Кастомный select с иконкой стрелки
	const renderSelect = (id, label, options, value, onChange) => (
		<div>
			<label
				htmlFor={id}
				className="block text-sm font-medium text-primary mb-3"
			>
				{label}
			</label>
			<div className="relative">
				<select
					id={id}
					className={`
            w-full appearance-none px-4 py-3 pr-10
            border rounded-md text-sm font-sans
            bg-surface cursor-pointer
            transition-colors duration-200
            focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent
            ${focusedSelect === id ? "border-primary" : "border-border hover:border-primary"}
          `}
					value={value}
					onChange={(e) => onChange(e.target.value)}
					onFocus={() => setFocusedSelect(id)}
					onBlur={() => setFocusedSelect(null)}
				>
					{options.map((opt) => (
						<option key={opt.value} value={opt.value}>
							{opt.label}
						</option>
					))}
				</select>
				{/* Иконка стрелки */}
				<svg
					className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
				>
					<polyline points="6 9 12 15 18 9" />
				</svg>
			</div>
		</div>
	);

	return (
		<div className="mb-6">
			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				{renderSelect(
					"audience",
					"Целевая аудитория",
					audienceOptions,
					audience,
					onAudienceChange,
				)}
				{renderSelect(
					"form",
					"Форма перемещения",
					formOptions,
					form,
					onFormChange,
				)}
				{renderSelect("theme", "Тематика", themeOptions, theme, onThemeChange)}
			</div>
		</div>
	);
}