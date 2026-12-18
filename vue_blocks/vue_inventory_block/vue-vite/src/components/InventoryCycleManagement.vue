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
    <div v-if="accessLevels.level2 || accessLevels.level2v">
      <div v-if="accessLevels.level2 && authenticated" class="row mt-3">
        <div class="col-md-12 text-end">
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-cycle">+ Create a Cycle</button>
        </div>
      </div>
      <div class='table-responsive mt-3'>
        <div class="text-end">
          <span style="font-size: 0.75rem;">
            Records Per Page
            <select id="records_per_page" class="fs-6 rpp" v-model.number="pageSize">
              <option :value="10">10</option>
              <option :value="25">25</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
              <option :value="250">250</option>
              <option :value="500">500</option>
            </select>
          </span>
        </div>
        <table class='table table-bordered table-hover table-striped'>
          <thead class='thead-light'>
            <tr>
              <th class="table-header">Cycle Name<a href="#" class="filter-link" :class="{ activated: isSortActive('name') }" @click.prevent="toggleSort('name'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('name')"></i></a></th>
              <th>Year<a href="#" class="filter-link" :class="{ activated: isSortActive('inventory_year') }" @click.prevent="toggleSort('inventory_year'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('inventory_year')"></i></a></th>
              <th>Status<a href="#" class="filter-link" :class="{ activated: isSortActive('status') }" @click.prevent="toggleSort('status'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('status')"></i></a></th>
              <th>Initiated By</th>
              <th v-if="accessLevels.level2 || accessLevels.level2v"></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="cycle_search" class="fs-6" v-model="searchTextCN">
                  <button v-if="searchTextCN" type="button" class="search-clear-btn" @click="clearCNSearch()" aria-label="Clear inventory search">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <select id="year_search" class="fs-6" v-model="searchYear">
                    <option value=""></option>
                    <option v-for="year in yearList" :key="year" :value="year">{{ year }}</option>
                  </select>
                  <button v-if="searchYear" type="button" class="search-clear-btn search-clear-btn-select" @click="searchYear = ''" aria-label="Clear year filter">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <select id="status_search" class="fs-6 text-capitalize" v-model="searchTextStatus">
                    <option value=""></option>
                    <option v-for="status in status" :key="status" :value="status">{{ status.replaceAll('_', ' ') }}</option>
                  </select>
                  <button v-if="searchTextStatus" type="button" class="search-clear-btn search-clear-btn-select" @click="searchTextStatus = ''" aria-label="Clear status search">×</button>
                </div>
              </td>
              <td>&nbsp;</td>
              <td v-if="accessLevels.level2 || accessLevels.level2v">&nbsp;</td>
            </tr>
            <tr v-if="filteredListData.length === 0">
              <td colspan="4" class="text-center text-muted">
                No matching records found.
              </td>
            </tr>
            <tr v-for="cycle in paginatedListData" :key="cycle.id">
              <td>
                <a href="#" class="text-muted fs-6" @click.prevent="openHistory(cycle, 'inventory')" data-bs-toggle="modal" data-bs-target="#modal-history" title="View logs"><i class="fa-regular fa-rectangle-list"></i></a>
                {{ cycle.name }}
              </td>
              <td>{{ cycle.inventory_year }}<br/><small class="text-muted">(deadline: {{ cycle.deadline }})</small></td>
              <td><span class="text-capitalize">{{ cycle.status.replaceAll('_', ' ') }}</span></td>
              <td>{{ cycle.first_name }} {{ cycle.last_name }}<br/><small class="text-muted">{{ cycle.root_department }}</small></td>
              <td v-if="accessLevels.level2 || accessLevels.level2v">
                <a href="#" @click.prevent="$router.push({ name: 'inventoryCycleDetails', params: { id: cycle.id } })" title="View/Edit inventory for this cycle"><i class="fa-solid fa-right-to-bracket"></i></a>
                <a href="#" @click.prevent="selectCycle(cycle)" data-bs-toggle="modal" data-bs-target="#modal-edit-cycle" title="View/Edit Cycle"><i class="fa-solid fa-pen-to-square ms-1"></i></a>
                <a v-if="accessLevels.level2" href="#" @click.prevent="selectCycle(cycle)" data-bs-toggle="modal" data-bs-target="#modal-del-cycle" title="Delete cycle"><i class="fa-solid fa-circle-xmark ms-1"></i></a>
              </td>
            </tr>
          </tbody>
        </table>
        <PaginationControls
          :current-page="currentPage"
          :total-pages="totalPages"
          :visible-pages="visiblePages()"
          @go-to-page="goToPage"
          @first-page="firstPage"
          @previous-page="prevPage"
          @next-page="nextPage"
          @last-page="lastPage"
        />
      </div>
    </div>
    <div v-else>
      <div class="alert alert--error">
        <i class="far fa-times-circle fa-2x alert--error-icon"></i> You are not authorized to view this page.
      </div>
    </div>
  </div>
  <!-- Modal Add -->
  <div v-if="accessLevels.level2" class="modal fade" id="modal-add-cycle" tabindex="-1" aria-labelledby="modal-add-cycle-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-cycle-label">Create a New Inventory Cycle</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addCycle" id="form-modal-add-cycle">
          <div class="modal-body">
            <div v-if="screenmsg" class="mt-3">
              <div :class="'alert alert--' + screenmsgtype">
                <i :class="screenmsgicon"></i>
                {{ screenmsg }}
                <span v-if="screenmsgtype === 'error' && showAdminContact"><br/>
                  Please contact one of the admins.
                </span>
              </div>
            </div>
            <fieldset  class="form-group">
              <legend>Inventory Cycle Information</legend>
              <div class="row">
                <div class="col-md-12">
                  <label for="cycleName" class="input-label required">Inventory Cycle Name</label>
                  <input type="text" id="cycleName" name="cycleName" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="year" class="input-label required">Inventory Year</label>
                  <select name="year" id="year" v-model="selectedYear" required>
                    <option value="" disabled>-- select a year --</option>
                    <option v-for="year in yearList" :key="year" :value="year">{{ year }}</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label for="deadline" class="input-label required">Deadline</label>
                  <input type="date" id="deadline" name="deadline" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label for="departments" class="input-label required">Department Association</label>
                  <v-select
                    id="departments"
                    multiple
                    :options="departmentOptions"
                    label="department"
                    v-model="selectedAddDepartments"
                    placeholder="-- select departments --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label for="note" class="input-label">Notes</label>
                  <textarea id="note" rows="3" placeholder="Additional information about this cycle"></textarea>
                </div>
              </div>
            </fieldset>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Close</button>
            <button type="submit" class="btn btn-primary btn-sm">Create</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Delete -->
  <div  v-if="accessLevels.level2" class="modal fade" id="modal-del-cycle" tabindex="-1" aria-labelledby="modal-del-cycle-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-cycle-label">Delete Inventory Cycle</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delCycle">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.name }}</strong> from the system?<br/><br/>Only cycles in draft mode or cancelled can be deleted.</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_invid" id="del_invid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit -->
  <div v-if="accessLevels.level2 || accessLevels.level2v" class="modal fade" id="modal-edit-cycle" tabindex="-1" aria-labelledby="modal-edit-cycle-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-cycle-label">Update Inventory Cycle</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateCycle" id="form-modal-upd-cycle">
          <div class="modal-body">
            <div v-if="screenmsg" class="mt-3">
              <div :class="'alert alert--' + screenmsgtype">
                <i :class="screenmsgicon"></i>
                {{ screenmsg }}
                <span v-if="screenmsgtype === 'error' && showAdminContact"><br/>
                  Please contact one of the admins.
                </span>
              </div>
            </div>
            <div class="fs-6">Created by: {{ selectedRecord.first_name }} {{ selectedRecord.last_name }} <small class="text-muted">({{ selectedRecord.root_department }})</small></div>
            <fieldset class="form-group" :disabled="!canEdit">
              <legend>Inventory Cycle Information</legend>
              <div class="row">
                <div class="col-md-12">
                  <label for="upd_cycleName" class="input-label required">Inventory Cycle Name</label>
                  <input type="text" id="upd_cycleName" name="upd_cycleName" :value="selectedRecord.name" @input="updateField('name', $event)" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="upd_year" class="input-label required">Inventory Year</label>
                  <select name="upd_year" id="upd_year" v-model="selectedRecord.inventory_year" required>
                    <option value="" disabled>-- select a year --</option>
                    <option v-for="year in yearList" :key="year" :value="year">{{ year }}</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label for="upd_deadline" class="input-label required">Deadline</label>
                  <input type="date" id="upd_deadline" name="upd_deadline" :value="selectedRecord.deadline" @input="updateField('deadline', $event)" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label for="upd_departments" class="input-label">Department Association</label>
                  <v-select
                    id="upd_departments"
                    multiple
                    :options="departmentOptions"
                    label="department"
                    v-model="selectedDepartments"
                    placeholder="-- select departments --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label for="upd_note" class="input-label">Notes</label>
                  <textarea id="upd_note" rows="3" :value="selectedRecord.notes" @input="updateField('notes', $event)" placeholder="Additional information about this cycle"></textarea>
                </div>
              </div>
            </fieldset>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_invid" id="upd_invid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">{{ canEdit ? 'Cancel' : 'Close' }}</button>
            <button v-if="canEdit" type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal History -->
  <history-modal
    :record-name="selectedRecord?.name || ''"
    :history="selectedHistory"
    :loading="historyLoading"
    :error="historyError"
    :date-formatter="convertDateFormat"
    @close="unsetSelectedRecord()"
  ></history-modal>
