# OnPager

Исходники [onpager.ru](https://onpager.ru/). Статический сайт на Astro. На главной можно проверить, кому уйдёт алерт во время подмены, пройти цепочку эскалации и добавить вторую команду по метке. Поиск интеграций и пример запроса на выгрузку отчёта работают в браузере. Сайт не отправляет сообщения, не звонит и не обращается к API или модели.

## Локальный запуск

Для сборки нужны Node.js 24.21.0 и npm 11.19.0. Браузерные проверки используют установленный Google Chrome. Выполните команды из корня репозитория.

```sh
npm ci
npm run dev
```

По умолчанию сайт доступен на [127.0.0.1:4321](http://127.0.0.1:4321/). Для проверки итоговой сборки остановите режим разработки и выполните следующие команды.

```sh
npm run build
npm test
npm run preview
```

В каталоге `dist/` появится готовый сайт. Playwright поднимает сервер на порту 4218. При проверке заблокированы внешние запросы и отключён кэш браузера. Тесты проверяют демо, поиск, параметры выгрузки, мобильную вёрстку, доступность, карту сайта, метаданные и переходы без JavaScript.

Если руководство и лендинг выходят вместе, можно проверить ссылки по локальной сборке руководства. Укажите каталог, содержащий `index.html` и `ru/`. Например, для соседнего репозитория после сборки русской версии выполните команду ниже.

```sh
ONPAGER_DOCS_SITE=../onpager/.harness/docs/site npm test
```

При наличии [Task](https://taskfile.dev/) доступны `task ui:setup`, `task ui:dev` и `task ui:check`. Последняя команда выполняет сборку и браузерные тесты.

## Где менять сайт

- [Главная](src/pages/index.astro) задаёт порядок блоков. В [общем шаблоне](src/layouts/Site.astro) формируются canonical и Open Graph. Название и описание задаёт каждая [страница](src/pages/). При добавлении адреса обновите [навигацию](src/links.ts) и [карту сайта](public/sitemap.xml).
- [Первый экран](src/components/Hero.astro), [расписание](src/components/Schedule.astro) и [демо эскалации](src/components/Demo.astro) используют учебные данные. При смене примера сверьте времена и [изображение для предпросмотра ссылок](public/preview.png) размером 1200 × 630.
- [Галерея](src/components/Features.astro) использует снимки из [русского руководства](https://docs.onpager.ru/ru/welcome.html). Обновляйте PNG в `src/assets/` по мере публикации новых иллюстраций. Используйте только публичные примеры с учебными данными. Проверяйте адреса глав в опубликованной редакции.
- [Каталог интеграций](src/pages/integrations/index.astro) и [страница алертов безопасности](src/pages/security-alerts.astro) используют общий [список источников](src/sources.ts). Поле `topic` содержит имя главы русского руководства без расширения.
- [Пример ИИ-расследования](src/components/Investigations.astro) и [страница ИИ-агента](src/pages/ai.astro) показывают один сценарий с Prometheus и Loki. При обновлении снимка проверьте значения и время на графике.
- Общие стили лежат в [style.css](src/style.css), контактный адрес и приглашения для разных сценариев в [блоке связи](src/components/Contact.astro). Почта также указана в подвале страницы.

Все ресурсы доступны локально после сборки. Используются [Manrope](public/manrope-OFL.txt), [Ant Design Icons](public/ant-design-icons-MIT.txt), [Simple Icons](https://simpleicons.org/), знаки [Пачки](https://pachca.com/icon.svg) и [Slack](https://commons.wikimedia.org/wiki/File:Slack_icon_2019.svg). Названия и логотипы указывают на совместимость с соответствующими инструментами.

Для SVGO в [package.json](package.json) закреплён `css-what` 8.1.0 с [исправлениями парсера](https://github.com/fb55/css-what/releases/tag/v8.1.0). При обновлении SVGO проверьте, можно ли убрать это ограничение без возврата предупреждений `npm audit`.

## Публикация на onpager.ru

[GitHub Actions](.github/workflows/pages.yml) собирает сайт и проверяет его в Chrome. Для pull request к `main` на этом работа заканчивается. При обновлении `main` или ручном запуске на этой ветке после проверок в Pages передаётся только `dist/`. Используются штатные права GitHub Actions. Секреты, ключи для передачи файлов и доступ к репозиторию приложения не требуются.

### Первое включение

1. Опубликуйте ветку `main` в `onpager/onpager-landing`. В [Settings → Pages](https://github.com/onpager/onpager-landing/settings/pages) под **Build and deployment → Source** выберите **GitHub Actions**.
2. Укажите `onpager.ru` в **Custom domain**. Если потребуется, подтвердите владение доменом в настройках организации. При использовании Actions GitHub игнорирует файл `CNAME` в репозитории. [Привязка корневого домена](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#configuring-an-apex-domain).
3. Проверьте DNS по таблице. Если записи уже совпадают, менять их не требуется. У поддомена `docs` отдельный сайт. Сохраните его CNAME и почтовые записи домена.

| Имя | Тип | Значения |
| --- | --- | --- |
| `@` | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| `www` | CNAME | `onpager.github.io.` |

4. Если первый запуск состоялся до включения Pages, в [Actions](https://github.com/onpager/onpager-landing/actions/workflows/pages.yml) выберите **Run workflow → main**. После выдачи сертификата включите **Enforce HTTPS**.
5. Откройте [onpager.ru](https://onpager.ru/), проверьте переходы в демо и документацию, затем контактную ссылку. Для возврата к предыдущему варианту восстановите нужное содержимое новым коммитом в `main`.

GitHub Pages размещает здесь информационный сайт продукта. При расширении функциональности сверяйтесь с [условиями использования Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
