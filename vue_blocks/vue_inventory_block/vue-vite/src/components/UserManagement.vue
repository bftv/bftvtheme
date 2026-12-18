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
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-user">+ Add a User</button>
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
              <th class="table-header">Name<a href="#" class="filter-link" :class="{ activated: isSortActive('first_name') }" @click.prevent="toggleSort('first_name'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('first_name')"></i></a></th>
              <th class="table-header">Primary Department<a href="#" class="filter-link" :class="{ activated: isSortActive('department') }" @click.prevent="toggleSort('department'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('department')"></i></a></th>
              <th class="table-header">Role<a href="#" class="filter-link" :class="{ activated: isSortActive('role') }" @click.prevent="toggleSort('role'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('role')"></i></a></th>
              <th v-if="accessLevels.level3 || accessLevels.level3r"></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="user_search" class="fs-6" v-model="searchTextUser">
                  <button v-if="searchTextUser" type="button" class="search-clear-btn" @click="clearUserSearch()" aria-label="Clear user filter">×</button>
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
              <td>
                <div class="search-input-wrapper">
                  <select id="role_search" class="fs-6" v-model="searchRole">
                    <option value=""></option>
                    <option v-for="role in roles" :key="role" :value="role">{{ role }}</option>
                  </select>
                  <button v-if="searchRole" type="button" class="search-clear-btn search-clear-btn-select" @click="searchRole = ''" aria-label="Clear role filter">×</button>
                </div>
              </td>
              <td v-if="accessLevels.level3 || accessLevels.level3r">&nbsp;</td>
            </tr>
            <tr v-if="filteredListData.length === 0">
              <td colspan="4" class="text-center text-muted">
                No matching records found.
              </td>
            </tr>
            <tr v-for="user in paginatedListData" :key="user.id">
              <td>
                <a href="#" class="text-muted fs-6" @click.prevent="openHistory(user, 'user')" data-bs-toggle="modal" data-bs-target="#modal-history" title="View logs"><i class="fa-regular fa-rectangle-list"></i></a>
                {{ user.first_name }} {{ user.last_name }} <span v-if="user.active == 0" class="fs-6 secondary-color">(disabled)</span>
              </td>
              <td>{{ user.department }} <span v-if="user.abbr !== ''">({{ user.abbr }})</span></td>
              <td>
                <template v-for="(item, index) in user.display_roles" :key="item.role + '-' + item.lab">
                  <span v-if="item.lab" :title="item.lab" style="cursor: help;">{{ item.role }}</span>
                  <span v-else>{{ item.role }}</span>
                  <span v-if="index < user.display_roles.length - 1">, </span>
                </template>
              </td>
              <td v-if="accessLevels.level3 || accessLevels.level3r">
                <a href="#" @click.prevent="selectUser(user)" data-bs-toggle="modal" data-bs-target="#modal-user" title="View/Edit User"><i class="fa-solid fa-pen-to-square"></i></a>
                <a v-if="accessLevels.level3" href="#" @click.prevent="selectRecord(user)" data-bs-toggle="modal" data-bs-target="#modal-del-user" title="Delete user"><i class="fa-solid fa-circle-xmark ms-1"></i></a>
                <button class="btn btn-sm btn-link btn-resend" v-if="canMasquerade(user)" @click.prevent="masqueradeUser(user)" :title="'Mask as '+user.first_name+' '+user.last_name+'.'"><i class="fa-solid fa-masks-theater ms-1"></i></button>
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
  <div class="modal fade" id="modal-add-user" tabindex="-1" aria-labelledby="modal-add-user-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-user-label">Add a New User</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addUser" id="form-modal-add-user">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <input type="email" name="useremail" id="useremail" placeholder="email@ucdavis.edu" required>
              </div>
              <div class="col-md-12 mt-1">
                <select name="department" id="department" required>
                  <option>-- select a department --</option>
                  <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                </select>
              </div>
            </div>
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
  <div class="modal fade" id="modal-del-user" tabindex="-1" aria-labelledby="modal-del-user-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-user-label">Delete User</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delUser">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.first_name }} {{ selectedRecord.last_name }}</strong> from the system?</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_usrid" id="del_usrid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit -->
  <div class="modal fade" id="modal-user" tabindex="-1" aria-labelledby="modal-user-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-user-label">Edit Information for {{ selectedRecord.first_name }} {{ selectedRecord.last_name }}</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateUser" id="form-modal-upd-user">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-10 text-end">
                <button type="submit" class="btn btn-primary btn-sm" name="refresh-user">Refresh from UC Directory</button>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                First Name
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_userfname" name="upd_userfname" :value="selectedRecord.first_name" @input="updateField('first_name', $event)" disabled>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                Last Name
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_userlname" name="upd_userlname" :value="selectedRecord.last_name" @input="updateField('last_name', $event)" disabled>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                Login ID
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_loginid" name="upd_loginid" :value="selectedRecord.cas_username" @input="updateField('cas_username', $event)" disabled>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                E-mail
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_email" name="upd_email" :value="selectedRecord.email" @input="updateField('email', $event)" disabled>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                Primary Department
              </div>
              <div class="col-md-6">
                <select name="upd_department" id="upd_department" v-model="selectedRecord.depid">
                  <option>-- select a department --</option>
                  <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }} <span v-if="department.abbr">({{ department.abbr }})</span></option>
                </select>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                Other Departments
              </div>
              <div class="col-md-6">
                <v-select
                    id="upd_deps"
                    multiple
                    :options="otherDepartmentOptions"
                    label="departmentName"
                    v-model="selectedDepartments"
                    placeholder="-- select departments --"
                    :taggable="false"
                    :close-on-select="false"
                  />
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                Role
              </div>
              <div class="col-md-6">
                <template v-for="(item, index) in selectedRecord.display_roles" :key="item.role + '-' + item.lab">
                  <span v-if="item.lab">{{ item.role }} <small>({{ item.lab }})</small></span>
                  <span v-else>{{ item.role }}</span>
                  <span v-if="index < selectedRecord.display_roles.length - 1"><br/></span>
                </template>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-6 offset-md-4">
                <input type="checkbox" id="upd_status_check" name="upd_status_check" :value="selectedRecord.active" v-model="usr_status" />
                <label class="radio-check-label" for="upd_status_check">Enable User</label>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-6 offset-md-4">
                <input type="checkbox" id="upd_dephead_check" name="upd_dephead_check" v-model="usr_dephead" :disabled="!!departmentHeadConflict" />
                <label class="radio-check-label" for="upd_dephead_check">Department Head</label>
                <div v-if="departmentHeadConflict" class="small color-poppy mt-1">
                  <i class="fa-solid fa-lock me-1"></i>
                  {{ departmentHeadConflict.first_name }} {{ departmentHeadConflict.last_name }} is already the Department Head for {{ selectedDepartmentName }}. Remove their Department Head designation before assigning another user.
                </div>
                <div v-else-if="inheritedDepartmentHead" class="small text-info mt-1">
                  <i class="fa-solid fa-circle-info me-1"></i>
                  {{ inheritedDepartmentHead.user.first_name }} {{ inheritedDepartmentHead.user.last_name }} is the inherited Department Head from {{ inheritedDepartmentHead.department.department }}. You may assign a separate head to {{ selectedDepartmentName }}.
                </div>
                <div><small class="text-muted">Only one Department Head may be assigned to each department. A Department Head assigned to a parent department may also serve as the Department Head for all its child departments. Department Heads are responsible for signing the final certification form for each custodial code.</small></div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_fullname" id="upd_fullname" :value="selectedRecord.first_name+' '+selectedRecord.last_name" />
            <input type="hidden" name="upd_userid" id="upd_userid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Close</button>
            <button type="submit" class="btn btn-primary btn-sm" name="save-user">Save</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal History -->
  <history-modal
    :record-name="selectedRecord?.first_name+' '+selectedRecord?.last_name || ''"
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
  name: 'UserManagement',

  watch: {
    searchTextUser(){
      this.resetClientPagination();
    },
    searchDep(){
      this.resetClientPagination();
    },
    searchRole(){
      this.resetClientPagination();
    },
    'selectedRecord.depid'(newDepid, oldDepid) {
      if (oldDepid != null && String(newDepid) !== String(oldDepid) && this.selectedRecord) {
        this.selectedRecord.dephead = '0';
      }
      if (newDepid) {
        this.selectedDepartments = this.selectedDepartments.filter(
          department => String(department.id) !== String(newDepid)
        );
      }
    },
  },

  data: function() {
    return {
      serverSidePagination: false,
      searchTextUser: '',
      searchDep: '',
      searchRole: '',
      selectedDepartments: []
    }
  },

  mounted: function(){
    const url = this.baseurl+'/users-get.php'
    this.getDataList(url, 'user')
  },
  methods: {
    clearUserSearch(){
      this.searchTextUser = '';
    },
    selectUser(row) {
      this.selectRecord(row);
      this.selectedDepartments = (row.other_departments || []).map(department =>
        this.departmentOptions.find(option =>
          String(option.id) === String(department.id)
        )
      ).filter(Boolean);
    },
    addUser(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-user'));
      var usremail = document.getElementById('useremail').value;
      var dep = document.getElementById('department').value;
      axios.post(this.baseurl+'/user-add.php', {
        email: usremail, depid: dep
      },{
        headers: { 'Content-Type': 'application/json' }
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'first_name';
        this.sortDirection = 'asc';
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
        document.getElementById('form-modal-add-user').reset();
        modal.hide();
        this.loading = false;
      });
      window.scrollTo(0, 400);
    },
    updateUser(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-user'));
      var usrid = document.getElementById('upd_userid').value;
      var usremail = document.getElementById('upd_email').value;
      var usrdep = document.getElementById('upd_department').value;
      var usrname = document.getElementById('upd_fullname').value;
      var usrstatus = document.getElementById('upd_status_check').checked;
      const deps = this.selectedDepartments.map(department => department.id);
      if (this.usr_dephead && this.departmentHeadConflict) {
        this.screenmsg = 'Remove the existing Department Head before assigning another user.';
        this.screenmsgtype = 'error';
        this.loading = false;
        return;
      }
      var action = '';
      if(usrstatus == true){
        usrstatus = 1;
      } else {
        usrstatus = 0;
      }
      if(e.submitter.name == 'refresh-user'){
        action = 'refresh'
      } else {
        action = 'save'
      }
      axios.post(this.baseurl+'/user-update.php', {
        userid: usrid, email: usremail, depid: usrdep, name: usrname, deps: deps, enabled: usrstatus, dephead: this.usr_dephead ? 1 : 0, mode: action
      },{
        headers: { 'Content-Type': 'application/json' }
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'first_name';
        this.sortDirection = 'asc';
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
        document.getElementById('form-modal-upd-user').reset();
        this.selectedDepartments = [];
        modal.hide();
        this.loading = false;
      });
      window.scrollTo(0, 400);
    },
    delUser(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-user'));
      var deluser = document.getElementById('del_usrid').value;
      axios.post(this.baseurl+'/user-delete.php', {
        deluserid: deluser
      },{
        headers: { 'Content-Type': 'application/json' }
      }).then(response => {
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'first_name';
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
    selectedDepartmentName() {
      return this.departments.find(dep => String(dep.id) === String(this.selectedRecord?.depid))?.department || 'this department';
    },
    departmentHeadConflict() {
      if (!this.selectedRecord?.depid) return null;
      return this.listData.find(user =>
        String(user.depid) === String(this.selectedRecord.depid) &&
        String(user.id) !== String(this.selectedRecord.id) &&
        String(user.dephead) === '1'
      ) || null;
    },
    inheritedDepartmentHead() {
      if (!this.selectedRecord?.depid) return null;
      const visited = new Set();
      let department = this.departments.find(dep => String(dep.id) === String(this.selectedRecord.depid));
      while (department) {
        const parentId = department.parentdep;
        if (parentId === null || parentId === undefined || String(parentId) === '0' || String(parentId) === '' || visited.has(String(parentId))) break;
        visited.add(String(parentId));
        const parent = this.departments.find(dep => String(dep.id) === String(parentId));
        if (!parent) break;
        const user = this.listData.find(user => String(user.depid) === String(parent.id) && String(user.dephead) === '1');
        if (user) return { user, department: parent };
        department = parent;
      }
      return null;
    },
    filteredListData() {
      const searchText = this.searchTextUser.trim();
      return this.listData.filter(user => {
        const matchesUserSearch = searchText.length < 3 || this.matchesSearch(user.first_name || '', searchText) || this.matchesSearch(user.last_name || '', searchText);
        const matchesDep = this.searchDep === '' || String(user.depid) === String(this.searchDep);
        const matchesRole = this.searchRole === '' || String(user.display_role || '').includes(this.searchRole);
        return matchesUserSearch && matchesDep && matchesRole;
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
    usr_status: {
      get() {
        return this.selectedRecord && this.selectedRecord.active == '1';
      },
      set(val) {
        if (this.selectedRecord) {
          this.selectedRecord.active = val ? '1' : '0';
        }
      }
    },
    usr_dephead: {
      get() {
        return this.selectedRecord && this.selectedRecord.dephead == '1';
      },
      set(val) {
        if (this.selectedRecord) {
          this.selectedRecord.dephead = val ? '1' : '0';
        }
      }
    },
    departmentOptions() {
      return this.departments.map(department => ({
        ...department,
        departmentName: `${department.department}`
      }));
    },
    otherDepartmentOptions() {
      return this.departmentOptions.filter(
        department => String(department.id) !== String(this.selectedRecord?.depid)
      );
    },
  }
};
</script>

<style scoped>


</style>
