/**
 * Компонент отображения результатов: SVG-схема, файлы, кнопка скачивания, интерактивный предпросмотр.
 */
import InteractivePreview from "./InteractivePreview";

export default function ResultBlock({ result }) {
	if (!result) return null;

	const {
		files,
		interactive_json_preview,
		zip_url,
		svg_content,
		excursion_title,
		total_duration_min,
		stops_count,
	} = result;

	// Определяем расширение и иконку по имени файла
	const getFileIcon = (fileName) => {
		const ext = fileName?.split(".").pop()?.toLowerCase() || "";
		const icons = {
			html: { bg: "bg-yellow-100", text: "text-yellow-800", label: "HTML" },
			md: { bg: "bg-blue-100", text: "text-blue-800", label: "MD" },
			svg: { bg: "bg-green-100", text: "text-green-800", label: "SVG" },
			json: { bg: "bg-purple-100", text: "text-purple-800", label: "JSON" },
			zip: { bg: "bg-gray-100", text: "text-gray-800", label: "ZIP" },
		};
		return (
			icons[ext] || {
				bg: "bg-gray-100",
				text: "text-gray-800",
				label: ext?.toUpperCase() || "FILE",
			}
		);
	};

	// Форматирование размера файла
	const formatSize = (kb) => {
		if (!kb) return "";
		if (kb >= 1024) return `${(kb / 1024).toFixed(1)} МБ`;
		return `${kb} КБ`;
	};

	return (
		<div className="bg-surface rounded-xl shadow-sm p-8">
			{/* Заголовок и мета-информация */}
			<div className="flex justify-between items-start pb-4 mb-6 border-b border-border">
				<div>
					<h2 className="text-xl font-semibold text-primary">
						Результат проектирования
					</h2>
					{excursion_title && (
						<p className="text-sm text-muted mt-1">{excursion_title}</p>
					)}
				</div>
				<div className="text-right text-sm text-muted">
					<span className="font-medium text-primary">{stops_count}</span> точек
					•{" "}
					<span className="font-medium text-primary">{total_duration_min}</span>{" "}
					мин
				</div>
			</div>

			{/* Контент: SVG и файлы */}
			<div className="space-y-8">
				{/* SVG-схема маршрута */}
				<div>
					<h3 className="text-base font-semibold text-primary mb-3">
						Схема маршрута
					</h3>
					<div
						className="bg-hover-bg rounded-lg p-6 flex items-center justify-center overflow-hidden"
						dangerouslySetInnerHTML={{ __html: svg_content }}
					/>
				</div>

				{/* Список файлов */}
				<div>
					<h3 className="text-base font-semibold text-primary mb-3">
						Сгенерированные документы
					</h3>
					<ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 mb-6">
						{files?.map((file, idx) => {
							const icon = getFileIcon(file.name);
							return (
								<li
									key={idx}
									className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-hover-bg transition-colors"
								>
									<div className="flex items-center gap-3">
										<div
											className={`w-8 h-8 rounded flex items-center justify-center text-xs font-semibold ${icon.bg} ${icon.text}`}
										>
											{icon.label}
										</div>
										<div>
											<div className="text-sm text-primary">{file.name}</div>
											<div className="text-xs text-muted">
												{file.name}
												{file.size_kb > 0 && ` • ${formatSize(file.size_kb)}`}
											</div>
										</div>
									</div>
									<a
										href={file.url}
										download
										className="px-3 py-2 text-sm font-medium text-primary border border-border rounded-md hover:bg-hover-bg transition-colors"
									>
										Скачать
									</a>
								</li>
							);
						})}

					</ul>

					{/* Кнопка скачивания всего */}
					{zip_url && (
						<a
							href={zip_url}
							download
							className="block w-full py-4 bg-accent text-white text-center rounded-lg font-semibold hover:opacity-90 transition-opacity"
						>
							Скачать всё (ZIP)
						</a>
					)}
				</div>
			</div>

			{/* Интерактивные материалы */}
			<InteractivePreview
				data={interactive_json_preview}
				audience={interactive_json_preview?.audience}
			/>
		</div>
	);
}