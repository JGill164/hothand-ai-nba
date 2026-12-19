const eastern = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const easternHour = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  hour: 'numeric',
});

export function shiftDay(day: string, offset: number) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

// The previous slate stays visible through late West Coast games and overtime.
export function basketballDay(now = new Date()) {
  const day = eastern.format(now);
  return Number(easternHour.format(now)) < 4 ? shiftDay(day, -1) : day;
}

export function validDay(value: string) {
  return (
    /^20\d{2}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    shiftDay(value, 0) === value
  );
}
export function seasonLabel(year: number) {
  return year - 1 + '–' + String(year).slice(-2);
}
