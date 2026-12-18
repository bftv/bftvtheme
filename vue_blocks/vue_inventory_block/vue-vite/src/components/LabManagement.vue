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
    <div v-if="accessLevels.level3 || accessLevels.level3r">
      <div v-if="accessLevels.level3 && authenticated" class="row mt-3">
        <div class="col-md-12 text-end">
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-lab">+ Add a Lab</button>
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
              <th class="table-header">Lab<a href="#" class="filter-link" :class="{ activated: isSortActive('lab') }" @click.prevent="toggleSort('lab'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('lab')"></i></a></th>
              <th>AD Group<a href="#" class="filter-link" :class="{ activated: isSortActive('adgrp') }" @click.prevent="toggleSort('adgrp'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('adgrp')"></i></a></th>
              <th>Department<a href="#" class="filter-link" :class="{ activated: isSortActive('department') }" @click.prevent="toggleSort('department'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('department')"></i></a></th>
              <th v-if="accessLevels.level3 || accessLevels.level3r"></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="lab_search" class="fs-6" v-model="searchTextLab">
                  <button v-if="searchTextLab" type="button" class="search-clear-btn" @click="clearLabSearch()" aria-label="Clear lab search">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="adgrp_search" class="fs-6" v-model="searchTextAD">
                  <button v-if="searchTextAD" type="button" class="search-clear-btn" @click="searchTextAD = ''" aria-label="Clear AD group search">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <select id="dep_search" class="fs-6" v-model="searchDep">
                    <option value=""></option>
                    <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                  <button v-if="searchDep" type="button" class="search-clear-btn search-clear-btn-select" @click="searchDep = ''" aria-label="Clear department filter">×</button>
                </div>
              </td>
              <td v-if="accessLevels.level3 || accessLevels.level3r">&nbsp;</td>
            </tr>
            <tr v-if="filteredListData.length === 0">
              <td colspan="4" class="text-center text-muted">
                No matching records found.
              </td>
            </tr>
            <tr v-for="lab in paginatedListData" :key="lab.id">
              <td>
                <a href="#" class="text-muted fs-6" @click.prevent="openHistory(lab, 'lab')" data-bs-toggle="modal" data-bs-target="#modal-history" title="View logs"><i class="fa-regular fa-rectangle-list"></i></a>
                {{ lab.lab }} <small>({{ lab.type }})</small>
              </td>
              <td><span v-if="lab.adgrp">{{ lab.adgrp }}</span></td>
              <td>{{ lab.department }}</td>
              <td v-if="accessLevels.level3 || accessLevels.level3r">
                <a href="#" @click.prevent="selectLab(lab)" data-bs-toggle="modal" data-bs-target="#modal-edit-lab" title="View/Edit Lab"><i class="fa-solid fa-pen-to-square"></i></a>
                <a v-if="accessLevels.level3" href="#" @click.prevent="selectRecord(lab)" data-bs-toggle="modal" data-bs-target="#modal-del-lab" title="Delete lab"><i class="fa-solid fa-circle-xmark ms-1"></i></a>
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
  <div v-if="accessLevels.level3" class="modal fade" id="modal-add-lab" tabindex="-1" aria-labelledby="modal-add-lab-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-lab-label">Add a New Lab</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addLab" id="form-modal-add-lab">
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
              <legend>Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="lab" class="input-label required">Lab</label>
                  <input type="text" id="lab" name="lab" required>
                </div>
                <div class="col-md-4">
                  <label for="type" class="input-label required">Type</label>
                  <select name="type" id="type" class="text-capitalize" required>
                    <option value="">-- select an option --</option>
                    <option v-for="item in labType" :key="item" :value="item">{{ item }}</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label for="department" class="input-label required">Department</label>
                  <select name="department" id="department" required>
                    <option value="">-- select a department --</option>
                    <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <label for="pi" class="input-label required">PI/Supervisor</label>
                  <select name="pi" id="pi" v-model="selectedAddPI" required>
                    <option value="">-- select a PI --</option>
                    <option v-for="user in users" :key="user.id" :value="user.id">{{ user.first_name }} {{ user.last_name }}</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label for="labmanager" class="input-label">Lab Managers</label>
                  <v-select
                    multiple
                    :options="availableAddLabAdminOptions"
                    label="userName"
                    v-model="selectedAddLabAdmins"
                    placeholder="-- select users --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
                <div class="col-md-4">
                  <label for="labviewer" class="input-label">Report Viewer</label>
                  <v-select
                    multiple
                    :options="availableAddLabReportAdminOptions"
                    label="userName"
                    v-model="selectedAddLabReportAdmins"
                    placeholder="-- select users --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="adgrp" class="input-label">AD Group</label>
                  <input type="text" id="adgrp" name="adgrp">
                  <div><small>AD Groups title should exactly match the name of the group on AD. It is case-sensitive.</small></div>
                </div>
              </div>
            </fieldset>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Close</button>
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Delete -->
  <div  v-if="accessLevels.level3" class="modal fade" id="modal-del-lab" tabindex="-1" aria-labelledby="modal-del-lab-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-lab-label">Delete Lab</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delLab">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.lab }}</strong> from the system?</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_labid" id="del_labid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit -->
  <div v-if="accessLevels.level3 || accessLevels.level3r" class="modal fade" id="modal-edit-lab" tabindex="-1" aria-labelledby="modal-edit-lab-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-lab-label">Update Lab</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateLab" id="form-modal-upd-lab">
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
            <fieldset class="form-group" :disabled="!canEdit">
              <legend>Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="upd_lab" class="input-label required">Lab</label>
                  <input type="text" id="upd_lab" name="upd_lab" :value="selectedRecord.lab" @input="updateField('lab', $event)" required>
                </div>
                <div class="col-md-4">
                  <label for="upd_type" class="input-label required">Type</label>
                  <select name="upd_type" id="upd_type" class="text-capitalize" v-model="selectedRecord.type" required>
                    <option value="">-- select an option --</option>
                    <option v-for="item in labType" :key="item" :value="item">{{ item }}</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label for="upd_dep" class="input-label required">Department</label>
                  <select name="upd_dep" id="upd_dep" v-model="selectedRecord.depid" required>
                    <option value="">-- select a department --</option>
                    <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <label for="upd_pi" class="input-label required">PI/Supervisor</label>
                  <select name="upd_pi" id="upd_pi" v-model="selectedRecord.owner_userid" required>
                    <option value="">-- select a PI --</option>
                    <option v-for="user in users" :key="user.id" :value="user.id">{{ user.first_name }} {{ user.last_name }}</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label for="upd_labmgr" class="input-label">Lab Managers</label>
                  <v-select
                    multiple
                    :options="availableLabAdminOptions"
                    label="userName"
                    v-model="selectedLabAdmins"
                    placeholder="-- select users --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
                <div class="col-md-4">
                  <label for="upd_labvwr" class="input-label">Lab Report Admins</label>
                  <v-select
                    multiple
                    :options="availableLabReportAdminOptions"
                    label="userName"
                    v-model="selectedLabReportAdmins"
                    placeholder="-- select users --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="upd_adgrp" class="input-label">AD Group</label>
                  <input type="text" id="upd_adgrp" name="upd_adgrp" :value="selectedRecord.adgrp" @input="updateField('adgrp', $event)">
                  <div><small>AD Groups title should exactly match the name of the group on AD. It is case-sensitive.</small></div>
                </div>
              </div>
            </fieldset>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_labid" id="upd_labid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">{{ canEdit ? 'Cancel' : 'Close' }}</button>
            <button v-if="canEdit" type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal History -->
  <history-modal
    :record-name="selectedRecord?.lab || ''"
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
  name: 'LabManagement',
  watch: {
    searchTextLab(){
      this.resetClientPagination();
    },
    searchTextAD(){
      this.resetClientPagination();
    },
    searchDep(){
      this.resetClientPagination();
    },
    selectedAddPI(newPiId) {
      if(!newPiId){
        return;
      }
      this.selectedAddLabAdmins = this.selectedAddLabAdmins.filter(user => String(user.id) !== String(newPiId));
      this.selectedAddLabReportAdmins = this.selectedAddLabReportAdmins.filter(user => String(user.id) !== String(newPiId));
    },
    'selectedRecord.owner_userid'(newPiId) {
      if(!newPiId){
        return;
      }
      this.selectedLabAdmins = this.selectedLabAdmins.filter(user => String(user.id) !== String(newPiId));
      this.selectedLabReportAdmins = this.selectedLabReportAdmins.filter(user => String(user.id) !== String(newPiId));
    }
  },

  data: function() {
    return {
      serverSidePagination: false,
      searchTextLab: '',
      searchTextAD: '',
      searchDep: '',
      selectedAddPI: '',
      labType: ['lab', 'office', 'section'],
      selectedAddLabAdmins: [],
      selectedAddLabReportAdmins: [],
      selectedLabAdmins: [],
      selectedLabReportAdmins: []
    }
  },

  mounted: function(){
    const url = this.baseurl+'/lab-get.php'
    this.getDataList(url, 'lab');
  },
  methods: {
    selectLab(lab) {
      this.selectRecord(lab);
      this.selectedLabAdmins = (lab.lab_users || []).filter(user =>
          user.role === 'LabAdmin'
      ).map(labUser =>
        this.userOptions.find(user =>
          String(user.id) ===
          String(labUser.userid)
        )
      ).filter(Boolean);
      this.selectedLabReportAdmins = (lab.lab_users || []).filter(user =>
        user.role === 'LabReportAdmin'
      ).map(labUser =>
        this.userOptions.find(user =>
          String(user.id) ===
          String(labUser.userid)
        )
      ).filter(Boolean);
    },
    clearLabSearch(){
      this.searchTextLab = '';
    },
    selectManager(user) {
      const exists = this.selectedManagers.some(selected =>
        String(selected.id) === String(user.id)
      );
      if(!exists){
        this.selectedManagers.push(user);
      }
      this.managerSearch = '';
    },
    removeManager(userid) {
      this.selectedManagers = this.selectedManagers.filter(user =>
        String(user.id) !== String(userid)
      );
    },
    selectReportAdmin(user) {
      const exists = this.selectedReportAdmins.some(selected =>
        String(selected.id) === String(user.id)
      );
      if(!exists){
        this.selectedReportAdmins.push(user);
      }
      this.reportAdminSearch = '';
    },
    removeReportAdmin(userid) {
      this.selectedReportAdmins = this.selectedReportAdmins.filter(user =>
        String(user.id) !== String(userid)
      );
    },
    addLab(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-lab'));
      var lab = document.getElementById('lab').value;
      var type = document.getElementById('type').value;
      var dep = document.getElementById('department').value;
      var pi = this.selectedAddPI;
      var mgr = this.selectedAddLabAdmins.map(user => user.id);
      var vwr = this.selectedAddLabReportAdmins.map(user => user.id);
      var adgrp = document.getElementById('adgrp').value;
      axios.post(this.baseurl+'/lab-add.php', {
        lab: lab, type: type, department: dep, pi: pi, labmanager: mgr, labviewer: vwr, adgrp: adgrp
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'lab';
        this.sortDirection = 'asc';
        this.applySort('listData');
        document.getElementById('form-modal-add-lab').reset();
        this.selectedAddLabAdmins = [];
        this.selectedAddLabReportAdmins = [];
        this.selectedAddPI = '';
        document.getElementById('modal-add-lab').addEventListener('hidden.bs.modal', () => {
            window.scrollTo({top: 400, behavior: 'smooth'});
          }, { once: true }
        );
        modal.hide();
      }).catch(error => {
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
          document.getElementById('modal-add-lab-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    updateLab(e) {
      e.preventDefault();
      this.loading = true;
      const modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-lab'));
      const mgr = this.selectedLabAdmins.map(user => user.id);
      const vwr = this.selectedLabReportAdmins.map(user => user.id);

      axios.post(this.baseurl + '/lab-update.php', {
        labid: this.selectedRecord.id,
        lab: this.selectedRecord.lab,
        type: this.selectedRecord.type,
        department: this.selectedRecord.depid,
        pi: this.selectedRecord.owner_userid,
        labmanager: mgr,
        labviewer: vwr,
        adgrp: this.selectedRecord.adgrp
      }, {
        headers: { 'Content-Type': 'application/json' }
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message;
        this.screenmsgtype = "success";
        this.screenmsgicon = this.successicon;
        this.listData = response.data.dataList;
        this.sortKey = 'lab';
        this.sortDirection = 'asc';
        this.applySort('listData');
        this.unsetSelectedRecord();
        this.selectedLabAdmins = [];
        this.selectedLabReportAdmins = [];
        document.getElementById('modal-edit-lab').addEventListener('hidden.bs.modal', () => {
            window.scrollTo({top: 400, behavior: 'smooth'});
          }, { once: true }
        );
        modal.hide();
      }).catch(error => {console.log(error);
        this.showAdminContact = error.response?.status !== 409;
        if(error.response?.data?.message){
          this.screenmsg = error.response.data.message;
        } else {
          this.screenmsg = error.message;
        }
        this.screenmsgtype = "error";
        this.screenmsgicon = this.erroricon;
        this.code = error.response?.status;
        this.$nextTick(() => {//scroll to top of modal
          document.getElementById('modal-edit-lab-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    delLab(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-lab'));
      var labid = document.getElementById('del_labid').value;
      axios.post(this.baseurl+'/lab-delete.php', {
        labid: labid
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'lab';
        this.sortDirection = 'asc';
        this.applySort('listData');
      }).catch(error => {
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
      const searchText = this.searchTextLab.trim();
      const searchTextGrp = this.searchTextAD.trim();
      return this.listData.filter(lab => {
        const matchesLabSearch = searchText.length < 3 || this.matchesSearch(lab.lab || '', searchText);
        const matchesADSearch = searchTextGrp.length < 3 || this.matchesSearch(lab.adgrp || '', searchTextGrp);
        const matchesDepartment = this.searchDep === '' || String(lab.depid) === String(this.searchDep);
        return (matchesLabSearch && matchesADSearch && matchesDepartment);
      });
    },
    fullLength() {
      return this.filteredListData.length;
    },
    paginatedListData() {
      const pageSize = Number(this.pageSize);
      const start = (this.currentPage - 1) * pageSize;
      return this.filteredListData.slice(start, start + pageSize);
    },
    userOptions() {
      return this.users.map(user => ({
        ...user,
        userName: `${user.first_name} ${user.last_name}`
      }));
    },
    availableAddLabAdminOptions() {
      const piId = String(this.selectedAddPI || '');
      const reportAdminIds = this.selectedAddLabReportAdmins.map(user => String(user.id));
      return this.userOptions.filter(user => String(user.id) !== piId && !reportAdminIds.includes(String(user.id)));
    },
    availableAddLabReportAdminOptions() {
      const piId = String(this.selectedAddPI || '');
      const labAdminIds = this.selectedAddLabAdmins.map(user => String(user.id));
      return this.userOptions.filter(user => String(user.id) !== piId && !labAdminIds.includes(String(user.id)));
    },
    availableLabAdminOptions() {
      const piId = String(this.selectedRecord?.owner_userid || '');
      const reportAdminIds = this.selectedLabReportAdmins.map(user => String(user.id));
      return this.userOptions.filter(user => String(user.id) !== piId && !reportAdminIds.includes(String(user.id)));
    },
    availableLabReportAdminOptions() {
      const piId = String(this.selectedRecord?.owner_userid || '');
      const labAdminIds = this.selectedLabAdmins.map(user => String(user.id));
      return this.userOptions.filter(user => String(user.id) !== piId && !labAdminIds.includes(String(user.id)));
    },
  }
};
</script>

<style scoped>
/* Add component-specific styles here */
</style>
