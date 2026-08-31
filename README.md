# Support Desk API

Небольшое full-stack приложение для обработки обращений в службу поддержки. Backend построен на FastAPI, а пользовательский интерфейс — на React.

## Возможности

- регистрация и вход пользователей;
- JWT-аутентификация;
- роли пользователей: `client` и `employee`;
- создание, просмотр, редактирование и удаление обращений;
- привязка обращения к авторизованному пользователю;
- фильтрация и пагинация списка обращений;
- смена статуса обращения: `new`, `in_progress`, `resolved`;
- смена статуса только сотрудниками;
- комментарии к обращениям;
- привязка комментариев к автору;
- React-интерфейс для работы с обращениями и комментариями;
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
- Pydantic
- `pwdlib` + Argon2 для хеширования паролей
- PyJWT для JWT-токенов

### Frontend

- React
- JavaScript
- Vite
- CSS

### Инструменты

- Git
- GitHub
- PyCharm

## Права пользователей

| Действие | Client | Employee |
|---|:---:|:---:|
| Создать обращение | Да | Да |
| Редактировать своё обращение | Да | Да |
| Удалить своё обращение | Да | Да |
| Читать и добавлять комментарии | Да | Да |
| Изменять статус обращения | Нет | Да |

## Запуск проекта

### 1. Создать и активировать виртуальное окружение

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 2. Установить зависимости backend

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
JWT_SECRET_KEY=replace_with_your_secret_key
```

Для `JWT_SECRET_KEY` можно сгенерировать значение командой:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Файл `.env` не должен попадать в Git.

### 4. Запустить PostgreSQL

```powershell
docker compose up -d
```

### 5. Применить миграции

```powershell
alembic upgrade head
```

### 6. Запустить FastAPI

```powershell
uvicorn app.main:app --reload
```

Swagger будет доступен по адресу:

```text
http://127.0.0.1:8000/docs
```

## Запуск React-интерфейса

Открой второй терминал в корне проекта:

```powershell
cd frontend
npm install
npm run dev
```

Интерфейс будет доступен по адресу:

```text
http://localhost:5173/
```

Для работы приложения одновременно должны быть запущены:

```text
PostgreSQL: Docker Compose
FastAPI:    http://127.0.0.1:8000
React:      http://localhost:5173
```

## Основные маршруты API

| Метод | Маршрут | Назначение |
|---|---|---|
| POST | `/users/register` | Зарегистрировать пользователя |
| POST | `/users/login` | Войти и получить JWT-токен |
| GET | `/users/me` | Получить текущего авторизованного пользователя |
| POST | `/tickets` | Создать обращение |
| GET | `/tickets` | Получить список обращений |
| GET | `/tickets/{ticket_id}` | Получить одно обращение |
| PATCH | `/tickets/{ticket_id}` | Изменить своё обращение |
| PATCH | `/tickets/{ticket_id}/status` | Изменить статус обращения — только для сотрудника |
| DELETE | `/tickets/{ticket_id}` | Удалить своё обращение |
| POST | `/tickets/{ticket_id}/comments` | Добавить комментарий |
| GET | `/tickets/{ticket_id}/comments` | Получить комментарии обращения |