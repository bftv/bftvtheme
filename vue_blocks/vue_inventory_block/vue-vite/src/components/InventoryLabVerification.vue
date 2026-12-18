<template>
  <div class="container-fluid">
    <app-status
      :loading="loading"
      :screenmsg="screenmsg"
      :screenmsgtype="screenmsgtype"
      :screenmsgicon="screenmsgicon"
      :authenticated="authenticated"
      :showAdminContact="showAdminContact"
      @authenticate="authenticate"
    />
    <!-- Fixed, viewport-centered feedback. Teleport avoids parent stacking/scroll containers. -->
    <Teleport to="body">
      <div v-if="feedbackDialog.visible" class="inventory-feedback-overlay" role="presentation">
        <div class="modal-dialog modal-dialog-centered inventory-feedback-dialog" role="dialog" aria-modal="true" aria-labelledby="inventory-feedback-title" aria-describedby="inventory-feedback-message">
          <div class="modal-content shadow">
            <div class="modal-header">
              <h5 id="inventory-feedback-title" class="modal-title">
                <i :class="feedbackDialog.type === 'success' ? 'fa-solid fa-circle-check text-success me-2' : 'fa-solid fa-circle-exclamation text-danger me-2'"></i>{{ feedbackDialog.type === 'success' ? 'Success' : 'Error' }}
              </h5>
            </div>
            <div class="modal-body" id="inventory-feedback-message">{{ feedbackDialog.message }}</div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary" @click="closeFeedbackDialog">OK</button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
    <div v-if="lab" class="mt-3">
      <div class="row mb-3">
        <div class="col-md-12 text-end">
          <a href="#" @click.prevent="$router.push({ name: 'inventoryMain' })" v-if="accessLevels.level2 || accessLevels.level2v"><i class="fa-solid fa-arrow-left me-1"></i>Back to Inventory Cycles</a>
        </div>
      </div>

      <div class="card mb-3">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
            <div>
              <h3 class="mb-2">Equipment Inventory Verification</h3>
              <h5 class="color-putah">{{ lab.lab_name }}</h5>
              <div><strong>Department:</strong> {{ lab.department_name }}</div>
              <div><strong>Principal Investigator:</strong> {{ lab.pi_name || 'Not assigned' }}</div>
              <div><strong>Inventory Cycle:</strong> {{ cycle.name }} ({{ cycle.inventory_year }})</div>
              <div><strong>Deadline:</strong> {{ formatDate(cycle.deadline) }}</div>
            </div>
            <div class="text-end">
              <span class="badge fs-6" :class="reviewStatusClass">{{ formatStatus(lab.review_status) }}</span>
              <div class="small text-muted mt-2" v-if="permissions.can_edit">You can verify equipment assigned to this lab.</div>
              <div class="small text-muted mt-2" v-else>View-only access</div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-md"><div class="card"><div class="card-body text-center"><h3>{{ summary.total }}</h3><div>Total Equipment</div></div></div></div>
        <div class="col-md"><div class="card"><div class="card-body text-center"><h3 class="text-success">{{ summary.verified }}</h3><div>Verified</div></div></div></div>
        <div class="col-md"><div class="card"><div class="card-body text-center"><h3 class="text-danger">{{ summary.unable_to_locate }}</h3><div>Unable to Locate</div></div></div></div>
        <div class="col-md"><div class="card"><div class="card-body text-center"><h3 class="text-warning">{{ summary.needs_correction }}</h3><div>Needs Correction</div></div></div></div>
        <div class="col-md"><div class="card"><div class="card-body text-center"><h3>{{ summary.remaining }}</h3><div>Pending</div></div></div></div>
      </div>

      <div class="card mb-3">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h5 class="mb-0">Verification Progress</h5>
            <strong>{{ summary.reviewed }} of {{ summary.total }} reviewed ({{ summary.percent }}%)</strong>
          </div>
          <div class="progress" role="progressbar" :aria-valuenow="summary.percent" aria-valuemin="0" aria-valuemax="100" style="height:15px">
            <div class="progress-bar bg-success" :style="{ width: summary.percent + '%' }"></div>
          </div>
        </div>
      </div>

      <div v-if="!permissions.can_edit" class="alert alert--info">
        <i class="fa-solid fa-circle-info me-2"></i>You can view the equipment inventory and verification progress for this lab. Only authorized lab personnel can make changes.
      </div>

      <div v-else class="alert alert--info">
        <i class="fa-solid fa-circle-info me-2"></i>Please physically verify each equipment item and report any missing equipment or information that needs correction.
      </div>

      <div class="row mb-3">
        <div class="col-md-4">
          <input type="text" class="filter-input filter-box" v-model="searchText" placeholder="Search equipment, tag, or serial number">
        </div>
        <div class="col-md-3">
          <select class="filter-box" v-model="statusFilter">
            <option value="">All Verification Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="unable_to_locate">Unable to Locate</option>
            <option value="needs_correction">Needs Correction</option>
          </select>
        </div>
        <div class="col-md-5 text-end">
          <button type="button" class="btn btn-primary btn-sm" @click="refreshVerification"><i class="fa-solid fa-rotate me-1"></i>Refresh</button>
        </div>
      </div>

      <div class="card mb-3">
        <div class="card-header card-custom-header">
          <h5 class="mb-0">Equipment Assigned to This Lab <span class="badge bg-secondary ms-2">{{ filteredEquipment.length }}</span></h5>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-striped table-hover mb-0">
              <thead class="thead-light">
                <tr class="row-second-header">
                  <th>UCOP Tag</th>
                  <th>Description</th>
                  <th>Serial Number</th>
                  <th>Manufacturer / Model</th>
                  <th>Location</th>
                  <th>Verification Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="item in filteredEquipment" :key="item.cycle_equipmentid">
                  <tr>
                    <td><strong>{{ item.ucop_tag }}</strong><div v-if="item.asset_status === 'pending_retirement'" class="mt-1"><span class="badge bg-warning text-dark">Pending Retirement</span><div class="small text-muted">Originally requested {{ item.retirement_requested_year || ('cycle #' + (item.retirement_requested_cycleid || 'unknown')) }}</div></div></td>
                    <td>{{ item.asset_description || '—' }}</td>
                    <td>{{ item.serial_number || '—' }}</td>
                    <td>{{ item.manufacturer || '—' }} <span v-if="item.model">/ {{ item.model }}</span></td>
                    <td>{{ item.building_name || '—' }} <span v-if="item.room_code">— {{ item.room_code }}</span></td>
                    <td><span class="badge" :class="verificationStatusClass(item.verification_status)">{{ formatStatus(item.verification_status) }}</span></td>
                    <td>
                      <a href="#" class=" fs-6 text-nowrap" @click.prevent="toggleEquipment(item.cycle_equipmentid)">
                        <i :class="isEquipmentExpanded(item.cycle_equipmentid) ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-right'"></i>
                        {{ isEquipmentExpanded(item.cycle_equipmentid) ? 'Hide' : 'Details' }}
                      </a>
                    </td>
                  </tr>
                  <tr v-if="isEquipmentExpanded(item.cycle_equipmentid)">
                    <td colspan="7">
                      <div class="p-3">
                        <div class="d-flex justify-content-between align-items-center mb-3"><h6 class="mb-0">Equipment Details — {{ item.ucop_tag }}</h6><span class="badge" :class="verificationStatusClass(item.verification_status)">{{ formatStatus(item.verification_status) }}</span></div>
                        <div v-if="item.asset_status === 'pending_retirement'" class="alert alert-warning py-2"><strong>Previously marked for retirement.</strong> Internal retirement request originated in {{ item.retirement_requested_year || ('cycle #' + (item.retirement_requested_cycleid || 'unknown')) }}<span v-if="item.retirement_requested_at"> ({{ item.retirement_requested_at }})</span>. Campus completion is still outstanding. Verify the equipment's current physical status; this notice does not automatically submit a new retirement request.</div>
                        <div class="row g-2 mb-3">
                          <div class="col-md-4"><strong>UCOP Tag:</strong><div>{{ item.ucop_tag }}</div></div>
                          <div class="col-md-4"><strong>Manufacturer:</strong><div>{{ item.manufacturer || '—' }}</div></div>
                          <div class="col-md-4"><strong>Original Location:</strong><div>{{ item.building_name || '—' }} / {{ item.room_code || '—' }}</div></div>
                        </div>
                        <template v-if="drafts[item.cycle_equipmentid]">
                          <div class="row g-3">
                            <div class="col-md-3">
                              <label class="input-label required">Serial Number</label>
                              <input type="text" v-model="drafts[item.cycle_equipmentid].values.serial_number" :disabled="!canWrite" required>
                            </div>
                            <div class="col-md-3">
                              <label class="input-label required">Model</label>
                              <input type="text" v-model="drafts[item.cycle_equipmentid].values.model" :disabled="!canWrite" required>
                            </div>
                            <div class="col-md-6">
                              <label class="input-label required">Description</label>
                              <textarea rows="2" v-model="drafts[item.cycle_equipmentid].values.asset_description" :disabled="!canWrite" required></textarea>
                            </div>
                            <div class="col-md-4">
                              <label class="input-label required">Condition</label>
                              <select v-model="drafts[item.cycle_equipmentid].values.condition_code" :disabled="!canWrite" required>
                                <option value="">Select Condition</option>
                                <option v-for="condition in assetConditions" :key="condition.code" :value="condition.code">{{ condition.code }} - {{ condition.name }}</option>
                              </select>
                            </div>
                            <div class="col-md-4">
                              <label class="input-label required">Building</label>
                              <select v-model.number="drafts[item.cycle_equipmentid].values.buildingid" @change="drafts[item.cycle_equipmentid].values.roomid = null" :disabled="!canWrite" required>
                                <option :value="null">Select building</option>
                                <option v-for="building in buildings" :key="building.id" :value="Number(building.id)">{{ building.building }}</option>
                              </select>
                            </div>
                            <div class="col-md-4">
                              <label class="input-label required">Room</label>
                              <select v-model.number="drafts[item.cycle_equipmentid].values.roomid" :disabled="!canWrite" required>
                                <option :value="null">Select room</option>
                                <option v-for="room in roomsForBuilding(drafts[item.cycle_equipmentid].values.buildingid)" :key="room.id" :value="Number(room.id)">{{ room.code }}
                                </option>
                              </select>
                            </div>
                            <div class="col-md-6">
                              <label class="input-label required">Equipment Owner PI</label>
                              <select v-model.number="drafts[item.cycle_equipmentid].values.pi_userid" :disabled="!canWrite" required>
                                <option :value="null">Select PI</option>
                                <option v-for="pi in pis" :key="pi.id" :value="Number(pi.id)">{{ pi.name }}</option>
                              </select>
                            </div>
                            <div class="col-md-6">
                              <label class="input-label required">Verification Status</label>
                              <select v-model="drafts[item.cycle_equipmentid].verification_status" :disabled="!canWrite" required>
                                <option value="pending">Pending</option>
                                <option value="verified">Verified</option>
                                <option value="unable_to_locate">Unable to Locate</option>
                                <option value="needs_correction">Needs Correction</option>
                              </select>
                            </div>
                            <div class="col-md-12">
                              <label class="input-label d-block required">Equipment Disposition</label>
                              <div class="d-flex flex-wrap gap-3">
                                <div v-for="option in dispositionOptions" :key="option.value">
                                  <input type="radio" :name="'disposition-' + item.cycle_equipmentid" :id="'disposition-' + item.cycle_equipmentid + '-' + option.value" :value="option.value" v-model="drafts[item.cycle_equipmentid].disposition" :disabled="!canWrite" required>
                                  <label :for="'disposition-' + item.cycle_equipmentid + '-' + option.value" class="radio-check-label">{{ option.label }}</label>
                                </div>
                              </div>
                            </div>
                            <template v-if="drafts[item.cycle_equipmentid].disposition !== 'none'">
                              <div class="col-md-12">
                                <label class="input-label required">{{ drafts[item.cycle_equipmentid].disposition === 'lost' ? 'Due diligence — steps taken to locate the equipment' : drafts[item.cycle_equipmentid].disposition === 'retired' ? 'Retirement details' : 'Reason for retirement request' }}</label>
                                <textarea rows="3" v-model="drafts[item.cycle_equipmentid].disposition_notes" :disabled="!canWrite" required></textarea>
                              </div>
                            </template>
                            <template v-if="drafts[item.cycle_equipmentid].disposition === 'retired'">
                              <div class="col-md-6">
                                <label class="input-label">Pickup Order / Reference Number</label>
                                <input type="text" v-model="drafts[item.cycle_equipmentid].pickup_order_number" :disabled="!canWrite">
                              </div>
                              <div class="col-md-6">
                                <label class="input-label">Retirement Documentation (PDF, JPG, PNG; max 10 MB)</label>
                                <input type="file" accept=".pdf,.jpg,.jpeg,.png" @change="setEvidence(item.cycle_equipmentid, $event)" :disabled="!canWrite">
                                <div class="small mt-1" v-if="item.retirement_evidence">
                                  <a href="#" @click.prevent="downloadEvidence(item.retirement_evidence)">{{ item.retirement_evidence.original_name }}</a> (previously uploaded)
                                </div>
                              </div>
                            </template>
                            <div class="col-md-12">
                              <label class="input-label">Verification Notes</label>
                              <textarea rows="2" v-model="drafts[item.cycle_equipmentid].review_notes" :disabled="!canWrite"></textarea>
                            </div>
                          </div>
                          <div v-if="item.proposed_values && Object.keys(item.proposed_values).length" class="small text-muted mt-3">Saved proposed changes: {{ Object.keys(item.proposed_values).map(formatStatus).join(', ') }}</div>
                          <div class="text-end mt-3" v-if="canWrite">
                            <button class="btn btn-primary btn-sm" type="button" :disabled="saving[item.cycle_equipmentid]" @click="saveDraft(item)"><i class="fa-solid fa-floppy-disk me-1"></i>{{ saving[item.cycle_equipmentid] ? 'Saving...' : 'Save Draft' }}</button>
                          </div>
                        </template>
                      </div>
                    </td>
                  </tr>
                </template>
                <tr v-if="filteredEquipment.length === 0"><td colspan="7" class="text-center text-muted py-4">No equipment matches your search or selected filter.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div v-if="canWrite" class="d-flex flex-column align-items-end gap-2 mb-4">
        <div v-if="summary.remaining > 0" class="text-muted small">Review and save all {{ summary.remaining }} remaining equipment items before submitting.</div>
        <div v-if="hasUnsavedChanges" class="text-danger small">You have unsaved changes. Save each changed equipment record before submitting.</div>
        <button type="button" class="btn btn-primary btn-sm" :disabled="submitting || hasUnsavedChanges || summary.remaining > 0 || summary.total === 0 || Object.values(saving).some(Boolean)" @click="submitVerification"><i class="fa-solid fa-paper-plane me-1"></i>{{ submitting ? 'Submitting...' : 'Submit Lab Verification' }}</button>
      </div>
      <div v-if="lab.review_status === 'submitted'" class="alert alert--success mb-4"><i class="fa-solid fa-circle-check me-2"></i>Lab verification has been submitted. Further editing is locked pending administrator review.</div>
      <div v-if="submissionIssues.length" class="alert alert--danger mb-4"><strong>Items requiring attention:</strong><ul class="mb-0 mt-2"><li v-for="issue in submissionIssues" :key="issue">{{ issue }}</li></ul></div>
    </div>
  </div>
  <div class="modal fade" id="inventoryVerificationFeedbackModal" tabindex="-1" aria-labelledby="inventoryVerificationFeedbackTitle" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-sm">
      <div class="modal-content">
        <div class="modal-body text-center">
          <i :class="feedbackType === 'success' ? 'fa-solid fa-circle-check text-success' : 'fa-solid fa-circle-exclamation text-danger'" class="fa-2x mb-3"></i>
          <p class="mb-0">{{ feedbackMessage }}</p>
        </div>
        <div class="modal-footer justify-content-center">
          <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">OK</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';
