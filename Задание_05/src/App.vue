<script setup>
import { computed, onMounted, onUnmounted, provide, ref, shallowRef } from 'vue';
import CatalogTab from './components/CatalogTab.vue';
import FilmsTab from './components/FilmsTab.vue';
import DirectoryTab from './components/DirectoryTab.vue';
import SalesTab from './components/SalesTab.vue';
import RankingTab from './components/RankingTab.vue';
import DataTab from './components/DataTab.vue';
import HelpTab from './components/HelpTab.vue';
import { exportAll, STORAGE_KEY } from './storage/index.js';
import { filmStore } from './useEditor.js';

const tabs = [
  { id: 'catalog', label: 'Каталог', component: CatalogTab },
  { id: 'ranking', label: 'Популярные', component: RankingTab },
  { id: 'films', label: 'Фильмы', component: FilmsTab },
  { id: 'genres', label: 'Жанры', component: DirectoryTab, props: { collection: 'genres', title: 'Жанры' } },
  { id: 'media', label: 'Носители', component: DirectoryTab, props: { collection: 'media', title: 'Носители' } },
  { id: 'sales', label: 'Продажи', component: SalesTab },
  { id: 'data', label: 'Данные', component: DataTab },
  { id: 'help', label: 'Справка', component: HelpTab }
];

const active = ref('catalog');
const tab = computed(() => tabs.find(item => item.id === active.value));
const snapshot = shallowRef({ films: [], genres: [], media: [], sales: [] });
const loading = ref(true);
const busy = ref(false);
const syncError = ref('');
let request = 0;

async function refresh() {
  const current = ++request;
  try {
    const data = await exportAll();
    if (request === current) {
      snapshot.value = data;
      syncError.value = '';
    }
  } catch (error) {
    if (request === current) syncError.value = error.message;
  } finally {
    if (request === current) loading.value = false;
  }
}

async function perform(action) {
  if (busy.value) throw new Error('Дождитесь завершения операции.');
  busy.value = true;
  try {
    const result = await action();
    await refresh();
    return result;
  } finally {
    busy.value = false;
  }
}

function sync(event) {
  if (event.key === STORAGE_KEY || event.key === null) void refresh();
}

provide(filmStore, { snapshot, busy, perform, refresh });

onMounted(() => {
  window.addEventListener('storage', sync);
  void refresh();
});
onUnmounted(() => window.removeEventListener('storage', sync));
</script>

<template>
  <div class="shell">
    <header class="masthead">
      <div class="wrapper masthead-inner">
        <h1>Фильмотека</h1>
        <span>Фильмов в каталоге: {{ snapshot.films.length }}</span>
      </div>
    </header>
    <div class="nav-line">
      <nav class="wrapper nav" aria-label="Разделы фильмотеки">
        <button v-for="item in tabs" :key="item.id" type="button"
          :aria-current="active === item.id ? 'page' : null" @click="active = item.id">
          {{ item.label }}
        </button>
      </nav>
    </div>
    <main class="wrapper" :aria-busy="loading || busy">
      <p v-if="syncError" class="alert" role="alert">{{ syncError }}
        <button type="button" class="quiet" @click="refresh">Повторить чтение</button>
      </p>
      <p v-if="loading || busy" class="loading" role="status">{{ loading ? 'Читаем каталог…' : 'Сохраняем изменения…' }}</p>
      <component v-if="!loading" :is="tab.component" :key="tab.id" v-bind="tab.props" />
    </main>
  </div>
</template>


