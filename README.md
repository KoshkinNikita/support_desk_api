# Support Desk API

Небольшой REST API для работы с обращениями в службу поддержки.

## Возможности

- создание, просмотр, редактирование и удаление обращений;
- смена статуса обращения: `new`, `in_progress`, `resolved`;
- фильтрация и пагинация списка обращений;
- комментарии к обращениям;
- PostgreSQL в Docker;
- миграции базы данных через Alembic.

## Технологии

### Backend

- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- Alembic
- Docker Compose

### Frontend

- React
- JavaScript
- Vite
- CSS

### Инструменты

- Git
- GitHub

## Запуск проекта

### 1. Создать и активировать виртуальное окружение

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 2. Установить зависимости

```powershell
pip install -r requirements.txt
```

### 3. Создать файл `.env`

```env
POSTGRES_DB=support_desk
POSTGRES_USER=support_user
POSTGRES_PASSWORD=support_password
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
```

### 4. Запустить PostgreSQL

```powershell
docker compose up -d
```

### 5. Применить миграции

```powershell
alembic upgrade head
```

### 6. Запустить API

```powershell
uvicorn app.main:app --reload
```

Swagger будет доступен по адресу:

```text
http://127.0.0.1:8000/docs
```

## Основные маршруты

| Метод | Маршрут | Назначение |
|---|---|---|
| POST | `/tickets` | Создать обращение |
| GET | `/tickets` | Получить список обращений |
| GET | `/tickets/{ticket_id}` | Получить одно обращение |
| PATCH | `/tickets/{ticket_id}` | Изменить заголовок или описание |
| PATCH | `/tickets/{ticket_id}/status` | Изменить статус |
| DELETE | `/tickets/{ticket_id}` | Удалить обращение |
| POST | `/tickets/{ticket_id}/comments` | Добавить комментарий |
| GET | `/tickets/{ticket_id}/comments` | Получить комментарии обращения |

## Запуск React-интерфейса

После запуска PostgreSQL и FastAPI открой второй терминал и выполни:

```powershell
cd frontend
npm install
npm run dev
```

Интерфейс будет доступен по адресу:

```text
http://localhost:5173/
```

Для работы интерфейса должны одновременно быть запущены:

```text
PostgreSQL: Docker Compose
FastAPI:    http://127.0.0.1:8000
React:      http://localhost:5173
```

React-интерфейс позволяет создавать, просматривать, фильтровать, изменять статус и удалять обращения, а также добавлять комментарии.