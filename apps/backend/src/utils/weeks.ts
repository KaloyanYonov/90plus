export function weekStart(date: Date) {
  const start = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  return start;
}

export function weekEnd(date: Date) {
  const end = weekStart(date);
  end.setUTCDate(end.getUTCDate() + 7);
  return end;
}

export function weekKey(date: Date) {
  return weekStart(date).toISOString().slice(0, 10);
}
