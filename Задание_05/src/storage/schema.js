export const VERSION = 1;
export const COLLECTIONS = ['genres', 'media', 'films', 'sales'];

export class DataError extends Error {
  constructor(field, message) {
    super(message);
    this.name = 'DataError';
    this.field = field;
  }
}

export function searchKey(value) {
  return value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

function check(required, field, message) {
  if (!required) throw new DataError(field, message);
}

function cleanText(value, field, label, max = 120) {
  const clean = typeof value === 'string' ? value.trim() : '';
  check(clean.length > 0 && clean.length <= max, field,
    label + ' — от 1 до ' + max + ' символов.');
  return clean;
}

function integer(value, field, label, min, max) {
  check(Number.isInteger(value) && value >= min && value <= max, field,
    label + ' — целое число от ' + min + ' до ' + max + '.');
  return value;
}

function unique(values, field, message) {
  check(new Set(values).size === values.length, field, message);
}

function rows(list, field, decode) {
  check(Array.isArray(list), field, 'В разделе «' + field + '» должен быть массив.');
  const result = list.map(row => {
    check(row && typeof row === 'object' &&
      /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(row.id), field,
      'Запись в разделе «' + field + '» должна иметь UUID.');
    return { id: row.id, ...decode(row) };
  });
  unique(result.map(row => row.id), field, 'В разделе «' + field + '» повторяются UUID.');
  return result;
}

function directory(list, field, label) {
  const entries = rows(list, field, row => ({
    name: cleanText(row.name, 'name', label, 60)
  }));
  unique(entries.map(row => searchKey(row.name)), 'name', 'Такое название уже есть в справочнике.');
  return entries;
}

function migrate(snapshot) {
  // Version 0 stored one carrier on a film and had no sales collection.
  if (snapshot?.schemaVersion === 0 && Array.isArray(snapshot.films)) {
    return {
      ...snapshot,
      schemaVersion: VERSION,
      films: snapshot.films.map(row => {
        check(row && typeof row === 'object', 'films', 'Неверная запись фильма в версии 0.');
        const { mediaId, ...film } = row;
        return { ...film, mediaIds: Array.isArray(film.mediaIds) ? film.mediaIds : [mediaId] };
      }),
      sales: snapshot.sales ?? []
    };
  }
  return snapshot;
}

export function validateSnapshot(input) {
  const snapshot = migrate(input);
  check(snapshot?.schemaVersion === VERSION, 'schemaVersion', 'Версия данных не поддерживается.');
  const genres = directory(snapshot.genres, 'genres', 'Жанр');
  const media = directory(snapshot.media, 'media', 'Носитель');
  const genreIds = new Set(genres.map(row => row.id));
  const mediaIds = new Set(media.map(row => row.id));

  const films = rows(snapshot.films, 'films', row => {
    const title = cleanText(row.title, 'title', 'Название фильма');
    const year = integer(row.year, 'year', 'Год выпуска', 1888, 2100);
    const director = cleanText(row.director, 'director', 'Режиссёр');
    const synopsis = cleanText(row.synopsis, 'synopsis', 'Краткое содержание', 1200);
    check(Array.isArray(row.cast) && row.cast.length > 0, 'cast', 'Укажите хотя бы одного исполнителя.');
    const cast = row.cast.map(name => cleanText(name, 'cast', 'Имя исполнителя'));
    unique(cast.map(searchKey), 'cast', 'Исполнители в карточке должны различаться.');
    check(genreIds.has(row.genreId), 'genreId', 'Выберите существующий жанр.');
    check(Array.isArray(row.mediaIds) && row.mediaIds.length > 0 &&
      row.mediaIds.every(id => mediaIds.has(id)), 'mediaIds', 'Выберите существующие носители.');
    unique(row.mediaIds, 'mediaIds', 'Носитель указан несколько раз.');
    return { title, year, genreId: row.genreId, director, cast, synopsis, mediaIds: [...row.mediaIds] };
  });
  unique(films.map(row => JSON.stringify([searchKey(row.title), row.year, searchKey(row.director)])),
    'title', 'Фильм с таким названием, годом и режиссёром уже есть.');

  const filmsById = new Map(films.map(film => [film.id, film]));
  const sales = rows(snapshot.sales, 'sales', row => {
    const film = filmsById.get(row.filmId);
    check(film, 'filmId', 'Фильм из продажи отсутствует в каталоге.');
    check(film.mediaIds.includes(row.mediaId), 'mediaId',
      'Носитель должен быть в карточке фильма. При изменении карточки сначала исправьте связанные продажи.');
    const date = typeof row.date === 'string' ? row.date : '';
    const clock = new Date(date + 'T00:00:00Z');
    check(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(clock.valueOf()) &&
      clock.toISOString().slice(0, 10) === date, 'date', 'Введите корректную дату продажи.');
    const quantity = integer(row.quantity, 'quantity', 'Количество экземпляров', 1, 9999);
    return { filmId: row.filmId, mediaId: row.mediaId, date, quantity };
  });
  return { schemaVersion: VERSION, genres, media, films, sales };
}

