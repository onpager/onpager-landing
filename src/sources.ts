export interface Source {
  title: string;
  detail: string;
  topic: string;
  keywords?: string;
}

export const securitySources: Source[] = [
  {
    title: "Wazuh",
    detail: "Канал и монитор для новых срабатываний правил Wazuh 5. Каждое срабатывание получает свою карточку.",
    topic: "source-wazuh", keywords: "siem grafana oncall formatted webhook",
  },
  {
    title: "OpenSearch Alerting",
    detail: "Один канал в формате Grafana OnCall. Выберите его в нужных триггерах мониторов.",
    topic: "source-opensearch", keywords: "siem formatted webhook",
  },
  {
    title: "Elastic Security",
    detail: "Правило в Kibana отправляет алерт прямо в OnPager в формате PagerDuty Events API v2.",
    topic: "source-elastic-security", keywords: "siem elasticsearch",
  },
  {
    title: "Dependency-Track",
    detail: "Уведомление о новой уязвимости в зависимости проекта через шаблон Grafana OnCall.",
    topic: "source-dependency-track", keywords: "formatted webhook sbom",
  },
  {
    title: "Trivy и Grype",
    detail: "Шаг пайплайна CI/CD передаёт результат сканирования образа через OnPager API.",
    topic: "source-ci-security", keywords: "devsecops уязвимости",
  },
  {
    title: "Trivy Operator",
    detail: "Алерты по метрикам уязвимостей в Kubernetes из Alertmanager или напрямую из Prometheus и vmalert.",
    topic: "source-trivy-operator", keywords: "k8s victoriametrics",
  },
];

export const sourceGroups: { name: string; sources: Source[] }[] = [
  {
    name: "Мониторинг и ошибки",
    sources: [
      {
        title: "Alertmanager",
        detail: "Общий вебхук для команд. Дополнительный опрос API помогает найти пропущенные активные алерты.",
        topic: "source", keywords: "prometheus виктория",
      },
      {
        title: "Grafana",
        detail: "Контакт для Grafana Alerting или Legacy. Можно передать метку команды в адресе вебхука.",
        topic: "source-grafana", keywords: "графана",
      },
      {
        title: "Prometheus и VictoriaMetrics",
        detail: "Прямая отправка из Prometheus или vmalert. Можно настроить закрытие по истечении срока действия.",
        topic: "source-prometheus", keywords: "прометеус виктория",
      },
      {
        title: "Zabbix",
        detail: "Готовый тип оповещения для событий триггеров. Сбой, подтверждение и восстановление из Zabbix.",
        topic: "source-zabbix", keywords: "заббикс",
      },
      {
        title: "Sentry",
        detail: "Правила для ошибок и метрик приложения. OnPager проверяет подпись уведомления.",
        topic: "source-sentry",
      },
      {
        title: "Uptime Kuma",
        detail: "Уведомления о недоступности и восстановлении мониторов. Отдельная интеграция для каждого сервера Kuma.",
        topic: "source-kuma",
      },
    ],
  },
  { name: "Информационная безопасность", sources: securitySources },
  {
    name: "Облачные сервисы",
    sources: [
      {
        title: "Yandex Cloud · Monium",
        detail: "Передача события Monium в OnPager через Yandex Cloud Functions.",
        topic: "source-monium", keywords: "яндекс облако",
      },
      {
        title: "Cloud.ru Advanced",
        detail: "Уведомления Cloud Eye через SMN и функцию в FunctionGraph.",
        topic: "source-cloud-ru",
      },
      {
        title: "VK Cloud",
        detail: "Правила по облачным метрикам в Grafana и отправка через Grafana Alerting.",
        topic: "source-vk-cloud",
      },
      {
        title: "Selectel",
        detail: "Алерты по метрикам Selectel из Grafana, Prometheus или VictoriaMetrics.",
        topic: "source-selectel", keywords: "vmalert селектел",
      },
    ],
  },
  {
    name: "Приложения и задания",
    sources: [
      {
        title: "OnPager API и 1С",
        detail: "Сбой и восстановление из приложения или обработки 1С по общему ключу события.",
        topic: "source-onpager", keywords: "1c собственный json",
      },
      {
        title: "Heartbeat",
        detail: "Контроль пропусков резервного копирования, обмена 1С и других заданий по расписанию.",
        topic: "source-heartbeat", keywords: "1c cron",
      },
    ],
  },
  {
    name: "Совместимые форматы",
    sources: [
      {
        title: "PagerDuty Events API v2",
        detail: "Если приложение позволяет изменить полный адрес приёма, направьте события в OnPager.",
        topic: "source-pagerduty", keywords: "переход миграция",
      },
      {
        title: "Grafana OnCall",
        detail: "Приём сообщений в формате Formatted Webhook от совместимых приложений.",
        topic: "source-grafana-oncall", keywords: "переход миграция",
      },
    ],
  },
];
