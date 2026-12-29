const relativeTimeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const fullDateFormatter = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const shortDateFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
});
const shortDateWithYearFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const joinedDateFormatter = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
});

function parseDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  return parts
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();
}

export function formatRelativeTime(value: string) {
  const date = parseDate(value);

  if (!date) {
    return '';
  }

  const difference = date.getTime() - Date.now();
  const absoluteDifference = Math.abs(difference);

  if (absoluteDifference < 60_000) {
    return 'just now';
  }

  if (absoluteDifference < 3_600_000) {
    return relativeTimeFormatter.format(Math.round(difference / 60_000), 'minute');
  }

  if (absoluteDifference < 86_400_000) {
    return relativeTimeFormatter.format(Math.round(difference / 3_600_000), 'hour');
  }

  if (absoluteDifference < 604_800_000) {
    return relativeTimeFormatter.format(Math.round(difference / 86_400_000), 'day');
  }

  const now = new Date();

  return date.getFullYear() === now.getFullYear()
    ? shortDateFormatter.format(date)
    : shortDateWithYearFormatter.format(date);
}

export function formatFullDate(value: string) {
  const date = parseDate(value);

  return date ? fullDateFormatter.format(date) : '';
}

export function formatJoinedDate(value: string) {
  const date = parseDate(value);

  return date ? joinedDateFormatter.format(date) : '';
}
