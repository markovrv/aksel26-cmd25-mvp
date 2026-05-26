import { useState, useCallback, useEffect } from "react";

/**
 * Компонент загрузки нескольких файлов и ввода текстового описания маршрута.
 * Поддерживает drag-and-drop, множественный выбор файлов.
 * Все загруженные файлы склеиваются в единый контекст при генерации.
 */
export default function UploadZone({
	onFilesChange,
	onTextChange,
	files,
	text,
	hasError,
}) {
	const [isDragOver, setIsDragOver] = useState(false);
	const [filesInfo, setFilesInfo] = useState([]);

	// Обработка drag-and-drop
	const handleDragOver = useCallback((e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragOver(true);
	}, []);

	const handleDragLeave = useCallback((e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragOver(false);
	}, []);

	const handleDrop = useCallback((e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragOver(false);

		const droppedFiles = e.dataTransfer?.files;
		if (droppedFiles && droppedFiles.length > 0) {
			processFiles(Array.from(droppedFiles));
		}
	}, []);

	// Обработка выбора файлов через клик
	const handleClick = useCallback(() => {
		const input = document.createElement("input");
		input.type = "file";
		input.multiple = true;
		input.accept = ".pdf,.docx,.doc,.png,.jpg,.jpeg";
		input.onchange = (e) => {
			if (e.target.files && e.target.files.length > 0) {
				processFiles(Array.from(e.target.files));
			}
		};
		input.click();
	}, []);

	// Валидация и обработка файлов
	const processFiles = (newFiles) => {
		const validTypes = [
			"application/pdf",
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			"application/msword",
			"image/png",
			"image/jpeg",
		];

		const validFiles = [];
		const errors = [];

		for (const file of newFiles) {
			// Проверка размера (10 МБ)
			if (file.size > 10 * 1024 * 1024) {
				errors.push(`Файл "${file.name}" превышает 10 МБ`);
				continue;
			}

			// Проверка типа файла
			if (!validTypes.includes(file.type)) {
				errors.push(`Файл "${file.name}" имеет неподдерживаемый формат`);
				continue;
			}

			// Проверка дубликатов
			const isDuplicate = filesInfo.some(f => f.name === file.name && f.size === file.size);
			if (isDuplicate) {
				errors.push(`Файл "${file.name}" уже добавлен`);
				continue;
			}

			validFiles.push(file);
		}

		// Показываем ошибки
		if (errors.length > 0) {
			alert(errors.join("\n"));
		}

		// Добавляем валидные файлы
		if (validFiles.length > 0) {
			const updatedFiles = [...filesInfo, ...validFiles.map(f => ({
				name: f.name,
				size: f.size,
				type: f.type,
			}))];
			setFilesInfo(updatedFiles);
			onFilesChange([...(files || []), ...validFiles]);
		}
	};

	// Удаление файла
	const handleRemoveFile = useCallback(
		(index) => (e) => {
			e.stopPropagation();
			const updatedInfo = filesInfo.filter((_, i) => i !== index);
			const updatedFiles = files ? files.filter((_, i) => i !== index) : [];
			setFilesInfo(updatedInfo);
			onFilesChange(updatedFiles.length > 0 ? updatedFiles : null);
		},
		[files, filesInfo, onFilesChange],
	);

	// Очистка при изменении files пропса извне
	useEffect(() => {
		if (!files || files.length === 0) {
			setFilesInfo([]);
		}
	}, [files]);

	// Классы для зоны загрузки
	const zoneClasses = `
    relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
    transition-all duration-200
    ${isDragOver ? "border-primary bg-hover-bg" : ""}
    ${filesInfo.length > 0 ? "border-accent bg-blue-50" : ""}
    ${hasError ? "border-error bg-error-bg" : "border-border"}
    ${!isDragOver && filesInfo.length === 0 && !hasError ? "hover:border-primary hover:bg-hover-bg" : ""}
  `;

	return (
		<div className="mb-6">
			{/* Заголовок секции */}
			<label className="block text-sm font-medium text-primary mb-3">
				Загрузите файлы (можно несколько)
			</label>

			{/* Зона drag-and-drop */}
			<div
				className={zoneClasses}
				onDragOver={handleDragOver}
				onDragLeave={handleDragLeave}
				onDrop={handleDrop}
				onClick={handleClick}
			>
				{/* Иконка загрузки */}
				<div className="mb-4 flex justify-center">
					<svg
						className={`w-12 h-12 ${filesInfo.length > 0 ? "text-accent" : "text-muted"}`}
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
					>
						<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
						<polyline points="17 8 12 3 7 8" />
						<line x1="12" y1="3" x2="12" y2="15" />
					</svg>
				</div>

				{/* Текст зоны */}
				<p className="text-sm text-muted mb-2">
					<span className="font-medium text-primary">Перетащите файлы сюда</span>{" "}
					или нажмите для выбора
				</p>
				<p className="text-xs text-muted">PDF, DOCX, PNG, JPG — до 10 МБ каждый, до 5 файлов</p>

				{/* Информация о загруженных файлах */}
				{filesInfo.length > 0 && (
					<div className="mt-4 space-y-2 max-w-md mx-auto">
						{filesInfo.map((info, index) => (
							<div
								key={index}
								className="flex items-center justify-center gap-3 px-4 py-3 bg-surface border border-border rounded-lg"
							>
								<svg
									className="w-5 h-5 text-accent flex-shrink-0"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
								>
									<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
									<polyline points="14 2 14 8 20 8" />
								</svg>
								<span className="text-sm text-primary truncate flex-1 text-left">
									{info.name}
								</span>
								<button
									type="button"
									onClick={handleRemoveFile(index)}
									className="text-muted hover:text-error transition-colors p-1"
									aria-label={`Удалить файл ${info.name}`}
								>
									✕
								</button>
							</div>
						))}
					</div>
				)}
			</div>

			{/* Текстовое поле описания */}
			<div className="mt-6">
				<label className="block text-sm font-medium text-primary mb-3">
					Описание маршрута
				</label>
				<textarea
					className={`
            w-full min-h-[120px] p-4 border rounded-md
            text-sm text-primary placeholder-muted
            resize-vertical font-sans
            transition-colors duration-200
            focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent
            ${hasError ? "border-error bg-error-bg" : "border-border hover:border-primary focus:border-primary"}
          `}
					placeholder="Или введите описание маршрута текстом..."
					value={text}
					onChange={(e) => onTextChange(e.target.value)}
				/>
			</div>
		</div>
	);
}


