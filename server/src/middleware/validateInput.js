/**
 * Валидация входных данных для генерации экскурсии.
 * Проверяет: наличие файла(ов) или текста, выбор всех параметров, размер файлов.
 */

// Допустимые значения
const VALID_AUDIENCE = ["school", "students", "adults", "experts"];
const VALID_FORM = ["pedestrian", "transport"];
const VALID_THEME = ["technological", "ecological", "historical"];

// Максимальный размер одного файла (10 МБ)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Максимальное количество файлов
const MAX_FILES = 5;

/**
 * Валидация входных данных.
 * @param {object} req - Express request
 * @param {object} res - Express response
 * @param {function} next - Next middleware
 */
export function validateInput(req, res, next) {
	const errors = [];

	// Проверка: файл(ы) или текст
	const files = req.files || [];
	const hasFile = files.length > 0;
	const hasText = req.body.route_text && req.body.route_text.trim() !== "";

	if (!hasFile && !hasText) {
		errors.push("Загрузите файл(ы) или введите описание маршрута");
	}

	// Проверка количества файлов
	if (files.length > MAX_FILES) {
		errors.push(`Максимальное количество файлов: ${MAX_FILES}`);
	}

	// Проверка размера каждого файла
	for (const file of files) {
		if (file.size > MAX_FILE_SIZE) {
			errors.push(`Файл "${file.originalname}" превышает максимальный размер 10 МБ`);
		}
	}

	// Проверка параметров
	const { audience, form, theme } = req.body;

	if (!audience) {
		errors.push("Выберите целевую аудиторию");
	} else if (!VALID_AUDIENCE.includes(audience)) {
		errors.push("Недопустимое значение целевой аудитории");
	}

	if (!form) {
		errors.push("Выберите форму перемещения");
	} else if (!VALID_FORM.includes(form)) {
		errors.push("Недопустимое значение формы перемещения");
	}

	if (!theme) {
		errors.push("Выберите тематику");
	} else if (!VALID_THEME.includes(theme)) {
		errors.push("Недопустимое значение тематики");
	}

	// Если есть ошибки — возвращаем 400
	if (errors.length > 0) {
		return res.status(400).json({
			status: "validation_error",
			errors,
		});
	}

	next();
}


export default validateInput;