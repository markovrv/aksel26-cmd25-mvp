import { useState, useCallback, useEffect } from "react";
import UploadZone from "./components/UploadZone";
import ParamsForm from "./components/ParamsForm";
import ProgressBar from "./components/ProgressBar";
import ResultBlock from "./components/ResultBlock";
import MyExcursions from "./components/MyExcursions";
import AdminLogin from "./components/AdminLogin";
import AdminPrompts from "./components/AdminPrompts";
// Real API calls instead of mock functions
const apiGenerate = async (payload) => {
  const formData = new FormData();
  formData.append("audience", payload.audience);
  formData.append("form", payload.form);
  formData.append("theme", payload.theme);
  formData.append("route_text", payload.route_text);

  // Добавляем все файлы (если есть)
  if (payload.files && payload.files.length > 0) {
    for (const file of payload.files) {
      formData.append("files", file);
    }
  }

  const response = await fetch("/api/generate", {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw new Error("Generate request failed");
  return response.json();
};


const apiStatus = async (jobId) => {
  const res = await fetch(`/api/status/${jobId}`);
  if (!res.ok) throw new Error("Status request failed");
  return res.json();
};

const apiResult = async (jobId) => {
  const res = await fetch(`/api/result/${jobId}`);
  if (!res.ok) throw new Error("Result request failed");
  return res.json();
};

/**
 * Точка входа приложения «ДокТур Ассистент».
 * Управляет состоянием формы, отправкой запросов, отображением прогресса и результатов.
 */
export default function App() {
	// === Состояние страницы ===
	// main | admin
	const [currentPage, setCurrentPage] = useState("main");
	const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
	const [adminCredentials, setAdminCredentials] = useState(null);

	// === Состояние формы ===
	const [files, setFiles] = useState(null); // массив File объектов
	const [routeText, setRouteText] = useState("");
	const [audience, setAudience] = useState("");
	const [form, setForm] = useState("");
	const [theme, setTheme] = useState("");


	// === Состояние процесса генерации ===
	const [isGenerating, setIsGenerating] = useState(false);
	const [jobId, setJobId] = useState(null);
	const [progress, setProgress] = useState(0);
	const [stageLabel, setStageLabel] = useState("");
	const [status, setStatus] = useState(null); // pending | processing | done | error
	const [error, setError] = useState(null);
	const [result, setResult] = useState(null);

	// === Обработчик просмотра сохранённой экскурсии ===
	const handleViewResult = useCallback((resultData) => {
		setResult(resultData);
		setError(null);
		setIsGenerating(false);
	}, []);

	// === Валидация формы ===
	const isFormValid = useCallback(() => {
		const hasInput = (files && files.length > 0) || routeText.trim() !== "";
		const hasAllParams = audience !== "" && form !== "" && theme !== "";
		return hasInput && hasAllParams;
	}, [files, routeText, audience, form, theme]);


	// === Обработчик отправки формы ===
	const handleGenerate = useCallback(async () => {
		if (!isFormValid()) return;

		setIsGenerating(true);
		setError(null);
		setResult(null);
		setProgress(0);
		setStageLabel("Распознаю описание маршрута...");
		setStatus("processing");

		try {
            // Запускаем реальную генерацию
            const { job_id } = await apiGenerate({
                files,
                audience,
                form,
                theme,
                route_text: routeText,
            });

            setJobId(job_id);

            // Polling статуса
            const pollInterval = setInterval(async () => {
                const statusData = await apiStatus(job_id);

                setStatus(statusData.status);
                setProgress(statusData.progress);
                setStageLabel(statusData.stage_label);

                if (statusData.status === "done") {
                    clearInterval(pollInterval);
                    const resultData = await apiResult(job_id);
                    setResult(resultData);
                    setIsGenerating(false);
                } else if (statusData.status === "error") {
                    clearInterval(pollInterval);
                    setError(statusData.error_msg || "Произошла ошибка");
                    setIsGenerating(false);
                }
            }, 2000);
		} catch (err) {
			setError("Ошибка при отправке запроса");
			setIsGenerating(false);
			setStatus("error");
		}
	}, [isFormValid, files, audience, form, theme, routeText]);


	// === Обработка входа администратора ===
	const handleAdminLogin = useCallback((credentials) => {
		setAdminCredentials(credentials);
		setIsAdminLoggedIn(true);
	}, []);

	const handleAdminLogout = useCallback(() => {
		sessionStorage.removeItem("admin_credentials");
		setAdminCredentials(null);
		setIsAdminLoggedIn(false);
	}, []);

	// === Проверка авторизации админа при загрузке ===
	useEffect(() => {
		const savedCredentials = sessionStorage.getItem("admin_credentials");
		if (savedCredentials) {
			setAdminCredentials(savedCredentials);
			setIsAdminLoggedIn(true);
		}
	}, []);

	// === Отрисовка админ-панели ===
	if (currentPage === "admin") {
		// Если ещё не авторизован — показываем форму входа
		if (!isAdminLoggedIn) {
			return <AdminLogin onLogin={handleAdminLogin} />;
		}
		// Если авторизован — показываем редактор промптов
		return (
			<AdminPrompts
				credentials={adminCredentials}
				onLogout={handleAdminLogout}
			/>
		);
	}

	// === Основная страница ===
	return (
		<div className="min-h-screen flex flex-col bg-bg">
			{/* === Шапка === */}
			<header className="bg-surface border-b border-border px-6 py-4 sticky top-0 z-10">
				<div className="max-w-6xl mx-auto flex justify-between items-center">
					<a href="/" className="text-xl font-bold text-primary">
						ДокТур Ассистент
					</a>
					<div className="flex items-center gap-3">
						<MyExcursions onViewResult={handleViewResult} />
						<button
							onClick={() => setCurrentPage("admin")}
							className="px-4 py-2.5 border border-border rounded-lg text-sm font-medium text-primary hover:bg-hover-bg hover:border-primary transition-colors"
						>
							Админ
						</button>
					</div>
				</div>
			</header>

			{/* === Основной контент === */}
			<main className="flex-1 px-6 py-12">
				<div className="max-w-6xl mx-auto">
					{/* Hero-секция */}
					<div
						className="relative text-center mb-12 rounded-2xl overflow-hidden bg-cover bg-center"
						style={{
							backgroundImage: "url('/hero.png')",
						}}
					>
						<div className="absolute inset-0 bg-gradient-to-b from-white/70 via-white/50 to-white/70" />
						<div className="relative z-10 py-20 px-8">
							<h1 className="text-4xl font-bold text-primary mb-4">
								ИИ-проектировщик промышленных экскурсий
							</h1>
							<p className="text-lg text-muted max-w-2xl mx-auto">
								Загрузите описание цеха — получите полный пакет документов по ГОСТ
								Р 50681-2010 за 5 минут
							</p>
						</div>
					</div>

					{/* Форма */}
					<div className="bg-surface rounded-xl shadow-sm p-8 mb-6">
						{/* Зона загрузки */}
						<UploadZone
							onFilesChange={setFiles}
							onTextChange={setRouteText}
							files={files}
							text={routeText}
						/>


						{/* Параметры */}
						<ParamsForm
							audience={audience}
							form={form}
							theme={theme}
							onAudienceChange={setAudience}
							onFormChange={setForm}
							onThemeChange={setTheme}
						/>

						{/* Кнопка генерации */}
						<button
							onClick={handleGenerate}
							disabled={!isFormValid() || isGenerating}
							className={`
                w-full py-4 rounded-lg font-semibold text-white
                transition-all duration-200
                ${
									isFormValid() && !isGenerating
										? "bg-primary hover:opacity-85 cursor-pointer"
										: "bg-muted cursor-not-allowed"
								}
              `}
						>
							{isGenerating ? "Идёт генерация..." : "Спроектировать экскурсию"}
						</button>
					</div>

					{/* Прогресс */}
					{isGenerating && (
						<ProgressBar
							progress={progress}
							stageLabel={stageLabel}
							status={status}
						/>
					)}

					{/* Результат */}
					{result && !isGenerating && <ResultBlock result={result} />}

					{/* Ошибка */}
					{error && !isGenerating && (
						<div className="bg-error-bg border border-error rounded-xl p-6">
							<p className="text-error font-medium">{error}</p>
						</div>
					)}
				</div>
			</main>

			{/* === Подвал === */}
			<footer className="bg-surface border-t border-border px-6 py-6">
				<div className="max-w-6xl mx-auto flex justify-between items-center text-sm">
					<p className="text-muted">
						Документы формируются по ГОСТ Р 50681-2010
					</p>
					<a href="#" className="text-accent hover:underline">
						Техподдержка
					</a>
					<p className="text-muted">API v1.0.0</p>
				</div>
			</footer>
		</div>
	);
}