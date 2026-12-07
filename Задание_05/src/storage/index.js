import seed from '../../seed.json' with { type: 'json' };
import { COLLECTIONS, DataError, validateSnapshot } from './schema.js';

export const STORAGE_KEY = 'webprogramming:filmoteka';
const delay = () => new Promise(resolve => setTimeout(resolve, 220));

function parse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    throw new DataError(null, 'Некорректный JSON. Проверьте резервную копию или загрузите демоданные.');
  }
}

function read() {
  let raw;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new DataError(null, 'Локальное хранилище недоступно в браузере.');
  }
  return validateSnapshot(raw === null ? seed : parse(raw));
}

function write(snapshot) {
  const data = validateSnapshot(snapshot);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      throw new DataError(null, 'Место в localStorage закончилось. Изменения не сохранены.');
    }
    throw new DataError(null, 'Запись в локальное хранилище недоступна.');
  }
  return data;
}

async function transaction(operation) {
  await delay();
  return navigator.locks
    ? navigator.locks.request(STORAGE_KEY, operation)
    : operation();
}

function change(edit) {
  return transaction(() => {
    const data = read();
    edit(data);
    return write(data);
  });
}

function rowIndex(rows, id, original) {
  const index = rows.findIndex(row => row.id === id);
  if (index < 0) throw new DataError(null, 'Запись уже удалена.');
  if (original && JSON.stringify(original) !== JSON.stringify(rows[index])) {
    throw new DataError(null, 'Запись изменилась в другой вкладке. Выберите её заново.');
  }
  return index;
}

function protectReference(data, collection, id) {
  const locked = {
    genres: () => data.films.some(film => film.genreId === id),
    media: () => data.films.some(film => film.mediaIds.includes(id)),
    films: () => data.sales.some(sale => sale.filmId === id),
    sales: () => false
  };
  if (locked[collection]()) {
    throw new DataError(null, 'Удаление запрещено. Сначала измените или удалите связанные записи.');
  }
}

export function repository(collection) {
  if (!COLLECTIONS.includes(collection)) throw new TypeError('Unknown collection');
  return {
    async create(dto) {
      const id = crypto.randomUUID();
      await change(data => data[collection].push({ ...dto, id }));
      return id;
    },
    async update(id, dto, original) {
      await change(data => {
        const index = rowIndex(data[collection], id, original);
        data[collection][index] = { ...dto, id };
      });
    },
    async remove(id, original) {
      await change(data => {
        const index = rowIndex(data[collection], id, original);
        protectReference(data, collection, id);
        data[collection].splice(index, 1);
      });
    }
  };
}

export async function exportAll() {
  await delay();
  return read();
}

export function importAll(json) {
  return transaction(() => write(parse(json)));
}

export function reset() {
  return transaction(() => write(seed));
}

