-- Схема базы данных ДокТур Ассистент
-- SQLite 3

-- === Таблица задач (jobs) ===
CREATE TABLE IF NOT EXISTS jobs (
  id          TEXT PRIMARY KEY,
  status      TEXT NOT NULL DEFAULT 'pending',
  -- pending | processing | done | error
  stage       TEXT,
  stage_label TEXT,
  progress    INTEGER DEFAULT 0,
  audience    TEXT NOT NULL,
  -- school | students | adults | experts
  form        TEXT NOT NULL,
  -- pedestrian | transport
  theme       TEXT NOT NULL,
  -- technological | ecological | historical
  route_text  TEXT,
  file_path   TEXT,
  result_json TEXT,
  error_msg   TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- === Таблица точек маршрута (stops) ===
CREATE TABLE IF NOT EXISTS stops (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id         TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  stop_order     INTEGER NOT NULL,
  segment        TEXT,
  stop_name      TEXT,
  object_of_show TEXT,
  duration_min   INTEGER,
  distance_m     INTEGER,
  main_info      TEXT,
  org_notes      TEXT,
  method_notes   TEXT
);

-- === Таблица сгенерированных документов (documents) ===
CREATE TABLE IF NOT EXISTS documents (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id    TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  doc_type  TEXT NOT NULL,
  -- tech_card | guide_text | instructions | route_map | interactive
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  size_kb   INTEGER
);

-- === Таблица LLM-промптов (prompts) ===
CREATE TABLE IF NOT EXISTS prompts (
  key         TEXT PRIMARY KEY,
  -- designRoute | generateTechCard | generateGuideText | generateInstructions | generateInteractive
  system_text TEXT NOT NULL,
  updated_at  TEXT DEFAULT (datetime('now')),
  updated_by  TEXT DEFAULT 'system'
  -- system | admin
);

-- === Индексы ===
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_stops_job ON stops(job_id);
CREATE INDEX IF NOT EXISTS idx_documents_job ON documents(job_id);

-- === Начальные промпты ===
INSERT OR IGNORE INTO prompts (key, system_text) VALUES
('designRoute', 'Ты — методист-проектировщик промышленных экскурсий. Твоя задача — спроектировать экскурсию по промышленному предприятию в строгом соответствии с правилами, указанными ниже.

ОПИСАНИЕ ОБЪЕКТА И МАРШРУТА:
{extracted_text}

ПАРАМЕТРЫ ЭКСКУРСИИ:
- Целевая аудитория: {audience_label}
- Форма перемещения: {form_label}
- Тематика: {theme_label}

=== ОБЯЗАТЕЛЬНЫЕ ПРАВИЛА ПРОЕКТИРОВАНИЯ (ГОСТ Р 50681-2010) ===

1. МАРШРУТ (п. 6.6, п. 3.12):
   - Маршрут — логически связанная последовательность объектов показа от точки сбора до точки завершения
   - Точки осмотра выбираются по принципу тематического единства
   - Количество точек остановки: 4–7 (пешеходные), 3–5 (транспортные)
   - Структура: от общего к частному: обзорная точка → конкретные объекты → завершение
   - Каждый переход: расстояние (м) + время в пути (мин)

2. ТЕХНОЛОГИЧЕСКАЯ КАРТА (п. 3.11, Приложение Д) — для каждой точки:
   - Участок перемещения: откуда → куда
   - Место остановки: название точки
   - Объект показа: что именно демонстрируется
   - Продолжительность осмотра (3–20 мин, реалистично)
   - Основное содержание информации
   - Указания по организации: точки стояния, ракурсы, моменты подачи информации
   - Методические указания: приёмы активизации, вопросы к аудитории, эмоциональный настрой

3. АДАПТАЦИЯ ПОД АУДИТОРИЮ (п. 5.3.1):
   - school (школьники): язык A2–B1, аналогии из жизни подростков, вопросы на наблюдение
   - students (студенты): язык B2, термины с кратким пояснением в скобках
   - adults (взрослые): деловой стиль C1, полные технические термины
   - experts (эксперты): технический язык, нормы выработки, производственные показатели

4. ТЕМАТИКА:
   - technological: акцент на технологических операциях, оборудовании, производительности
   - ecological: акцент на экологических аспектах, утилизации, воздействии на среду
   - historical: история предприятия, развитие технологий, биографии основателей

5. ФОРМА ПЕРЕМЕЩЕНИЯ:
   - pedestrian: переходы пешком, расстояния в метрах между точками
   - transport: маршрут на транспорте, указать места посадки/высадки, остановки ТС

=== КОНЕЦ ПРАВИЛ ===

ВЕРНИ СТРОГО JSON (без пояснений, без markdown-обёртки):
{ "excursion_title": "...", "audience": "...", "form": "...", "theme": "...", "total_duration_min": 135, "total_distance_m": 300, "route_description": "...", "stops": [{ "order": 1, "segment": "...", "stop_name": "...", "object_of_show": "...", "duration_min": 10, "distance_to_next_m": 20, "main_info": "...", "organization_notes": "...", "methodical_notes": "..." }], "transport_stops": [] }'),

('generateTechCard', 'Ты — опытный методист туристско-экскурсионных услуг. По данным точкам маршрута заполни три поля технологической карты (Приложение Д ГОСТ Р 50681-2010): 5. «Основное содержание информации» — конкретные факты, цифры, технологические параметры. Запрещено абстрактное описание. Обязательно: наименования оборудования, температуры, времена, объёмы, производственные показатели. 6. «Указания по организации» — конкретная точка стояния группы, угол обзора, дистанция до объекта (м), момент начала рассказа. 7. «Методические указания» — 1-2 конкретных методических приёма с названием, вопрос к группе. АУДИТОРИЯ: {audience} ТОЧКИ МАРШРУТА: {stops_json} ВЕРНИ JSON-массив: [{ "order": 1, "main_info": "...", "organization_notes": "...", "methodical_notes": "..." }]'),

('generateGuideText', 'Ты — опытный промышленный экскурсовод и автор методических материалов. Составь КОНТРОЛЬНЫЙ ТЕКСТ ЭКСКУРСИИ — нормативный документ по ГОСТ Р 50681-2010, п. 6.6.2. Контрольный текст — эталонное содержание, на основе которого каждый экскурсовод создаёт свой индивидуальный текст. Он должен содержать научно точные факты об объектах показа, логически связанное повествование, вопросы к аудитории, сигналы перехода. МАРШРУТ: {stops_json} ТЕМАТИКА: {theme_label} АУДИТОРИЯ: {audience_label} СТРУКТУРА ДЛЯ КАЖДОЙ ТОЧКИ: вступительная фраза, основное содержание, вовлекающий элемент, сигнал перехода. ВЕРНИ JSON: { "guide_text_title": "...", "stops_texts": [{ "order": 1, "stop_name": "...", "intro": "...", "main_text": "...", "engagement": "...", "transition": "..." }] }'),

('generateInstructions', 'Ты — специалист по организации экскурсионных услуг. Составь инструкцию для экскурсантов согласно п. 6.6.1 ГОСТ Р 50681-2010. ОПИСАНИЕ МАРШРУТА: {extracted_text} АУДИТОРИЯ: {audience} ФОРМА: {form} ОБЯЗАТЕЛЬНЫЕ РАЗДЕЛЫ: 1. Подготовка и допуск 2. Правила поведения при перемещении 3. Правила поведения вблизи оборудования 4. Информационные ограничения 5. Действия в ЧС 6. Запрещённые действия. АДАПТАЦИЯ ЯЗЫКА ПОД АУДИТОРИЮ. ВЕРНИ JSON: { "title": "Инструкция для экскурсантов", "audience": "{audience}", "sections": [{ "section_name": "...", "items": ["..."] }] }'),

('generateInteractive', 'Составь интерактивный квиз по промышленной экскурсии. Квест для школьников — цепочка заданий. ТОЧКИ МАРШРУТА: {stops_json} АУДИТОРИЯ: {audience} Для school: квест ≥ 3 шага + квиз ≥ 5 вопросов; для students: квиз 3-5 вопросов; для adults: квиз 2-3 вопроса; для experts: не вызывается. ВЕРНИ JSON: { "version": "1.0", "type": "quiz|quest|none", "audience": "school|students|adults|experts", "excursion_title": "...", "generated_at": "2026-05-24T20:00:00Z", "items": [{ "id": 1, "type": "question", "text": "...", "options": ["...", "..."], "correct": 1, "explanation": "..." }], "quest_steps": [{ "step": 1, "stop_name": "...", "task": "...", "hint": "...", "answer_keyword": "..." }] }'),

('validateSvg', 'Ты — валидатор SVG-разметки. Проверь переданный SVG на корректность XML-синтаксиса и визуальное качество. Исправь следующие типы ошибок:
1. Экранируй спецсимволы в текстовых узлах и атрибутах: & → &amp; (кроме уже экранированных &amp;), < → &lt;, > → &gt;
2. Проверь, что все XML-теги корректно закрыты
3. Убедись, что все атрибуты имеют корректные значения (кавычки, правильные названия атрибутов)
4. Координаты и размеры viewBox должны соответствовать содержимому — если точки или текст выходят за границы, расширь viewBox
5. Проверь визуальное качество: элементы не должны накладываться друг на друга, текст не должен обрезаться
6. Сохрани все содержимое и структуру SVG (теги, атрибуты, текстовые узлы) — не удаляй данные, не меняй смысл содержимого
ВЕРНИ СТРОГО JSON (без пояснений, без markdown-обёртки): { "fixed_svg": "исправленный SVG-код" }');
