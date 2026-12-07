<script setup>
import { computed, inject, ref, watch } from 'vue';
import { searchKey } from '../storage/schema.js';
import { nameOf } from '../format.js';
import { filmStore } from '../useEditor.js';

const { snapshot } = inject(filmStore);
const query = ref('');
const genre = ref('');
const selected = ref('');

const films = computed(() => {
  const terms = searchKey(query.value).split(/\s+/).filter(Boolean);
  return snapshot.value.films.filter(film => {
    if (genre.value && film.genreId !== genre.value) return false;
    const search = searchKey([film.title, film.director, ...film.cast,
      nameOf(snapshot.value.genres, film.genreId)].join(' '));
    return terms.every(term => search.includes(term));
  });
});
const film = computed(() => films.value.find(row => row.id === selected.value));

watch(() => snapshot.value.genres, rows => {
  if (genre.value && !rows.some(row => row.id === genre.value)) genre.value = '';
});
watch(films, rows => {
  if (!rows.some(row => row.id === selected.value)) selected.value = rows[0]?.id ?? '';
}, { immediate: true });
</script>

<template>
  <h2>Каталог фильмов</h2>
  <div class="columns">
    <section class="card filters" aria-label="Поиск и результаты">
      <label for="query">Поиск фильма</label>
      <input id="query" v-model="query" type="search" placeholder="Название, исполнитель, режиссёр или жанр">
      <label for="catalog-genre">Жанр</label>
      <select id="catalog-genre" v-model="genre">
        <option value="">Все жанры</option>
        <option v-for="item in snapshot.genres" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
      <label for="catalog-film">Найдено: {{ films.length }}</label>
      <select id="catalog-film" v-model="selected" size="8">
        <option v-for="item in films" :key="item.id" :value="item.id">{{ item.title }} · {{ item.year }}</option>
      </select>
    </section>
    <article v-if="film" class="card film-details">
      <p class="meta">{{ nameOf(snapshot.genres, film.genreId) }} · {{ film.year }}</p>
      <h3>{{ film.title }}</h3>
      <p>{{ film.synopsis }}</p>
      <dl>
        <dt>Режиссёр</dt><dd>{{ film.director }}</dd>
        <dt>Исполнители</dt><dd>{{ film.cast.join(', ') }}</dd>
        <dt>Носители</dt>
        <dd class="pills">
          <span v-for="id in film.mediaIds" :key="id">{{ nameOf(snapshot.media, id) }}</span>
        </dd>
      </dl>
    </article>
    <p v-else class="card empty">Фильмы не найдены.</p>
  </div>
</template>


