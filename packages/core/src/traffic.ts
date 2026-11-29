export const TRAFFIC_EVENTS = ["entry_unset", "entry_accepted", "entry_rejected", "choice_accepted", "choice_rejected"] as const;
export type TrafficEvent = (typeof TRAFFIC_EVENTS)[number];

export function isTrafficEvent(value: string): value is TrafficEvent {
  return (TRAFFIC_EVENTS as readonly string[]).includes(value);
}

// Сутки отчёта следуют часовому поясу владелицы, независимо от TZ сервера.
export function trafficDay(at: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yekaterinburg", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
