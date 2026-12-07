<script setup>
import { computed } from 'vue';
import { useEditor } from '../useEditor.js';

const props = defineProps({ collection: { type: String, required: true }, title: { type: String, required: true } });
const { snapshot, busy, selected, form, removing, message, error, choose, save, remove } =
  useEditor(props.collection, row => ({ name: row?.name ?? '' }), values => ({ name: values.name }));
const rows = computed(() => snapshot.value[props.collection]);
</script>

<template>
  <h2>{{ title }}</h2>
  <div class="columns">
    <section class="card filters">
      <label for="directory-list">{{ title }} в справочнике</label>
      <select id="directory-list" size="8" :value="selected" :disabled="busy" @change="choose($event.target.value)">
        <option v-for="item in rows" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
      <button type="button" class="quiet" :disabled="busy" @click="choose('')">Новая запись</button>
    </section>
    <form class="card editor" @submit.prevent="save">
      <h3>{{ selected ? 'Редактирование записи' : 'Новая запись' }}</h3>
      <label for="directory-name">Название</label>
      <input id="directory-name" v-model.trim="form.name" required maxlength="60"
        :aria-invalid="error?.field === 'name' || null">
      <div class="actions">
        <button type="submit" class="primary" :disabled="busy">{{ selected ? 'Сохранить' : 'Добавить' }}</button>
        <button v-if="selected" type="button" class="danger" :disabled="busy" @click="removing = true">Удалить</button>
      </div>
      <div v-if="removing" class="actions confirm">
        <span>Удалить выбранную запись?</span>
        <button type="button" class="danger" :disabled="busy" @click="remove">Подтвердить</button>
        <button type="button" class="quiet" @click="removing = false">Отмена</button>
      </div>
      <p v-if="error" class="alert" role="alert">{{ error.message }}</p>
      <p v-if="message" class="success" role="status">{{ message }}</p>
    </form>
  </div>
</template>

