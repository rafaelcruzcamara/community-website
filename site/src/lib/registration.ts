import { dateKey, formatEventDate, timestamp, todayKey } from "./dates";

export function registrationState(
  url: string,
  starts: string,
  ends: string,
  now = new Date(),
) {
  if (
    !url ||
    url === "#" ||
    (starts && !dateKey(starts)) ||
    (ends && !dateKey(ends))
  ) {
    return { open: false, label: "Inscrição indisponível" };
  }
  const before =
    starts &&
    (starts.length === 10
      ? todayKey(now) < starts
      : now.getTime() < timestamp(starts)!);
  const after =
    ends &&
    (ends.length === 10
      ? todayKey(now) > ends
      : now.getTime() > timestamp(ends)!);
  if (before)
    return {
      open: false,
      label: `Inscrições abrem em ${formatEventDate(starts)}`,
    };
  if (after) return { open: false, label: "Inscrições encerradas" };
  return { open: true, label: "Inscrever-se" };
}
