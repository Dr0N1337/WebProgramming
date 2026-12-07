export function localDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return [date.getFullYear(), month, day].join('-');
}

export function dateLabel(iso) {
  return iso.split('-').reverse().join('.');
}

export function nameOf(records, id) {
  return records.find(record => record.id === id)?.name ?? '—';
}

