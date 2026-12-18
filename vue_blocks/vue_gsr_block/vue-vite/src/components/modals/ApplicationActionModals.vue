<template>
  <div>
    <!-- Add Note Modal -->
    <div class="modal fade" id="modalAddNote">
      <div class="modal-dialog">
        <div class="modal-content">
          <form @submit.prevent="submitAddNote">
            <div class="modal-body">
              <div class="row">
                <div class="col-md-12">
                  <p>
                    Add a note for
                    <strong>{{ selectedRecord.app_type }}</strong>
                    application#
                    <strong>{{ selectedRecord.sn }}</strong>
                    for
                    <strong>
                      {{ selectedRecord.gsr_fname }}
                      {{ selectedRecord.gsr_lname }}
                    </strong>:
                  </p>
                </div>
                <div class="col-md-12 mt-3">
                  <input type="text" v-model.trim="note" placeholder="Notes such as Payroll INC#" required />
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="close">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Add Note</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Reject App Modal -->
    <div class="modal fade" id="modalRejectApp">
      <div class="modal-dialog">
        <div class="modal-content">
          <form @submit.prevent="submitReject">
            <div class="modal-body">
              <p>
                Are you sure you want to reject
                <strong>{{ selectedRecord.app_type }}</strong>
                application#
                <strong>{{ selectedRecord.sn }}</strong>
                for
                <strong>
                  {{ selectedRecord.gsr_fname }}
                  {{ selectedRecord.gsr_lname }}
                </strong>?
              </p>
              <div class="mt-3">
                <input type="text" v-model.trim="rejectReason" placeholder="Optional Reason" />
              </div>
              <p class="text-muted small">
                The PI or the Submitter will not be notified.
              </p>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="close">No</button>
              <button type="submit" class="btn btn-primary btn-sm">Yes</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Void App Modal -->
    <div class="modal fade" id="modalVoidApp">
      <div class="modal-dialog">
        <div class="modal-content">
          <form @submit.prevent="submitVoid">
            <div class="modal-body">
              <p>
                Are you sure you want to void
                <strong>{{ selectedRecord.app_type }}</strong>
                application#
                <strong>{{ selectedRecord.sn }}</strong>
                for
                <strong>
                  {{ selectedRecord.gsr_fname }}
                  {{ selectedRecord.gsr_lname }}
                </strong>?
              </p>
              <div>
                <input type="checkbox" id="restart_app" v-model="restart" />
                <label class="radio-check-label" for="restart_app">Restart this application</label>
              </div>
              <div class="mt-3">
                <input type="text" v-model.trim="voidReason" placeholder="Reason (required)" required />
              </div>
              <p class="text-muted small">
                The PI or the Submitter will not be notified.
              </p>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="close">No</button>
              <button type="submit" class="btn btn-primary btn-sm">Yes</button>
            </div>
          </form>
        </div>
      </div>
    </div>


    <!-- Complete App Modal -->
    <div class="modal fade" id="modalCompApp">
      <div class="modal-dialog">
        <div class="modal-content">
          <form @submit.prevent="submitComplete">
            <div class="modal-body">
              <p>
                Are you sure you want to manually mark complete
                <strong>{{ selectedRecord.app_type }}</strong>
                application#
                <strong>{{ selectedRecord.sn }}</strong>
                for
                <strong>
                  {{ selectedRecord.gsr_fname }}
                  {{ selectedRecord.gsr_lname }}
                </strong>?
              </p>
              <p class="text-muted small">
                This action cannot be undone.
              </p>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="close">No</button>
              <button type="submit" class="btn btn-primary btn-sm">Yes</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- User Info Modal -->
    <div class="modal fade" id="modalUserInfo">
      <div class="modal-dialog modal-xl">
        <div v-if="selectedRecord && selectedRecord.sn" class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title fs-5" id="modal-applicant-label">Applicant Information for {{ selectedRecord.gsr_fname }} {{ selectedRecord.gsr_lname }}</h3>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="close"></button>
          </div>
          <div class="modal-body">
            <div class="row">
              <div class="col-md-6">
                <strong>Applicant E-mail: </strong><a :href="'mailto:'+selectedRecord.gsr_email">{{ selectedRecord.gsr_email }}</a><br/>
                <strong>Sponsoring PI: </strong><a :href="'mailto:'+selectedRecord.pi_email">{{ selectedRecord.pi_fname }} {{ selectedRecord.pi_lname }}</a><br/>
                <strong>Sponsoring Department: </strong>{{ selectedRecord.department }}<br/>
                <strong>Hiring Period for this Application : </strong>{{ convertDateFormat(selectedRecord.start_date, 'date') }} - {{ convertDateFormat(selectedRecord.end_date, 'date') }}
              </div>
            </div>
            <fieldset v-if="selectedRecord.applicant_history && selectedRecord.applicant_history.length > 0" class="form-group mt-2">
              <legend  class="w-auto">Applicant History</legend>
              <table class="table table-sm">
                <thead class='thead-light'>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>PI/Dep</th>
                    <th>FTE%</th>
                    <th>Salary Point</th>
                  </tr>
                </thead>
                <tbody style="font-size: 0.7rem;">
                  <tr v-for="appointment in selectedRecord.applicant_history" :key="appointment.sn">
                    <td>{{ appointment.sn }}<br><span class="text-muted fs-6">{{ appointment.app_type }}</span></td>
                    <td>{{ convertDateFormat(appointment.start_date, 'date') }} - {{ convertDateFormat(appointment.end_date, 'date') }}<br>
                      <span v-if="appointment.app_type == 'GSR'" class="text-muted fs-6">{{ appointment.appt_type }} - {{ statusAnalyzer(appointment.status, appointment.sent_preview, appointment.approved_pi, appointment.change_request) }}</span>
                      <span v-else class="text-muted fs-6">{{ statusAnalyzerOther(appointment.status) }}</span>
                    </td>
                    <td>
                      <a :href="'mailto:' + appointment.pi_email">{{ appointment.pi_fname }} {{ appointment.pi_lname }}</a><br>
                      <span class="text-muted fs-6">{{ appointment.department }}<span v-if="appointment.abbr">({{ appointment.abbr }})</span>
                      </span>
                    </td>
                    <td>{{ appointment.fte_percentage }}</td>
                    <td>{{ appointment.step }}</td>
                  </tr>
                </tbody>
              </table>
            </fieldset>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="close">Close</button>
          </div>
        </div>
      </div>
    </div>
     <!-- User PI Modal -->
    <div class="modal fade" id="modalPiInfo">
      <div class="modal-dialog modal-xl">
        <div v-if="selectedRecord && selectedRecord.sn" class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title fs-5" id="modal-applicant-label">Hiring History by {{ selectedRecord.pi_fname }} {{ selectedRecord.pi_lname }}</h3>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="close"></button>
          </div>
          <div class="modal-body">
            <div class="row">
              <div class="col-md-6">
                <strong>E-mail: </strong><a :href="'mailto:'+selectedRecord.pi_email">{{ selectedRecord.pi_email }}</a><br/>
                <strong>Department: </strong>{{ selectedRecord.department }} <span v-if="selectedRecord.abbr">({{ selectedRecord.abbr }})</span>
              </div>
            </div>
            <div v-if="piHiringLoading" class="text-center py-4">
              <div class="spinner-border spinner-border-sm text-secondary" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
              <span class="ms-2">
                Loading hiring history...
              </span>
            </div>
            <div v-else-if="piHiringError" class="alert alert--error">
              {{ piHiringError }}
            </div>
            <fieldset v-else-if="piHiring.length > 0" class="form-group mt-2">
              <legend  class="w-auto">Hired Appointments</legend>
              <span class="text-muted fs-6">{{ piHiring.length }} current/previous hires returned.</span>
              <table class="table table-sm">
                <thead class='thead-light'>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Applicant</th>
                    <th>FTE%</th>
                    <th>Salary Point</th>
                  </tr>
                </thead>
                <tbody style="font-size: 0.7rem;">
                  <tr v-for="appointment in piHiring" :key="appointment.sn">
                    <td>{{ appointment.sn }}<br><span class="text-muted fs-6">{{ appointment.app_type }}</span></td>
                    <td>{{ convertDateFormat(appointment.start_date, 'date') }} - {{ convertDateFormat(appointment.end_date, 'date') }}<br>
                      <span v-if="appointment.app_type == 'GSR'" class="text-muted fs-6">{{ appointment.appt_type }} - {{ statusAnalyzer(appointment.status, appointment.sent_preview, appointment.approved_pi, appointment.change_request) }}</span>
                      <span v-else class="text-muted fs-6">{{ statusAnalyzerOther(appointment.status) }}</span>
                    </td>
                    <td>
                      <a :href="'mailto:' + appointment.gsr_email">{{ appointment.gsr_fname }} {{ appointment.gsr_lname }}</a>
                    </td>
                    <td>{{ appointment.fte_percentage }}</td>
                    <td>{{ appointment.step }}</td>
                  </tr>
                </tbody>
              </table>
            </fieldset>
            <div v-else class="alert alert--info">
              No hiring records were found for this supervisor in this department.
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="close">Close</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ApplicationActionModals',

  props: {
    selectedRecord: {
      type: Object,
      required: true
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
    },
    piHiring: {
      type: Array,
      default: () => []
    },
    piHiringLoading: {
      type: Boolean,
      default: false
    },
    piHiringError: {
      type: String,
      default: ''
    }
  },

  emits: [
    'add-note',
    'reject',
    'void',
    'complete',
    'close'
  ],

  data() {
    return {
      note: '',
      rejectReason: '',
      voidReason: '',
      restart: false
    };
  },

  methods: {
    submitAddNote() {
      this.$emit('add-note', {
        sn: this.selectedRecord.sn,
        sid: this.selectedRecord.sid,
        note: this.note
      });
    },

    submitReject() {
      this.$emit('reject', {
        sn: this.selectedRecord.sn,
        sid: this.selectedRecord.sid,
        reason: this.rejectReason
      });
    },

    submitVoid() {
      this.$emit('void', {
        sn: this.selectedRecord.sn,
        sid: this.selectedRecord.sid,
        envid: this.selectedRecord.envelope_id,
        reason: this.voidReason,
        restart: this.restart ? 1 : 0
      });
    },

    submitComplete() {
      this.$emit('complete', {
        sn: this.selectedRecord.sn,
        sid: this.selectedRecord.sid
      });
    },

    close() {
      this.resetFields();
      this.$emit('close');
    },

    resetFields() {
      this.note = '';
      this.rejectReason = '';
      this.voidReason = '';
      this.restart = false;
    }
  }
};
</script>