# Training Lab PWA — iPhone

Deploy the files in the repository root using GitHub Pages (HTTPS). On iPhone, open the site in Safari and use Share → Add to Home Screen.

## Data compatibility
- The IndexedDB database remains `training-lab-db`, object store `app`, key `state`.
- Existing training history and programs are retained when updating the same site origin.
- Bioimpedance measurements are stored in the same exported JSON state under `biaRecords`.
- Before updates, create a JSON backup. Import replaces the local dataset after confirmation.
- Do not change the database name/store/key without a migration.
- The service worker cache is versioned independently and does not delete IndexedDB.

## Current features
- One training record per calendar date; saving on an occupied date replaces that date's entry.
- Delete a training from its editor; the date becomes available for another training.
- Bioimpedance: weight required; all other fields optional. One record per date; saving updates it.
- Four swipeable graphs: exercise tonnage, body-composition metric, segmental fat, segmental muscle.
- The front/back muscle map colors each group by its absolute effective working-set count over the last 7 days against that group’s intermediate-level target range. Primary muscle: 1 set; secondary muscles: 0.5 set. It is an illustrative workload map, not a physiological measurement.
- Average workouts per week = saved workouts divided by elapsed observation weeks from the first saved workout through today; the first partial week is treated as one week to avoid unstable early averages.


Версия 7: нажатие на мышечную группу на карте открывает список упражнений, сначала целевые, затем вспомогательные. Выбор только одной группы; повторное нажатие снимает выделение. Каталог расширен, а для известных упражнений текущая классификация мышц имеет приоритет над сохранёнными старыми тегами, чтобы исторические записи считались по актуальной разметке. Вспомогательные мышцы учитываются как 0,5 подхода в объёме.


## Версия 8 — графики
- График упражнений и график биоимпеданса расположены вертикально друг под другом.
- В каждом графике есть периоды: всё время, год, месяц, неделя.
- Выбор упражнения/показателя работает через выпадающий список и свайп влево/вправо непосредственно по графику.
- На графиках подписаны значения вертикальной оси и даты горизонтальной оси.

## Версия 9 — собственные упражнения и мышцы

При добавлении собственного упражнения откроется редактор мышечных групп. Выберите минимум одну целевую мышцу (коэффициент нагрузки 1); побочные мышцы можно выбрать отдельно (коэффициент 0,5). Одна группа не может быть одновременно целевой и побочной.

Собственные упражнения и их классификация сохраняются в общей базе приложения и попадают в JSON-экспорт. При повторном добавлении сохранённого собственного упражнения назначение мышц подставляется автоматически. В карточке такого упражнения доступна кнопка «Настроить мышцы». Изменение классификации влияет на расчёт нагрузки и мышечную карту, в том числе для уже сохранённых тренировок с этим собственным упражнением.


## Версия 11
- Календарь отмечает даты с биоимпедансом отдельной синей точкой.
- Верхняя полоса приложения оставлена пустой с прежней высотой.
- Интерфейс переведён на светлую нейтральную палитру; отключены масштабирование страницы и горизонтальная прокрутка.
- Встроенная мышечная карта не прокручивается отдельно.
- В статистике можно выбрать уровень подготовки: новичок, средний или профи. Диапазоны меняют таблицу подходов и раскраску карты. Для ягодиц, приводящих и икр уровни, не приведённые в исходной таблице, масштабированы относительно среднего диапазона; это ориентировочные значения.
- Формат IndexedDB и имя базы сохранены.

### Резервное копирование
GitHub Pages не предоставляет серверную запись в данные приложения. Для автоматической отправки резервных копий нужен отдельный механизм, например GitHub Contents API с токеном доступа, хранящимся только на устройстве. В браузере iOS отправка может выполняться при открытом приложении; гарантированный ежедневный фоновый запуск при закрытом приложении не поддерживается. Не помещайте токен в файлы сайта или публичный репозиторий.
