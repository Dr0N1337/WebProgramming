<script setup>
import { useEditor } from '../useEditor.js';

const { snapshot, busy, selected, form, removing, message, error, choose, save, remove } =
  useEditor('films', row => ({
    title: row?.title ?? '', year: row?.year ?? '', genreId: row?.genreId ?? '',
    director: row?.director ?? '', cast: row?.cast.join(', ') ?? '',
    synopsis: row?.synopsis ?? '', mediaIds: [...(row?.mediaIds ?? [])]
  }), values => ({
    ...values, cast: values.cast.split(',').map(name => name.trim()).filter(Boolean)
  }));
</script>

<template>
  <h2>Фильмы</h2>
  <div class="columns">
    <section class="card filters">
      <label for="saved-film">Фильмы в каталоге</label>
      <select id="saved-film" size="9" :value="selected" :disabled="busy" @change="choose($event.target.value)">
        <option v-for="item in snapshot.films" :key="item.id" :value="item.id">{{ item.title }} · {{ item.year }}</option>
      </select>
      <button type="button" class="quiet" :disabled="busy" @click="choose('')">Новый фильм</button>
    </section>
    <form class="card editor" @submit.prevent="save">
      <h3>{{ selected ? 'Редактирование фильма' : 'Новый фильм' }}</h3>
      <div class="input-grid">
        <label class="wide">Название
          <input v-model.trim="form.title" required maxlength="120" :aria-invalid="error?.field === 'title' || null">
        </label>
        <label>Год выпуска <input v-model.number="form.year" type="number" min="1888" max="2100" required></label>
        <div><label for="film-genre">Жанр</label>
          <select id="film-genre" v-model="form.genreId" required>
            <option value="" disabled>Выберите жанр</option>
            <option v-for="item in snapshot.genres" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
        </div>
        <label>Режиссёр <input v-model.trim="form.director" required maxlength="120"></label>
        <label>Исполнители через запятую <input v-model="form.cast" required></label>
        <label class="wide">Краткое содержание <textarea v-model.trim="form.synopsis" rows="3" maxlength="1200" required></textarea></label>
      </div>
      <fieldset>
        <legend>Доступные носители</legend>
        <div class="check-list">
          <label v-for="item in snapshot.media" :key="item.id">
            <input v-model="form.mediaIds" type="checkbox" :value="item.id"> {{ item.name }}
          </label>
        </div>
      </fieldset>
      <div class="actions">
        <button type="submit" class="primary" :disabled="busy">{{ selected ? 'Сохранить фильм' : 'Добавить фильм' }}</button>
        <button v-if="selected" type="button" class="danger" :disabled="busy" @click="removing = true">Удалить фильм</button>
      </div>
      <div v-if="removing" class="actions confirm">
        <span>Удалить выбранный фильм?</span>
        <button type="button" class="danger" :disabled="busy" @click="remove">Подтвердить</button>
        <button type="button" class="quiet" @click="removing = false">Отмена</button>
      </div>
      <p v-if="error" class="alert" role="alert">{{ error.message }}</p>
      <p v-if="message" class="success" role="status">{{ message }}</p>
    </form>
  </div>
</template>

