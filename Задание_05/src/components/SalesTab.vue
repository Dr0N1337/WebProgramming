<script setup>
import { computed } from 'vue';
import { dateLabel, localDate } from '../format.js';
import { useEditor } from '../useEditor.js';

const { snapshot, busy, selected, form, removing, message, error, choose, save, remove } =
  useEditor('sales', row => ({
    filmId: row?.filmId ?? '', mediaId: row?.mediaId ?? '',
    date: row?.date ?? localDate(), quantity: row?.quantity ?? 1
  }), values => ({ ...values }));

const films = computed(() => new Map(snapshot.value.films.map(film => [film.id, film])));
const media = computed(() => {
  const ids = films.value.get(form.value.filmId)?.mediaIds ?? [];
  return snapshot.value.media.filter(item => ids.includes(item.id));
});
const sales = computed(() => [...snapshot.value.sales].sort((a, b) => b.date.localeCompare(a.date)));

function chooseFilm(id) {
  form.value.filmId = id;
  form.value.mediaId = '';
}
</script>

<template>
  <h2>Продажи</h2>
  <div class="columns">
    <section class="card filters">
      <label for="sale-list">Проведённые продажи</label>
      <select id="sale-list" size="8" :value="selected" :disabled="busy" @change="choose($event.target.value)">
        <option v-for="sale in sales" :key="sale.id" :value="sale.id">
          {{ dateLabel(sale.date) }} · {{ films.get(sale.filmId)?.title }} · {{ sale.quantity }} шт.
        </option>
      </select>
      <button type="button" class="quiet" :disabled="busy" @click="choose('')">Новая продажа</button>
    </section>
    <form class="card editor" @submit.prevent="save">
      <h3>{{ selected ? 'Редактирование продажи' : 'Новая продажа' }}</h3>
      <div class="input-grid">
        <div class="wide"><label for="sale-film">Фильм</label>
          <select id="sale-film" required :value="form.filmId" @change="chooseFilm($event.target.value)">
            <option value="" disabled>Выберите фильм</option>
            <option v-for="film in snapshot.films" :key="film.id" :value="film.id">{{ film.title }}</option>
          </select>
        </div>
        <div class="wide"><label for="sale-media">Носитель</label>
          <select id="sale-media" v-model="form.mediaId" required :disabled="!form.filmId">
            <option value="" disabled>Выберите носитель</option>
            <option v-for="item in media" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
        </div>
        <label>Дата <input v-model="form.date" type="date" required></label>
        <label>Экземпляров <input v-model.number="form.quantity" type="number" min="1" max="9999" required></label>
      </div>
      <div class="actions">
        <button type="submit" class="primary" :disabled="busy">{{ selected ? 'Сохранить продажу' : 'Добавить продажу' }}</button>
        <button v-if="selected" type="button" class="danger" :disabled="busy" @click="removing = true">Удалить продажу</button>
      </div>
      <div v-if="removing" class="actions confirm">
        <span>Удалить выбранную продажу?</span>
        <button type="button" class="danger" :disabled="busy" @click="remove">Подтвердить</button>
        <button type="button" class="quiet" @click="removing = false">Отмена</button>
      </div>
      <p v-if="error" class="alert" role="alert">{{ error.message }}</p>
      <p v-if="message" class="success" role="status">{{ message }}</p>
    </form>
  </div>
</template>

