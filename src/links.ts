export const sections = [
  ["/on-call/", "Дежурства"],
  ["/escalations/", "Эскалации"],
  ["/incident-management/", "Инциденты"],
  ["/integrations/", "Интеграции"],
  ["/ai/", "ИИ-агент"],
] as const;

export const resources = [
  ["/reports/", "Отчёты и API"],
  ["/integrations/1c/", "Подключение 1С"],
  ["/security-alerts/", "Алерты безопасности"],
  ["/migration/", "Переход в OnPager"],
] as const;

export const guide = (topic: string) => "https://docs.onpager.ru/ru/" + topic + ".html";
