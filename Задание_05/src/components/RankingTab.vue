<script setup>
import { computed, inject } from 'vue';
import { nameOf } from '../format.js';
import { filmStore } from '../useEditor.js';

const { snapshot } = inject(filmStore);
const ranking = computed(() => {
  const totals = new Map();
  for (const sale of snapshot.value.sales) {
    totals.set(sale.filmId, (totals.get(sale.filmId) ?? 0) + sale.quantity);
  }
  return snapshot.value.films
    .filter(film => totals.has(film.id))
    .map(film => ({ ...film, units: totals.get(film.id) }))
    .sort((a, b) => b.units - a.units || a.title.localeCompare(b.title, 'ru'));
});
</script>

<template>
  <h2>Самые продаваемые фильмы</h2>
  <section class="card rankings">
    <p v-if="!ranking.length" class="empty">Продаж пока нет.</p>
    <table v-else>
      <thead><tr><th scope="col">Место</th><th scope="col">Фильм</th><th scope="col">Жанр</th><th scope="col">Экземпляры</th></tr></thead>
      <tbody>
        <tr v-for="(row, index) in ranking" :key="row.id">
          <td>{{ index + 1 }}</td><th scope="row">{{ row.title }}</th>
          <td>{{ nameOf(snapshot.genres, row.genreId) }}</td><td>{{ row.units }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

