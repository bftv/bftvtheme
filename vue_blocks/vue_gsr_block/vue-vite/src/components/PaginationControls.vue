<template>
  <nav v-if="totalPages > 1" aria-label="Page navigation">
    <ul class="pagination pagination-sm justify-content-center flex-wrap">
      <!-- First page -->
      <li class="page-item" :class="{ disabled: currentPage === 1 }">
        <button type="button" class="page-link" :disabled="currentPage === 1" aria-label="First page" @click="$emit('first-page')">
          <i class="fa-solid fa-angles-left"></i>
        </button>
      </li>
      <!-- Previous page -->
      <li class="page-item" :class="{ disabled: currentPage === 1 }">
        <button type="button" class="page-link" :disabled="currentPage === 1" aria-label="Previous page" @click="$emit('previous-page')">
          <i class="fa-solid fa-angle-left"></i>
        </button>
      </li>
      <!-- Page numbers -->
      <li v-for="page in visiblePages" :key="page" class="page-item" :class="{active: currentPage === page, disabled: typeof page !== 'number'}">
        <button v-if="typeof page === 'number'" type="button" class="page-link" :aria-current="currentPage === page ? 'page' : undefined" @click="$emit('go-to-page', page)">
          {{ page }}
        </button>
        <span v-else class="page-link" aria-hidden="true">&hellip;</span>
      </li>
      <!-- Next page -->
      <li class="page-item" :class="{ disabled: currentPage === totalPages }">
        <button type="button" class="page-link" :disabled="currentPage === totalPages" aria-label="Next page" @click="$emit('next-page')">
          <i class="fa-solid fa-angle-right"></i>
        </button>
      </li>
      <!-- Last page -->
      <li class="page-item" :class="{ disabled: currentPage === totalPages }">
        <button type="button" class="page-link" :disabled="currentPage === totalPages" aria-label="Last page" @click="$emit('last-page')">
          <i class="fa-solid fa-angles-right"></i>
        </button>
      </li>
    </ul>
  </nav>
</template>

<script>
export default {
  name: 'PaginationControls',

  props: {
    currentPage: {
      type: Number,
      required: true
    },
    totalPages: {
      type: Number,
      required: true
    },
    visiblePages: {
      type: Array,
      required: true
    },
    startRecord: {
      type: Number,
      default: 0
    },
    endRecord: {
      type: Number,
      default: 0
    },
    totalRecords: {
      type: Number,
      default: 0
    }
  },

  emits: [
    'go-to-page',
    'first-page',
    'previous-page',
    'next-page',
    'last-page'
  ]
};
</script>