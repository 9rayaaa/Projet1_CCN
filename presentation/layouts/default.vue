<script setup lang="ts">
import { computed } from 'vue'
import { useSlideContext } from '@slidev/client'
const { $page, $nav } = useSlideContext()
const total = computed(() => $nav.value.total)
</script>

<template>
  <div class="slidev-layout keynote">
    <main class="slide-content"><slot /></main>
    <footer class="slide-footer" aria-label="Pied de page">
      <span>{{ $page === 1 ? '' : 'SecureDocs · Projet 1 · Sécurité des applications' }}</span>
      <span class="folio">{{ String($page).padStart(2, '0') }} <span class="folio-divider">/</span> {{ String(total).padStart(2, '0') }}</span>
    </footer>
  </div>
</template>
