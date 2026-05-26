/**
 * Моковый API для клиента — имитирует различные сценарии ответа сервера.
 * 4 режима: success, empty_file, transport_students, experts
 */

// Режим по умолчанию — можно менять через window.API_MODE
const getMode = () => window.API_MODE || "success";

// === Демо-данные для SVG-схемы ===
const generateDemoSvg = (form = "pedestrian") => {
	const fillColor = form === "transport" ? "#F59E0B" : "#0F172A";
	const startMarker =
		form === "transport"
			? '<text x="20" y="30" fill="#16A34A" font-weight="bold" font-size="14">🟢 Старт</text>'
			: "";
	const endMarker =
		form === "transport"
			? '<text x="20" y="590" fill="#EF4444" font-weight="bold" font-size="14">🔴 Финиш</text>'
			: "";
	const icon = form === "transport" ? "🚌" : "";

	let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 620" width="100%" height="auto">
    <defs>
      <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
        <path d="M0,0 L0,6 L9,3 z" fill="#0F172A"/>
      </marker>
    </defs>
    ${startMarker}`;

	const stops = [
		{ name: "Главная проходная", info: "Первый осмотр территории" },
		{ name: "Плавильный цех", info: "Мощность 50 тонн/час" },
		{ name: "Литейный участок", info: "Автоматическая линия" },
		{ name: "Обрабатывающий центр", info: "CNC-станки" },
		{ name: "Сборочный цех", info: "Ручная и автоматическая сборка" },
		{ name: "Контроль качества", info: "Автоматическая проверка" },
		{ name: "Выход", info: "Завершение экскурсии" },
	];

	stops.forEach((stop, i) => {
		const x = i % 2 === 0 ? 80 : 480;
		const y = 80 + i * 80;

		svg += `
      <circle cx="${x}" cy="${y}" r="14" fill="${fillColor}"/>
      <text x="${x}" y="${y + 5}" text-anchor="middle" fill="white" font-size="12" font-weight="600">${icon || i + 1}</text>
      <title>${stop.name}: ${stop.info}</title>
      <text x="${x + 20}" y="${y - 5}" font-size="12" fill="#1E293B">${i + 1}. ${stop.name}</text>`;

		if (i < stops.length - 1) {
			const nextX = i % 2 === 0 ? 80 : 480;
			const nextY = 80 + (i + 1) * 80;
			const midX = (x + nextX) / 2;

			svg += `
      <line x1="${x}" y1="${y + 14}" x2="${nextX}" y2="${nextY - 14}" stroke="#0F172A" stroke-width="2" marker-end="url(#arrow)"/>
      <text x="${midX}" y="${(y + nextY) / 2}" text-anchor="middle" font-size="10" fill="#64748B">${15 + i * 5} м</text>`;
		}
	});

	svg += endMarker + "</svg>";
	return svg;
};

// === Демо-квиз для students ===
const generateDemoQuiz = (audience) => {
	if (audience === "experts") return null;

	const quizItems =
		audience === "school"
			? [
					{
						id: 1,
						text: "Какая температура плавки металла в главной печи?",
						options: ["800°C", "1200°C", "1600°C", "2000°C"],
						correct: 2,
						explanation:
							"В плавильном цеху используется электродуговая печь с температурой плавки до 1600°C.",
					},
					{
						id: 2,
						text: "Сколько деталей выпускает обрабатывающий центр за час?",
						options: ["50", "100", "200", "300"],
						correct: 2,
						explanation:
							"Обрабатывающий центр с ЧПУ производит 200 деталей в час.",
					},
					{
						id: 3,
						text: "Какой процент автоматизации на литейном участке?",
						options: ["40%", "60%", "80%", "95%"],
						correct: 3,
						explanation: "Литейный участок автоматизирован на 95%.",
					},
					{
						id: 4,
						text: "Что проверяется на этапе контроля качества?",
						options: [
							"Только размеры",
							"Только внешний вид",
							"Все параметры",
							"Только вес",
						],
						correct: 2,
						explanation:
							"Контроль качества включает проверку всех геометрических и физических параметров.",
					},
					{
						id: 5,
						text: "Как долго длится полный цикл сборки?",
						options: ["5 минут", "15 минут", "30 минут", "1 час"],
						correct: 2,
						explanation:
							"Полный цикл сборки одного изделия занимает около 30 минут.",
					},
				]
			: audience === "students"
				? [
						{
							id: 1,
							text: "Какая максимальная температура в плавильном цеху?",
							options: ["1200°C", "1600°C", "2000°C", "2500°C"],
							correct: 1,
							explanation: "Температура плавки стали достигает 1600°C.",
						},
						{
							id: 2,
							text: "Какая производительность обрабатывающего центра?",
							options: ["100", "150", "200", "250"],
							correct: 2,
							explanation: "CNC-станок производит 200 деталей в час.",
						},
						{
							id: 3,
							text: "Какой процент брака на этапе контроля качества?",
							options: ["0.5%", "1%", "2%", "5%"],
							correct: 0,
							explanation:
								"Процент брака составляет менее 0.5% благодаря автоматическому контролю.",
						},
					]
				: [
						{
							id: 1,
							text: "Какова производительность главной производственной линии?",
							options: ["50 т/час", "100 т/час", "150 т/час", "200 т/час"],
							correct: 1,
							explanation:
								"Производительность линии составляет 100 тонн в час.",
						},
						{
							id: 2,
							text: "Какой уровень автоматизации производства?",
							options: ["40%", "60%", "75%", "85%"],
							correct: 3,
							explanation: "Уровень автоматизации предприятия составляет 85%.",
						},
					];

	return {
		version: "1.0",
		type: audience === "school" ? "quest" : "quiz",
		audience,
		excursion_title: "Промышленная экскурсия",
		generated_at: new Date().toISOString(),
		items: quizItems,
		quest_steps:
			audience === "school"
				? [
						{
							step: 1,
							stop_name: "Главная проходная",
							task: "Найди и сфотографируй стенд с историей предприятия",
							hint: "Расположен слева от входа",
							answer_keyword: "история",
						},
						{
							step: 2,
							stop_name: "Плавильный цех",
							task: "Запиши температуру плавки металла на табличке у печи",
							hint: "Табличка на правой стене",
							answer_keyword: "1600",
						},
						{
							step: 3,
							stop_name: "Сборочный цех",
							task: "Сосчитай количество рабочих на главной линии сборки",
							hint: "Главная линия в центре",
							answer_keyword: "12",
						},
					]
				: [],
	};
};

// === Список файлов для разных аудиторий ===
const getFilesList = (audience) => {
	const base = [
		{
			name: "tech_card.html",
			label: "Технологическая карта",
			ext: "html",
			size_kb: 450,
		},
		{
			name: "tech_card.md",
			label: "Технологическая карта",
			ext: "md",
			size_kb: 320,
		},
		{
			name: "guide_text.html",
			label: "Контрольный текст",
			ext: "html",
			size_kb: 280,
		},
		{
			name: "guide_text.md",
			label: "Контрольный текст",
			ext: "md",
			size_kb: 190,
		},
		{
			name: "instructions.html",
			label: "Инструкция для экскурсантов",
			ext: "html",
			size_kb: 120,
		},
		{
			name: "instructions.md",
			label: "Инструкция для экскурсантов",
			ext: "md",
			size_kb: 85,
		},
		{ name: "route_map.svg", label: "Схема маршрута", ext: "svg", size_kb: 0 },
	];

	if (audience !== "experts") {
		base.push({
			name: "interactive.json",
			label: "Интерактивные материалы",
			ext: "json",
			size_kb: 0,
		});
	}

	return base;
};

// === Основные mock-функции ===
export const mockGenerate = async (params) => {
	await new Promise((r) => setTimeout(r, 500)); // Имитация задержки сети
	return { job_id: "demo-" + Date.now(), status: "pending", eta_seconds: 60 };
};

export const mockStatus = async (jobId, progress = 0) => {
	const stages = [
		{
			stage: "parsing",
			stage_label: "Распознаю описание маршрута...",
			progress: 10,
		},
		{
			stage: "designing_route",
			stage_label: "Проектирую маршрут по ГОСТ...",
			progress: 30,
		},
		{
			stage: "generating_tech_card",
			stage_label: "Составляю технологическую карту...",
			progress: 50,
		},
		{
			stage: "generating_guide_text",
			stage_label: "Пишу контрольный текст экскурсовода...",
			progress: 65,
		},
		{
			stage: "generating_instructions",
			stage_label: "Формирую инструкцию для экскурсантов...",
			progress: 75,
		},
		{
			stage: "generating_interactive",
			stage_label: "Создаю интерактивные материалы...",
			progress: 82,
		},
		{
			stage: "generating_map",
			stage_label: "Строю схему маршрута...",
			progress: 90,
		},
		{ stage: "packing_zip", stage_label: "Упаковываю архив...", progress: 100 },
	];

	const currentStage =
		stages[Math.min(Math.floor(progress / 12.5), stages.length - 1)];

	return {
		job_id: jobId,
		status: progress >= 100 ? "done" : "processing",
		...currentStage,
		error_msg: null,
	};
};

export const mockResult = async (
	jobId,
	audience = "students",
	form = "pedestrian",
) => {
	const files = getFilesList(audience);
	const interactiveData = generateDemoQuiz(audience);
	const svgContent = generateDemoSvg(form);

	return {
		status: "done",
		excursion_title: "Промышленная экскурсия по металлургическому заводу",
		total_duration_min: 135,
		stops_count: 7,
		files: files.map((f) => ({
			name: f.name,
			url: `/storage/jobs/${jobId}/${f.name}`,
			size_kb: f.size_kb,
			label: f.label,
			ext: f.ext,
		})),
		interactive_json_preview: interactiveData,
		zip_url: `/storage/jobs/${jobId}/excursion_${jobId}.zip`,
		svg_content: svgContent,
	};
};

export const mockValidationError = async () => {
	return {
		status: "validation_error",
		errors: ["Загрузите файл или введите описание маршрута"],
	};
};

// Функция для демонстрации разных состояний
export const triggerDemoState = (state) => {
	const states = {
		success: { progress: 100, audience: "students", form: "pedestrian" },
		transport_students: {
			progress: 100,
			audience: "students",
			form: "transport",
		},
		experts: { progress: 100, audience: "experts", form: "pedestrian" },
		progress_30: { progress: 30, audience: "students", form: "pedestrian" },
		progress_65: { progress: 65, audience: "students", form: "pedestrian" },
		progress_90: { progress: 90, audience: "students", form: "pedestrian" },
	};

	return states[state] || states.success;
};

export default {
	mockGenerate,
	mockStatus,
	mockResult,
	mockValidationError,
	triggerDemoState,
	generateDemoSvg,
	generateDemoQuiz,
	getFilesList,
};