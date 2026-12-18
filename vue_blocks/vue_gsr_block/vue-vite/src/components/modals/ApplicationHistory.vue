<template>
  <fieldset v-if="!accessLevels.level0s" class="form-group mt-2">
    <legend class="w-auto">History</legend>
    <div class="row">
      <div class="col-md-12">
        <button class="btn btn-primary btn-sm" type="button" @click="showLogs('application')" style="padding-top: 0.4rem !important">
          {{ logsOpen && logType === 'application' ? 'Hide Application History Logs' : 'Show Application History Logs' }}
        </button>
        <button v-if=" applicantHistory && applicantHistory.length > 0" class="btn btn-primary btn-sm ms-1" type="button" @click="showLogs('hiring')" style="padding-top: 0.4rem !important">
          {{ logsOpen && logType === 'hiring' ? 'Hide Applicant Hiring History' : 'Show Applicant Hiring History' }}
        </button>
        <div v-show="logsOpen" class="col-md-12 mt-2">
          <!-- Application History Logs -->
          <div v-if="logType === 'application'">
            <div v-if="historyLoading" class="text-center py-3">
              <div class="spinner-border spinner-border-sm" role="status">
                <span class="visually-hidden">Loading history...</span>
              </div>
              <span class="ms-2">Loading history...</span>
            </div>
            <div v-else-if="historyError" class="alert alert-danger">
              {{ historyError }}
            </div>
            <div v-else-if="selectedHistory.length === 0" class="text-muted">
              No history is available for this record.
            </div>
            <div v-else class="table-responsive">
              <table class="table text-muted log-table">
                <tr v-for="history in selectedHistory" :key="history.id || history.affected_date">
                  <td style="width: 200px">
                    {{ convertDateFormat(history.affected_date, 'datetime', true) }}
                  </td>
                  <td>
                    <span v-if="history.firstname">
                      {{ history.firstname }}
                      {{ history.lastname }}&nbsp;
                    </span>
                    <span v-html="history.note"></span>
                  </td>
                </tr>
              </table>
            </div>
          </div>
          <!-- Applicant Hiring History -->
          <div v-else-if="logType === 'hiring'">
            <table class="table table-sm">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Date</th>
                  <th>PI/Dep</th>
                  <th>FTE%</th>
                  <th>Salary Point</th>
                </tr>
              </thead>
              <tbody style="font-size: 0.7rem;">
                <tr v-for="appointment in applicantHistory" :key="appointment.sn">
                  <td>{{ appointment.sn }}<br>
                    <span class="text-muted fs-6">
                      {{ appointment.app_type }}
                    </span>
                  </td>
                  <td>{{ convertDateFormat(appointment.start_date, 'date') }} - {{ convertDateFormat(appointment.end_date, 'date') }}<br>
                    <span v-if="appointment.app_type === 'GSR'" class="text-muted fs-6">{{ appointment.appt_type }} - {{ statusAnalyzer(appointment.status, appointment.sent_preview, appointment.approved_pi, appointment.change_request) }}
                    </span>
                    <span v-else class="text-muted fs-6">{{ statusAnalyzerOther(appointment.status) }}</span>
                  </td>
                  <td>
                    <a :href="'mailto:'+appointment.pi_email">{{ appointment.pi_fname }} {{ appointment.pi_lname }}</a><br>
                    <span class="text-muted fs-6">{{ appointment.department }}
                      <span v-if="appointment.abbr">
                        ({{ appointment.abbr }})
                      </span>
                    </span>
                  </td>
                  <td>{{ appointment.fte_percentage }}</td>
                  <td>{{ appointment.step }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </fieldset>
</template>

<script>
export default {

  name: 'ApplicationHistory',

  props: {
    accessLevels: {
      type: Object,
      default: () => ({})
    },
    applicantHistory: {
      type: Array,
      default: () => []
    },
    selectedHistory: {
      type: Array,
      default: () => []
    },
    historyLoading: {
      type: Boolean,
      default: false
    },
    historyError: {
      type: [String, null],
      default: null
    },
    convertDateFormat: {
      type: Function,
      required: true
    },
    statusAnalyzer: {
      type: Function,
      required: true
    },
    statusAnalyzerOther: {
      type: Function,
      required: true
    }
  },

  data() {
    return {
      logsOpen: false,
      logType: ''
    };
  },


  methods: {
    showLogs(type) {
      if (this.logsOpen && this.logType === type) {
        this.logsOpen = false;
        this.logType = '';
        return;
      }
      this.logType = type;
      this.logsOpen = true;
    }
  }
};
</script>