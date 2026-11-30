# Film!

Онлайн-сервис бронирования билетов в кинотеатр.

Фронтенд — React, бэкенд — NestJS, база данных — PostgreSQL.

## Развёрнутое приложение

- [Открыть Film!](https://film-lksndrvvv.nomorepartiessite.ru/)
- [API афиши](https://api.film-lksndrvvv.nomorepartiessite.ru/api/afisha/films)

## Запуск в Docker

Из корня проекта создайте `.env` из `.env.example` (в PowerShell —
`Copy-Item .env.example .env`), задайте пароли базы и pgAdmin.

```bash
docker compose up -d --build
docker compose ps --all
```

Приложение доступно по адресу http://localhost, API — http://localhost/api/afisha/films.
База автоматически заполняется SQL-файлами из `backend/test` при первом запуске
на пустом томе. Существующий том сохраняется при пересоздании контейнеров.
Для остановки используйте `docker compose down`.

Фронтенд собирается в отдельном контейнере и копируется в общий том.
nginx раздаёт сборку, поддерживает SPA-маршруты и проксирует `/api/` и
`/content/` в бэкенд. Финальный образ бэкенда содержит production-зависимости,
скомпилированный код и изображения.

pgAdmin запускается вместе с приложением командой `docker compose up -d --build`
и доступен на http://localhost:8080. В форме подключения укажите сервер
`database`, порт `5432`, имя базы и учётные данные из `.env`.
SQL-файлы уже применяются автоматически при первом запуске базы.

## Логирование и проверки

`LOG_FORMAT` выбирает логгер — `dev` (Nest ConsoleLogger), `json` или `tskv`.
Локальное значение по умолчанию — `dev`, в корневом примере Docker — `json`.
Неизвестный формат вызывает ошибку запуска.

Установите зависимости командой `npm ci` отдельно в `backend` и `frontend`.
Из корня проекта доступны команды:

```bash
npm run lint
npm run build
npm test
npm run test:e2e
```

Юнит-тесты логгеров и контроллеров используют моки сервисов.
HTTP-тестам нужна работающая PostgreSQL с данными из SQL-файлов.
Для их локального запуска настройте `backend/.env` по `backend/.env.example`.
При работе с PostgreSQL из Compose она доступна бэкенду внутри сети Docker.
Для тестов с хоста используйте отдельную локальную тестовую базу PostgreSQL.

## GitHub Actions и образы

Workflow `.github/workflows/deploy.yml` проверяет линтинг, сборку,
юнит-тесты и HTTP-тесты с отдельной PostgreSQL, затем собирает три образа.
При push в `main` публикуются теги `latest` и SHA коммита, при push в
`review-2` — теги `review-2` и SHA. Pull request запускает проверку сборки.
Публикация использует `GITHUB_TOKEN` с разрешением `packages: write`.
После публикации workflow запускает весь Compose-стек и проверяет SPA,
изображения, API, бронирование и защиту от повторной покупки места.
Из финальных образов проверяется отсутствие исходников и тестовых зависимостей.

Образы размещаются в `ghcr.io/lksndrvvv/film-react-nest/backend`,
`ghcr.io/lksndrvvv/film-react-nest/frontend` и
`ghcr.io/lksndrvvv/film-react-nest/nginx`.

## Развёртывание на сервере

На сервере с Docker Engine и Compose создайте каталог приложения.
Скопируйте в него `deploy/docker-compose.yml` и `deploy/Caddyfile`, пример
`.env.example` как `.env` и три SQL-файла из `backend/test` в подкаталог `sql`.
Укажите отдельные сильные пароли, `IMAGE_TAG=review-2` для проверяемой
ветки или SHA коммита для фиксированной версии.

Укажите домен сайта в `SITE_DOMAIN`, а поддомен API в `API_DOMAIN`.
Направьте обе A-записи на публичный IP сервера и откройте входящие порты
80 (HTTP) и 443 (HTTPS). Caddy получает и обновляет сертификаты, перенаправляет
HTTP на HTTPS и передаёт запросы в nginx. Фронтенд вызывает API по относительному
пути на своём домене. Поддомен API также доступен отдельно.

Для закрытых образов заранее выполните `docker login ghcr.io` с учётными
данными, имеющими право чтения пакетов. Пароли и токены хранятся вне Git.

```bash
docker compose pull
docker compose up -d
docker compose ps --all
curl --fail https://api.film.example.com/api/afisha/films
```

Для обновления замените `IMAGE_TAG` в `.env` и повторите `pull` и `up -d`.
Для отката выберите SHA предыдущей рабочей версии. Данные базы останутся
в именованном томе.

PostgreSQL доступна только внутри сети Compose.
pgAdmin доступен на сервере через SSH-туннель
`ssh -L 8080:127.0.0.1:8080 user@server`.

## Подготовка PostgreSQL

1. Установите и запустите PostgreSQL.
2. Создайте пользователя `filmuser` с правом входа.
3. Создайте базу данных `films` с владельцем `filmuser`.
4. Подключитесь к базе `films` и выполните SQL-файлы по порядку:

- `backend/test/prac.init.sql`
- `backend/test/prac.films.sql`
- `backend/test/prac.shedules.sql`

## Запуск бэкенда

```bash
cd backend
npm ci
```

Создайте `.env` на основе `.env.example`:

```env
DATABASE_DRIVER=postgres
DATABASE_URL=postgres://localhost:5432/films
DATABASE_USERNAME=filmuser
DATABASE_PASSWORD=your_password
PORT=3000
```

Укажите пароль пользователя PostgreSQL.

Запуск:

```bash
npm run start:dev
```

## Запуск фронтенда

```bash
cd frontend
npm ci
npm run dev
```

## Проверки бэкенда

```bash
npm run lint
npm run build
npm run test:e2e
```

## API

- `GET /api/afisha/films` — список фильмов.
- `GET /api/afisha/films/:id/schedule` — сеансы фильма.
- `POST /api/afisha/order` — бронирование билетов.
- `GET /content/afisha/*` — статические файлы.