</template>

<script>
import axios from 'axios';
import { globalMixin } from '../mixins/globalMixin.js';
import AppStatus from './parts/AppStatus.vue';
import HistoryModal from './modals/HistoryModal.vue';
import PaginationControls from './parts/PaginationControls.vue';
export default {
  components: {
    AppStatus,
    HistoryModal,
    PaginationControls
  },
  mixins: [globalMixin],
  name: 'InventoryCycleManagement',
  watch: {
    searchTextCN(){
      this.resetClientPagination();
    },
    searchYear(){
      this.resetClientPagination();
    },
    searchTextStatus(){
      this.resetClientPagination();
    },
    selectedYear() {
      this.autoSelectDepartments();
    },
    departments: {
      handler() {
        this.autoSelectDepartments();
      },
      immediate: true
    }
  },

  data: function() {
    const currentYear = new Date().getFullYear();
    return {
      serverSidePagination: false,
      searchTextCN: '',
      searchYear: '',
      searchTextStatus: '',
      selectedYear: currentYear,
      currentYear: currentYear,
      selectedAddDepartments: [],
      selectedDepartments: [],
      status: ['draft', 'in_progress', 'completed', 'cancelled']
    }
  },

  beforeUnmount() {
    const modal = document.getElementById('modal-add-cycle');
    if (modal) {
      modal.removeEventListener('show.bs.modal', this.resetAddCycleForm);
    }
  },

  mounted: function(){
    const url = this.baseurl+'/inventory-cycle-get.php'
    this.getDataList(url, 'inventory');
    const modal = document.getElementById('modal-add-cycle');
    if (modal) {
      modal.addEventListener('show.bs.modal', this.resetAddCycleForm);
    }
  },
  methods: {
    clearCNSearch(){
      this.searchTextCN = '';
    },
    selectCycle(row) {
      this.selectRecord(row);
      this.selectedDepartments = (row.departments || []).map(department =>
        this.departmentOptions.find(option =>
          String(option.id) === String(department.id)
        )
      ).filter(Boolean);
    },
    resetAddCycleForm() {
      this.selectedYear = new Date().getFullYear();
      this.autoSelectDepartments();
    },
    autoSelectDepartments() {
      const cycleType = this.selectedYear % 2 === 0 ? 'even' : 'odd';
      this.selectedAddDepartments = this.departmentOptions.filter(
        department => department.cycle_year === cycleType
      );
    },
    addCycle(e) {
      e.preventDefault();
      if(!this.selectedAddDepartments.length){
        this.screenmsg = 'Please select at least one department.';
        this.screenmsgtype = 'error';
        this.screenmsgicon = this.erroricon;
        this.showAdminContact = false;
        return;
      }
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-cycle'));
      var cn = document.getElementById('cycleName').value;
      var yr = document.getElementById('year').value;
      var dl = document.getElementById('deadline').value;
      const deps = this.selectedAddDepartments.map(department => department.id);
      var nt = document.getElementById('note').value || null;
      axios.post(this.baseurl+'/inventory-cycle-add.php', {
        cycleName: cn, year: yr, deadline: dl, departments: deps, note: nt
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => { console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'inventory_year';
        this.sortDirection = 'desc';
        this.applySort('listData');
        document.getElementById('form-modal-add-cycle').reset();
        this.selectedAddDepartments = [];
        document.getElementById('modal-add-cycle').addEventListener('hidden.bs.modal', () => {
            window.scrollTo({top: 400, behavior: 'smooth'});
          }, { once: true }
        );
        modal.hide();
      }).catch(error => { console.log(error);
        this.showAdminContact = error.response?.status !== 409;
        if(error.response?.data?.message){
          this.screenmsg = error.response.data.message
        } else {
          this.screenmsg = error.message
        }
        this.screenmsgtype = "error",
        this.screenmsgicon = this.erroricon,
        this.code = error.response?.status
        this.$nextTick(() => {//scroll to top of modal
          document.getElementById('modal-add-cycle-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    updateCycle(e) {
      e.preventDefault();
      if(!this.selectedDepartments.length){
        this.screenmsg = 'Please select at least one department.';
        this.screenmsgtype = 'error';
        this.screenmsgicon = this.erroricon;
        this.showAdminContact = false;
        return;
      }
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-cycle'));
      var invid = document.getElementById('upd_invid').value;
      var cn = document.getElementById('upd_cycleName').value;
      var yr = document.getElementById('upd_year').value;
      var dl = document.getElementById('upd_deadline').value;
      const deps = this.selectedDepartments.map(department => department.id);
      var nt = document.getElementById('upd_note').value || null;
      axios.post(this.baseurl+'/inventory-cycle-update.php', {
        id: invid, cycleName: cn, year: yr, deadline: dl, departments: deps, note: nt
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'inventory_year';
        this.sortDirection = 'desc';
        this.applySort('listData');
        this.unsetSelectedRecord();
        document.getElementById('form-modal-upd-cycle').reset();
        this.selectedDepartments = [];
        document.getElementById('modal-edit-cycle').addEventListener('hidden.bs.modal', () => {
            window.scrollTo({top: 400, behavior: 'smooth'});
          }, { once: true }
        );
        modal.hide();
      }).catch(error => {console.log(error);
        this.showAdminContact = error.response?.status !== 409;
        if(error.response?.data?.message){
          this.screenmsg = error.response.data.message
        } else {
          this.screenmsg = error.message
        }
        this.screenmsgtype = "error",
        this.screenmsgicon = this.erroricon,
        this.code = error.response?.status
        this.$nextTick(() => {//scroll to top of modal
          document.getElementById('modal-edit-cycle-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    delCycle(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-cycle'));
      var invid = document.getElementById('del_invid').value;
      axios.post(this.baseurl+'/inventory-cycle-delete.php', {
        id: invid
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'inventory_year';
        this.sortDirection = 'desc';
        this.applySort('listData');
      }).catch(error => {console.log(error);
        this.showAdminContact = error.response?.status !== 409;
        if(error.response?.data?.message){
          this.screenmsg = error.response.data.message
        } else {
          this.screenmsg = error.message
        }
        this.screenmsgtype = "error",
        this.screenmsgicon = this.erroricon,
        this.code = error.response?.status
      }).finally(() => {
        this.unsetSelectedRecord();
        modal.hide();
        this.loading = false;
      });
      window.scrollTo(0, 400);
    },
  },
  computed: {
    filteredListData() {
      const searchText = this.searchTextCN.trim();
      return this.listData.filter(cycle => {
        const matchesCycleSearch = searchText.length < 3 || this.matchesSearch(cycle.name || '', searchText);
        const matchesYear = this.searchYear === '' || String(cycle.inventory_year) === String(this.searchYear);
        const matchesStatus = this.searchTextStatus === '' || String(cycle.status) === String(this.searchTextStatus);
        return matchesCycleSearch && matchesYear && matchesStatus;
      });
    },
    paginatedListData() {
      const pageSize = Number(this.pageSize);
      const start = (this.currentPage - 1) * pageSize;
      return this.filteredListData.slice(start, start + pageSize);
    },
    departmentOptions() {
      return this.departments.map(department => ({
        ...department,
        department: `${department.department} - ${department.custodial_codes.map(c => c.code).join(', ')}`
      }));
    },
    yearList() {
      return Array.from({ length: 4 }, (_, index) => this.currentYear - 1 + index);
    }
  }
};
</script>

<style scoped>
/* Add component-specific styles here */
</style>
