import { inject, nextTick, ref, shallowRef } from 'vue';
import { repository } from './storage/index.js';

export const filmStore = Symbol('filmStore');

export function useEditor(collection, blank, decode) {
  const { snapshot, busy, perform } = inject(filmStore);
  const repo = repository(collection);
  const selected = ref('');
  const original = shallowRef(null);
  const form = ref(blank(null));
  const removing = ref(false);
  const message = ref('');
  const error = ref(null);

  function choose(id) {
    selected.value = id;
    original.value = snapshot.value[collection].find(row => row.id === id) ?? null;
    form.value = blank(original.value);
    removing.value = false;
    message.value = '';
    error.value = null;
  }

  async function save() {
    error.value = null;
    message.value = '';
    const id = selected.value;
    try {
      const dto = decode(form.value);
      const saved = await perform(async () => {
        if (!id) return repo.create(dto);
        await repo.update(id, dto, original.value);
        return id;
      });
      await nextTick();
      choose(saved);
      message.value = id ? 'Изменения сохранены.' : 'Запись добавлена.';
    } catch (failure) {
      error.value = failure;
    }
  }

  async function remove() {
    error.value = null;
    message.value = '';
    try {
      await perform(() => repo.remove(selected.value, original.value));
      await nextTick();
      choose('');
      message.value = 'Запись удалена.';
    } catch (failure) {
      error.value = failure;
      removing.value = false;
    }
  }

  return { snapshot, busy, selected, form, removing, message, error, choose, save, remove };
}

