// Short "date added" for phone rows, the way mail apps date a message list:
// the time for today, "Yesterday", the weekday within the last week, day and
// month this year, and a short numeric date before that.
const DAY = 86400000;

export function addedDate(value, now = Date.now(), locale = undefined) {
  const stamp = Number(value);
  if (!Number.isFinite(stamp) || stamp <= 0) return null;
  // Deluge reports seconds; accept milliseconds too.
  const date = new Date(stamp > 1e12 ? stamp : stamp * 1000);
  if (Number.isNaN(date.getTime())) return null;
  const startOf = (moment) => new Date(moment.getFullYear(), moment.getMonth(), moment.getDate()).getTime();
  const today = new Date(now);
  // Round so the 23- and 25-hour days around daylight-saving changes still count as one day.
  const days = Math.round((startOf(today) - startOf(date)) / DAY);
  const format = (options) => new Intl.DateTimeFormat(locale, options).format(date);
  let label;
  if (days <= 0) label = format({ hour: 'numeric', minute: '2-digit' });
  else if (days === 1) label = 'Yesterday';
  else if (days < 7) label = format({ weekday: 'short' });
  else if (date.getFullYear() === today.getFullYear()) label = format({ month: 'short', day: 'numeric' });
  else label = format({ year: '2-digit', month: 'numeric', day: 'numeric' });
  return { label, iso: date.toISOString(), full: format({ dateStyle: 'medium', timeStyle: 'short' }) };
}
