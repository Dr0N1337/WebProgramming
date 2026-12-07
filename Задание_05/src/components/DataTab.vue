<script setup>
import { inject, ref, shallowRef } from 'vue';
import { exportAll, importAll, reset } from '../storage/index.js';
import { VERSION } from '../storage/schema.js';
import { localDate } from '../format.js';
import { filmStore } from '../useEditor.js';

const { busy, perform } = inject(filmStore);
const backup = shallowRef(null);
const input = ref(null);
const confirmation = ref('');
const message = ref('');
const error = ref('');

function selectBackup(event) {
  backup.value = event.target.files[0] ?? null;
  confirmation.value = '';
}

async function report(action, success) {
  message.value = '';
  error.value = '';
  try {
    await action();
    message.value = success;
  } catch (failure) {
    error.value = failure.message;
  }
}

async function download() {
  await report(async () => {
    const json = JSON.stringify(await exportAll(), null, 2) + '\n';
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'backup-' + localDate() + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'Резервная копия выгружена.');
}

async function replaceData() {
  const mode = confirmation.value;
  confirmation.value = '';
  if (mode === 'import' && !backup.value) return;
  await report(async () => {
    if (mode === 'import') {
      const raw = await backup.value.text();
      await perform(() => importAll(raw));
      backup.value = null;
      input.value.value = '';
    } else {
      await perform(reset);
    }
  }, mode === 'import' ? 'Копия восстановлена.' : 'Демоданные загружены.');
}
</script>

<template>
  <h2>Данные</h2>
  <section class="card tools">
    <h3>Резервная копия</h3>
    <p>Версия схемы {{ VERSION }}. Выгрузите каталог, справочники и продажи одним JSON-файлом.</p>
    <button class="primary" type="button" :disabled="busy" @click="download">Скачать резервную копию</button>
    <label for="backup-file">Файл для восстановления</label>
    <input id="backup-file" ref="input" type="file" accept=".json,application/json" @change="selectBackup">
    <div class="actions">
      <button type="button" class="quiet" :disabled="busy || !backup" @click="confirmation = 'import'">Восстановить из файла</button>
      <button type="button" class="danger" :disabled="busy" @click="confirmation = 'reset'">Загрузить демоданные</button>
    </div>
    <div v-if="confirmation" class="actions confirm">
      <span>{{ confirmation === 'import' ? 'Заменить текущие данные копией?' : 'Заменить текущие данные демоданными?' }}</span>
      <button type="button" class="danger" :disabled="busy" @click="replaceData">Подтвердить замену</button>
      <button type="button" class="quiet" @click="confirmation = ''">Отмена</button>
    </div>
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <p v-if="message" class="success" role="status">{{ message }}</p>
  </section>
</template>

