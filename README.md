# Портфолио http://155.212.173.37:8081/

Статический сайт: главная (обо мне, контакты, проекты) и страницы проектов в формате «экран + бизнес-логика».

- `profile.json` — обо мне, услуги, стек, контакты. Короткое описание на главной берётся из поля `intro`.
- `projects/index.json` — список проектов на главной.
- `projects/<slug>/project.json` + `img/` — проект. Формат: `docs/PROJECT_SCHEMA.md`.
- **Добавить новый проект:** промт в `docs/ADD_PROJECT_PROMPT.md`.

## Запуск
```bash
node serve.js            # http://localhost:8081
node scripts/check.js    # проверка проектов перед публикацией
```
## На сервер
```bash
git clone https://github.com/0oda0/portfolio.git /root/portfolio && cd /root/portfolio
PORT=8081 bash deploy/install.sh        # сайт копируется в /opt/portfolio
# обновление: cd /root/portfolio && git pull && PORT=8081 bash deploy/install.sh
```
Для запуска нужен только Node.js. Сборка не требуется. Шрифты Onest, Caveat и локальная сборка Three.js r180 с лицензиями лежат в assets. Модель и шейдеры — в assets/mishka.js, для браузеров без WebGL 2 есть статичная версия assets/mishka.webp. Файлы можно выложить и на любой статический хостинг.
