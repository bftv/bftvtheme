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
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-dep">+ Add a Department</button>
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
              <th class="table-header">Department<a href="#" class="filter-link" :class="{ activated: isSortActive('department') }" @click.prevent="toggleSort('department'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('department')"></i></a></th>
              <th>Parent</th>
              <th>Support E-mail</th>
              <th v-if="accessLevels.level3 || accessLevels.level3r"></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="department_search" class="fs-6" v-model="searchTextDep">
                  <button v-if="searchTextDep" type="button" class="search-clear-btn" @click="clearDepSearch()" aria-label="Clear Department search">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <select id="parent_search" class="fs-6" v-model="searchParent">
                    <option value=""></option>
                    <option v-for="department in listData" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                  <button v-if="searchParent" type="button" class="search-clear-btn search-clear-btn-select" @click="searchParent = ''" aria-label="Clear parent department filter">×</button>
                </div>
              </td>
              <td>&nbsp;</td>
              <td v-if="accessLevels.level3 || accessLevels.level3r">&nbsp;</td>
            </tr>
            <tr v-if="filteredListData.length === 0">
              <td colspan="4" class="text-center text-muted">
                No matching records found.
              </td>
            </tr>
            <tr v-for="department in paginatedListData" :key="department.id">
              <td>
                <a href="#" class="text-muted fs-6" @click.prevent="openHistory(department, 'department')" data-bs-toggle="modal" data-bs-target="#modal-history" title="View logs"><i class="fa-regular fa-rectangle-list"></i></a>
                {{ department.department }} <span v-if="department.abbr !== ''">({{ department.abbr }})</span>
              </td>
              <td><span v-if="department.parentdep">{{ getDepartmentById(department.parentdep) }}</span></td>
              <td>{{ department.support_email }}</td>
              <td v-if="accessLevels.level3 || accessLevels.level3r">
                <a href="#" @click.prevent="selectDepartment(department)" data-bs-toggle="modal" data-bs-target="#modal-edit-dep" title="View/Edit Department"><i class="fa-solid fa-pen-to-square"></i></a>
                <a v-if="accessLevels.level3" href="#" @click.prevent="selectDepartment(department)" data-bs-toggle="modal" data-bs-target="#modal-del-dep" title="Delete department"><i class="fa-solid fa-circle-xmark ms-1"></i></a>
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
  <div v-if="accessLevels.level3" class="modal fade" id="modal-add-dep" tabindex="-1" aria-labelledby="modal-add-dep-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-dep-label">Add a New Department</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addDep" id="form-modal-add-dep">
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
              <legend>Department Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="department" class="input-label required">Department</label>
                  <input type="text" id="department" name="department" required>
                </div>
                <div class="col-md-4">
                  <label for="abbr" class="input-label">Abbreviation</label>
                  <input type="text" id="abbr" name="abbr">
                </div>
                <div class="col-md-4">
                  <label for="college" class="input-label required">College</label>
                  <select name="college" id="college" required>
                    <option>-- select an option --</option>
                    <option v-for="college in colleges" :key="college.id" :value="college.id">{{ college.college }}</option>
                  </select>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="parentdep" class="input-label" :class="{ 'required': inherit }">Parent</label>
                  <select name="parentdep" id="parentdep" :required="inherit">
                    <option>-- select an option --</option>
                    <option v-for="department in listData" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label for="email" class="input-label">Support E-mail</label>
                  <input type="email" id="email" name="email">
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label for="buildings" class="input-label">Building Association</label>
                  <v-select
                    id="buildings"
                    multiple
                    :options="buildingOptions"
                    label="buildingName"
                    v-model="selectedAddBuildings"
                    placeholder="-- select buildings --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
              </div>
            </fieldset>
            <fieldset  class="form-group">
              <legend>Custodial Codes</legend>
              <div class="row">
                <div class="col-md-12">
                  <label class="radio-check-main-label">Cycle Year</label>
                  <input type="radio" name="cycleYear" id="odd" value="odd" v-model="addCycleYear" required>
                  <label class="radio-check-label" for="odd">Odd-Numbered Years</label>
                  <input type="radio" name="cycleYear" id="even" value="even" v-model="addCycleYear" required>
                  <label class="radio-check-label" for="even">Even-Numbered Years</label>
                </div>
              </div>
              <div class="row mt-3" v-for="(custodial, index) in addCustodialCodes" :key="index">
                <div class="col-md-3">
                  <input type="text" :id="'code' + index" v-model="custodial.code" placeholder="Custodial Code" required>
                </div>
                <div class="col-md-3">
                  <select :id="'repid' + index" v-model="custodial.assetrep_userid" required>
                    <option>-- select a rep --</option>
                    <option v-for="user in users" :key="user.id" :value="user.id">{{ user.first_name }} {{ user.last_name }}</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <input type="text" :id="'description' + index" v-model="custodial.description" placeholder="Description">
                </div>
                <div class="col-md-2">
                  <a href="#" v-if="addCustodialCodes.length > 1" @click.prevent="removeAddCustodialCode(index)" title="Remove custodial code"><i class="fa-solid fa-circle-minus align-middle"></i></a>
                </div>
              </div>
              <div class="row mt-2">
                <div class="col-md-12">
                  <a href="#" @click.prevent="addAnotherCustodialCode"><i class="fa-solid fa-circle-plus"></i> Add another custodial code</a>
                </div>
              </div>
            </fieldset>
            <fieldset>
              <legend>AD Groups & DocuSign Settings</legend>
              <div class="row">
                <div class="col-md-12">
                  <input type="checkbox" id="inherit" name="inherit" v-model="inherit" />
                  <label class="radio-check-label" for="inherit">Inherit AD Groups & DocuSign settings from parent department</label>
                </div>
              </div>
              <div v-if="!inherit">
                <div class="row mt-3">
                  <div><small>AD Groups title should exactly match the name of the group on AD. It is case-sensitive.</small></div>
                  <div class="col-md-6">
                    <label for="orgadgrp" class="input-label" :class="{ 'required': !inherit }">IT Managed Group</label>
                    <input type="text" id="orgadgrp" name="orgadgrp" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="vieweradgrp" class="input-label" :class="{ 'required': !inherit }">Viewer Managed Group</label>
                    <input type="text" id="vieweradgrp" name="vieweradgrp" :required="!inherit">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="invadgrp" class="input-label" :class="{ 'required': !inherit }">Inventory Admin Group</label>
                    <input type="text" id="invadgrp" name="invadgrp" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="invviewergrp" class="input-label" :class="{ 'required': !inherit }">Inventory Viewer Group</label>
                    <input type="text" id="invviewergrp" name="invviewergrp" :required="!inherit">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="dsuserid" class="input-label" :class="{ 'required': !inherit }">DocuSign User ID</label>
                    <input type="text" id="dsuserid" name="dsuserid" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="dstempid" class="input-label" :class="{ 'required': !inherit }">DocuSign Template ID</label>
                    <input type="text" id="dstempid" name="dstempid" :required="!inherit">
                  </div>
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
  <div  v-if="accessLevels.level3" class="modal fade" id="modal-del-dep" tabindex="-1" aria-labelledby="modal-del-dep-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-dep-label">Delete Department</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delDep">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.department }}</strong> from the system?<br/><br/>All of its subdepartments will become top-level departments. Any user and equipment associated with this department will need to be manually moved to another department.<br/><br/>Additionally, all the custodian codes for this department will be deleted as well.</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_depid" id="del_depid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit -->
  <div v-if="accessLevels.level3 || accessLevels.level3r" class="modal fade" id="modal-edit-dep" tabindex="-1" aria-labelledby="modal-edit-dep-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-dep-label">Update Department</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateDep" id="form-modal-upd-dep">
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
              <legend>Department Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="upd_department" class="input-label required">Department</label>
                  <input type="text" id="upd_department" name="upd_department" :value="selectedRecord.department" @input="updateField('department', $event)" required>
                </div>
                <div class="col-md-4">
                  <label for="upd_abbr" class="input-label ">Abbreviation</label>
                  <input type="text" id="upd_abbr" name="upd_abbr" :value="selectedRecord.abbr" @input="updateField('abbr', $event)">
                </div>
                <div class="col-md-4">
                  <label for="upd_college" class="input-label required">College</label>
                  <select name="upd_college" id="upd_college" v-model="selectedRecord.colid" required>
                    <option>-- select an option --</option>
                    <option v-for="college in colleges" :key="college.id" :value="college.id">{{ college.college }}</option>
                  </select>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="upd_parentdep" class="input-label" :class="{ 'required': inheritSettings }">Parent</label>
                  <select name="upd_parentdep" id="upd_parentdep" v-model="selectedRecord.parentdep" :required="inheritSettings">
                    <option>-- select an option --</option>
                    <option v-for="department in listData" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label for="upd_email" class="input-label">Support E-mail</label>
                  <input type="email" id="upd_email" name="upd_email" :value="selectedRecord.support_email" @input="updateField('support_email', $event)">
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label for="upd_buildings" class="input-label">Building Association</label>
                  <v-select
                    id="upd_buildings"
                    multiple
                    :options="buildingOptions"
                    label="buildingName"
                    v-model="selectedBuildings"
                    placeholder="-- select buildings --"
                    :taggable="false"
                    :close-on-select="false"
                  />
                </div>
              </div>
            </fieldset>
            <fieldset  class="form-group">
              <legend>Custodial Codes</legend>
              <div class="row">
                <div class="col-md-12">
                  <label class="radio-check-main-label">Cycle Year</label>
                  <input type="radio" name="upd_cycleYear" id="upd_odd" value="odd" v-model="updCycleYear" required>
                  <label class="radio-check-label" for="upd_odd">Odd-Numbered Years</label>
                  <input type="radio" name="upd_cycleYear" id="upd_even" value="even" v-model="updCycleYear" required>
                  <label class="radio-check-label" for="upd_even">Even-Numbered Years</label>
                </div>
              </div>
              <div class="row mt-3" v-for="(custodial, index) in updCustodialCodes" :key="custodial.id || index">
                <div class="col-md-3">
                  <input type="text" :id="'upd_code' + index" v-model="custodial.code" placeholder="Custodial Code" required>
                </div>
                <div class="col-md-3">
                  <select :id="'upd_repid' + index" v-model="custodial.assetrep_userid" required>
                    <option>-- select a rep --</option>
                    <option v-for="user in users" :key="user.id" :value="user.id">{{ user.first_name }} {{ user.last_name }}</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <input type="text" :id="'upd_description' + index" v-model="custodial.description" placeholder="Description">
                </div>
                <div class="col-md-2">
                  <a href="#" v-if="updCustodialCodes.length > 1" @click.prevent="removeUpdCustodialCode(index)" title="Remove custodial code"><i class="fa-solid fa-circle-minus align-middle"></i></a>
                </div>
              </div>
              <div class="row mt-2">
                <div class="col-md-12">
                  <a href="#" @click.prevent="addAnotherUpdCustodialCode"><i class="fa-solid fa-circle-plus"></i> Add another custodial code</a>
                </div>
              </div>
            </fieldset>
            <fieldset>
              <legend>AD Groups & DocuSign Settings</legend>
              <div class="row mt-3">
                <div class="col-md-12">
                  <input type="checkbox" id="upd_inherit" name="upd_inherit" v-model="inheritSettings" />
                  <label class="radio-check-label" for="upd_inherit">Inherit AD Groups & DocuSign settings from parent department</label>
                </div>
              </div>
              <div v-if="!inheritSettings">
                <div class="row mt-3">
                  <div><small>AD Groups title should exactly match the name of the group on AD. It is case-sensitive.</small></div>
                  <div class="col-md-6">
                    <label for="upd_orgadgrp" class="input-label" :class="{ 'required': !inheritSettings }">IT Managed Group</label>
                    <input type="text" id="upd_orgadgrp" name="upd_orgadgrp" :required="!inheritSettings" :value="selectedRecord.resolved_orgadgrp" @input="updateField('orgadgrp', $event)">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_vieweradgrp" class="input-label" :class="{ 'required': !inheritSettings }">Viewer Managed Group</label>
                    <input type="text" id="upd_vieweradgrp" name="upd_vieweradgrp" :required="!inheritSettings" :value="selectedRecord.resolved_vieweradgrp" @input="updateField('vieweradgrp', $event)">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_invadgrp" class="input-label" :class="{ 'required': !inheritSettings }">Inventory Admin Group</label>
                    <input type="text" id="upd_invadgrp" name="upd_invadgrp" :required="!inheritSettings" :value="selectedRecord.resolved_inventoryadmingrp" @input="updateField('inventoryadmingrp', $event)">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_invviewergrp" class="input-label" :class="{ 'required': !inheritSettings }">Inventory Viewer Group</label>
                    <input type="text" id="upd_invviewergrp" name="upd_invviewergrp" :required="!inheritSettings" :value="selectedRecord.resolved_inventoryviewergrp" @input="updateField('inventoryviewergrp', $event)">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_dsuserid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign User ID</label>
                    <input type="text" id="upd_dsuserid" name="upd_dsuserid" :required="!inheritSettings" :value="selectedRecord.resolved_docusign_userid" @input="updateField('docusign_userid', $event)">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_dstempid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign Template ID</label>
                    <input type="text" id="upd_dstempid" name="upd_dstempid" :required="!inheritSettings" :value="selectedRecord.resolved_docusign_tempid" @input="updateField('docusign_tempid', $event)">
                  </div>
                </div>
              </div>
            </fieldset>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_depid" id="upd_depid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">{{ canEdit ? 'Cancel' : 'Close' }}</button>
            <button v-if="canEdit" type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal History -->
  <history-modal
    :record-name="selectedRecord?.department || ''"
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
  name: 'DepartmentManagement',
  watch: {
    searchTextDep(){
      this.resetClientPagination();
    },
    searchParent(){
      this.resetClientPagination();
    }
  },

  data: function() {
    return {
      serverSidePagination: false,
      searchTextDep: '',
      searchParent: '',
      searchDepartment: '',
      addCycleYear: '',
      addCustodialCodes: [{code: '', description: ''}],
      updCycleYear: '',
      updCustodialCodes: [{code: '', description: ''}],
      inherit: false,
      selectedBuildings: [],
      selectedAddBuildings: []
    }
  },

  mounted: function(){
    const url = this.baseurl+'/dep-get.php'
    this.getDataList(url, 'department');
  },
  methods: {
    getDepartmentById(id) {
      const department = this.listData.find(item => String(item.id) === String(id));
      if (department) {
        return department.department + (department.abbr ? ` (${department.abbr})` : '');
      }
      return '';
    },
    clearDepSearch(){
      this.searchTextDep = '';
    },
    selectDepartment(row) {
      this.selectRecord(row);
      this.updCycleYear = row.cycle_year || '';
      this.updCustodialCodes = row.custodial_codes && row.custodial_codes.length ? row.custodial_codes.map(custodial => ({...custodial})) : [{id: null, code: '', description: ''}];
      this.selectedBuildings = (row.buildings || []).map(building =>
        this.buildingOptions.find(option =>
          String(option.id) === String(building.id)
        )
      ).filter(Boolean);
    },
    addAnotherCustodialCode() {
      this.addCustodialCodes.push({
        code: '',
        description: ''
      });
    },
    removeAddCustodialCode(index) {
      if(this.addCustodialCodes.length > 1){
        this.addCustodialCodes.splice(index, 1);
      }
    },
    addAnotherUpdCustodialCode() {
      this.updCustodialCodes.push({id: null, code: '', description: ''});
    },
    removeUpdCustodialCode(index) {
      if(this.updCustodialCodes.length > 1){
        this.updCustodialCodes.splice(index, 1);
      }
    },
    addDep(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-dep'));
      var dep = document.getElementById('department').value;
      var abb = document.getElementById('abbr').value;
      var coll = document.getElementById('college').value;
      var pdep = document.getElementById('parentdep').value;
      var support = document.getElementById('email').value;
      var inh = this.inherit;
      const bldg = this.selectedAddBuildings.map(building => building.id);
      var orgad = '';
      var viewerad = '';
      var invadgrp = '';
      var invviewergrp = '';
      var dsuserid = '';
      var dstempid = '';
      if(inh == true){
        inh = 1;
      } else {
        inh = 0;
        orgad = document.getElementById('orgadgrp').value;
        viewerad = document.getElementById('vieweradgrp').value;
        invadgrp = document.getElementById('invadgrp').value;
        invviewergrp = document.getElementById('invviewergrp').value;
        dsuserid = document.getElementById('dsuserid').value;
        dstempid = document.getElementById('dstempid').value;
      }
      axios.post(this.baseurl+'/dep-add.php', {
        department: dep, abbreviation: abb, college: coll, parentdep: pdep, support_email: support, inherit: inh, orgadgrp: orgad, vieweradgrp: viewerad, invadmingrp: invadgrp, invviewergrp: invviewergrp, dsuserid: dsuserid, dstempid: dstempid, cycle_year: this.addCycleYear, custodial_codes: this.addCustodialCodes, buildings: bldg
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => { console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'department';
        this.sortDirection = 'asc';
        this.applySort('listData');
        document.getElementById('form-modal-add-dep').reset();
        this.inherit = false;
        this.addCycleYear = '';
        this.addCustodialCodes = [{code: '', description: ''}];
        this.selectedAddBuildings = [];
        document.getElementById('modal-add-dep').addEventListener('hidden.bs.modal', () => {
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
          document.getElementById('modal-add-dep-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    updateDep(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-dep'));
      var depid = document.getElementById('upd_depid').value;
      var dep = document.getElementById('upd_department').value;
      var abb = document.getElementById('upd_abbr').value;
      var coll = document.getElementById('upd_college').value;
      var pdep = document.getElementById('upd_parentdep').value;
      var support = document.getElementById('upd_email').value;
      var inh = document.getElementById('upd_inherit').checked;
      const bldg = this.selectedBuildings.map(building => building.id);
      var orgad = '';
      var viewerad = '';
      var invadgrp = '';
      var invviewergrp = '';
      var dsuserid = '';
      var dstempid = '';
      if(inh == true){
        inh = 1;
      } else {
        inh = 0;
        orgad = document.getElementById('upd_orgadgrp').value;
        viewerad = document.getElementById('upd_vieweradgrp').value;
        invadgrp = document.getElementById('upd_invadgrp').value;
        invviewergrp = document.getElementById('upd_invviewergrp').value;
        dsuserid = document.getElementById('upd_dsuserid').value;
        dstempid = document.getElementById('upd_dstempid').value;
      }
      axios.post(this.baseurl+'/dep-update.php', {
        id: depid, department: dep, abbreviation: abb, college: coll, parentdep: pdep, support_email: support, inherit: inh, orgadgrp: orgad, vieweradgrp: viewerad, invadmingrp: invadgrp, invviewergrp: invviewergrp, dsuserid: dsuserid, dstempid: dstempid, cycle_year: this.updCycleYear, custodial_codes: this.updCustodialCodes, buildings: bldg
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'department';
        this.sortDirection = 'asc';
        this.applySort('listData');
        this.unsetSelectedRecord();
        document.getElementById('form-modal-upd-dep').reset();
        this.updCycleYear = '';
        this.updCustodialCodes = [{id: null, code: '', description: ''}];
        this.selectedBuildings = [];
        document.getElementById('modal-edit-dep').addEventListener('hidden.bs.modal', () => {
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
          document.getElementById('modal-edit-dep-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    delDep(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-dep'));
      var depid = document.getElementById('del_depid').value;
      axios.post(this.baseurl+'/dep-delete.php', {
        depid: depid
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'department';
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
        modal.hide();
        this.loading = false;
      });
      window.scrollTo(0, 400);
    },
  },
  computed: {
    filteredListData() {
      const searchText = this.searchTextDep.trim();
      return this.listData.filter(department => {
        const matchesDepartmentSearch = searchText.length < 3 || this.matchesSearch(department.department || '', searchText) || this.matchesSearch(department.abbr || '', searchText);
        const matchesParent = this.searchParent === '' || String(department.parentdep) === String(this.searchParent);
        return matchesDepartmentSearch && matchesParent;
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
    buildingOptions() {
      return this.buildings.map(building => ({
        ...building,
        buildingName: `${building.building}`
      }));
    },
    inheritSettings: {
      get() {
        return this.selectedRecord.inherit === '1';
      },
      set(value) {
        this.selectedRecord.inherit = value ? '1' : '0';
      }
    }
  }
};
</script>

<style scoped>
/* Add component-specific styles here */
</style>
