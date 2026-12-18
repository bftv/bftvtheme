<template>
  <div class="modal fade" id="modal-history" tabindex="-1" aria-labelledby="modal-history-label" aria-hidden="true">
    <div class="modal-dialog modal-lg">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-history-label">History Log for {{ recordName }}</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="$emit('close')"></button>
        </div>
        <div class="modal-body">
          <div class="row m-2">
            <div class="col-md-12 mt-1">
              <div v-if="loading" class="text-center py-3">
                <div class="spinner-border spinner-border-sm" role="status">
                  <span class="visually-hidden">Loading history...</span>
                </div>
                <span class="ms-2">Loading history...</span>
              </div>
              <div v-else-if="error" class="alert alert-danger">{{ error }}</div>
              <div v-else-if="history.length === 0" class="text-muted">No history is available for this record.</div>
              <div v-else class="table-responsive">
                <table class="table text-muted log-table">
                  <tbody>
                    <tr v-for="item in history" :key="item.id">
                      <td style="width: 200px">{{ dateFormatter(item.created_at, 'datetime', true) }}</td>
                      <td><span v-if="item.userid == 0">System</span><span v-else>{{ item.first_name }} {{ item.last_name }}</span> {{ item.action }} this record.
                        <span v-if="item.note">
                          ({{ item.note }})
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="$emit('close')">Close</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>

export default {
  name: 'HistoryModal',

  props: {
    recordName: {
      type: String,
      default: ''
    },
    history: {
      type: Array,
      default: () => []
    },
    loading: {
      type: Boolean,
      default: false
    },
    error: {
      type: String,
      default: ''
    },
    dateFormatter: {
      type: Function,
      required: true
    }
  },

  emits: ['close']
};
</script>