import { globalMixin } from '../mixins/globalMixin.js';
import AppStatus from './parts/AppStatus.vue';

export default {
  components: { AppStatus },
  mixins: [globalMixin],
  name: 'InventoryLabVerification',

  props: {
    id: { type: String, required: true },
    cycleLabid: { type: String, required: true }
  },

  data: function() {
    return {
      cycle: null,
      lab: null,
      equipment: [],
      buildings: [],
      rooms: [],
      permissions: { can_view: false, can_verify: false, can_edit: false },
      summary: { total: 0, pending: 0, verified: 0, unable_to_locate: 0, needs_correction: 0, reviewed: 0, remaining: 0, percent: 0 },
      searchText: '',
      statusFilter: '',
      expandedEquipment: {},
      drafts: {},
      saving: {},
      evidence: {},
      savedDrafts: {},
      submitting: false,
      submissionIssues: [],
      feedbackDialog: { visible: false, type: 'success', message: '' },
      pis: [],
      feedbackType: 'success',
      feedbackMessage: '',
      assetConditions: [
        { code: 'N1', name: 'New, Excellent' },
        { code: 'N2', name: 'New, Good' },
        { code: 'N3', name: 'New, Fair' },
        { code: 'N4', name: 'New, Poor' },
        { code: 'E1', name: 'Used, Reconditioned, Excellent' },
        { code: 'E2', name: 'Used, Reconditioned, Good' },
        { code: 'E3', name: 'Used, Reconditioned, Fair' },
        { code: 'E4', name: 'Used, Reconditioned, Poor' },
        { code: 'O1', name: 'Used, Without Reconditioning, Excellent' },
        { code: 'O2', name: 'Used, Without Reconditioning, Good' },
        { code: 'O3', name: 'Used, Without Reconditioning, Fair' },
        { code: 'O4', name: 'Used, Without Reconditioning, Poor' },
        { code: 'R1', name: 'Repairs Needed, Excellent' },
        { code: 'R2', name: 'Repairs Needed, Good' },
        { code: 'R3', name: 'Repairs Needed, Fair' },
        { code: 'R4', name: 'Repairs Needed, Poor' }
      ],
      dispositionOptions: [{value:'none',label:'None'},{value:'retired',label:'Retired'},{value:'request_retirement',label:'Request Retirement'},{value:'lost',label:'Lost'}]
    };
  },

  watch: {
    id() {
      this.getLabVerification();
    },
    cycleLabid() {
      this.getLabVerification();
    }
  },

  mounted: function() {
    this.getLabVerification();
  },

  methods: {
    getLabVerification() {
      this.loading = true;
      this.screenmsg = '';
      this.submissionIssues = [];

      return axios.post(this.baseurl + '/inventory-lab-verification-get.php', {
        cycleid: Number(this.id),
        cycle_labid: Number(this.cycleLabid),
        readToken: this.readToken
      }, {
        headers: {'Content-Type': 'application/json'}
      }).then(response => {
        this.cycle = response.data.cycle;
        this.lab = response.data.lab;
        this.equipment = response.data.equipment || [];
        this.buildings = response.data.buildings || [];
        this.rooms = response.data.rooms || [];
        this.pis = response.data.pis || [];
        if(this.pis.length) this.applySort('pis', 'name', 'asc');
        this.drafts = {};
        this.evidence = {};
        this.equipment.forEach(item => {
          const proposed = item.proposed_values || {};
          const id = item.cycle_equipmentid;
          this.drafts[id] = {
            verification_status: item.verification_status || 'pending',
            review_notes: item.review_notes || '',
            disposition: proposed.disposition || 'none',
            disposition_notes: proposed.disposition_notes || '',
            pickup_order_number: proposed.pickup_order_number || '',
            values: {
              asset_description: proposed.asset_description ?? item.asset_description ?? '',
              serial_number: proposed.serial_number ?? item.serial_number ?? '',
              model: proposed.model ?? item.model ?? '',
              condition_code: proposed.condition_code ?? item.condition_code ?? '',
              buildingid: Number(proposed.buildingid ?? item.buildingid) || null,
              roomid: Number(proposed.roomid ?? item.roomid) || null,
              pi_userid: Number(proposed.pi_userid ?? item.pi_userid) || null
            }
          };
        });
        this.savedDrafts = JSON.parse(JSON.stringify(this.drafts));
        this.permissions = response.data.permissions || { can_view: false, can_verify: false, can_edit: false };
        this.summary = response.data.summary || { total: 0, pending: 0, verified: 0, unable_to_locate: 0, needs_correction: 0, reviewed: 0, remaining: 0, percent: 0 };
      }).catch(error => {
        console.log(error);
        this.cycle = null;
        this.lab = null;
        this.equipment = [];
        this.showAdminContact = ![403, 404].includes(error.response?.status);
        this.showFeedbackDialog(error.response?.data?.message || error.message, 'error');
      }).finally(() => {
        this.loading = false;
      });
    },
    refreshVerification() {
      if(this.hasUnsavedChanges && !window.confirm('Discard unsaved changes and refresh?')) return;
      this.getLabVerification();
    },
    roomsForBuilding(buildingid) {
      return this.rooms.filter(room => Number(room.buildingid) === Number(buildingid));
    },
    setEvidence(id, event) {
      const file = event.target.files?.[0] || null;
      this.evidence[id] = file;
    },
    downloadEvidence(evidence) {
      // The download endpoint requires the existing authenticated session.
      window.open(this.baseurl + '/inventory-retirement-file-download.php?id=' + encodeURIComponent(evidence.id), '_blank', 'noopener');
    },
    showFeedbackDialog(message, type = 'success') {
      this.feedbackDialog = { visible: true, type, message: String(message || 'Unknown result') };
    },
    closeFeedbackDialog() {
      this.feedbackDialog.visible = false;
    },
    showFeedback(message, type = 'success') {
      this.feedbackType = type;
      this.feedbackMessage = message;
      this.$nextTick(() => {
        const modalElement = document.getElementById(
          'inventoryVerificationFeedbackModal'
        );
        if (modalElement) {
          bootstrap.Modal.getOrCreateInstance(modalElement).show();
        }
      });
    },
    async saveDraft(item) {
      const id = item.cycle_equipmentid;
      const draft = this.drafts[id];
      if(!draft || !this.canWrite) return;
      if(draft.disposition === 'retired' && !this.evidence[id] && !item.retirement_evidence) {
        this.showFeedbackDialog('Upload retirement documentation before saving.', 'error'); return;
      }
      if(draft.disposition === 'lost') draft.verification_status = 'unable_to_locate';
      this.saving[id] = true;
      this.screenmsg = '';
      const form = new FormData();
      form.append('payload', JSON.stringify({ cycleid: Number(this.id), cycle_labid: Number(this.cycleLabid), cycle_equipmentid: Number(id), ...draft }));
      if(this.evidence[id]) form.append('evidence', this.evidence[id]);
      try {
        const response = await axios.post(this.baseurl + '/inventory-lab-verification-save.php', form);
        await this.getLabVerification();
        this.showFeedback('Draft saved successfully.', 'success');
      } catch(error) {
        this.showFeedback(error.response?.data?.message || error.message, 'error');
      } finally { this.saving[id] = false; }
    },
    async submitVerification() {
      if(!this.canWrite || this.submitting || this.hasUnsavedChanges || this.summary.remaining > 0 || !this.summary.total || Object.values(this.saving).some(Boolean)) return;
      if(!window.confirm('Submit verification for this lab? All equipment reviews will be locked until an administrator requests revisions.')) return;
      this.submitting = true;
      this.submissionIssues = [];
      this.screenmsg = '';
      try {
        const response = await axios.post(this.baseurl + '/inventory-lab-verification-submit.php', {
          cycleid: Number(this.id), cycle_labid: Number(this.cycleLabid)
        }, { headers: { 'Content-Type': 'application/json' } });
        await this.getLabVerification();
        this.showFeedbackDialog(response.data.message || 'Lab verification submitted successfully.', 'success');
      } catch(error) {
        this.submissionIssues = error.response?.data?.issues || [];
        this.showFeedbackDialog(error.response?.data?.message || error.message, 'error');
      } finally {
        this.submitting = false;
      }
    },
    toggleEquipment(id) {
      const key = String(id);
      this.expandedEquipment = { ...this.expandedEquipment, [key]: !this.expandedEquipment[key] };
    },
    isEquipmentExpanded(id) {
      return Boolean(this.expandedEquipment[String(id)]);
    },
    formatDate(value) {
      if(!value) return '—';
      const date = new Date(String(value).substring(0, 10) + 'T00:00:00');
      if(isNaN(date.getTime())) return '—';
      return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    },
    formatStatus(value) {
      if(!value) return 'Pending';
      return String(value).replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
    },
    formatValue(value) {
      if(value === null || value === undefined || value === '') return '—';
      return typeof value === 'object' ? JSON.stringify(value) : String(value);
    },
    verificationStatusClass(status) {
      if(status === 'verified') return 'bg-success';
      if(status === 'unable_to_locate') return 'bg-danger';
      if(status === 'needs_correction') return 'bg-warning text-dark';
      return 'bg-secondary';
    }
  },
  computed: {
    canWrite() { return Boolean(this.authenticated && this.permissions.can_edit); },
    hasUnsavedChanges() {
      if(Object.values(this.evidence).some(file => Boolean(file))) return true;
      return JSON.stringify(this.drafts) !== JSON.stringify(this.savedDrafts);
    },
    filteredEquipment() {
      const search = this.searchText.trim().toLowerCase();
      return this.equipment.filter(item => {
        if(this.statusFilter && item.verification_status !== this.statusFilter) return false;
        if(!search) return true;
        return [item.ucop_tag, item.asset_description, item.serial_number, item.manufacturer, item.model, item.building_name, item.room_code].some(value => String(value ?? '').toLowerCase().includes(search));
      });
    },
    reviewStatusClass() {
      const status = this.lab?.review_status;
      if(status === 'approved') return 'bg-success';
      if(status === 'submitted') return 'bg-primary';
      if(status === 'revision_requested') return 'bg-warning text-dark';
      if(status === 'in_progress') return 'bg-info text-dark';
      return 'bg-secondary';
    }
  }
};
</script>

<style scoped>
.inventory-feedback-overlay {
  position: fixed;
  inset: 0;
  z-index: 20000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.5);
}
.inventory-feedback-dialog {
  width: min(100%, 440px);
  margin: 0;
}
.inventory-feedback-dialog .modal-content {
  background: #fff;
  color: #212529;
  border-radius: .5rem;
}
</style>