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
      <div class="row mt-3">
        <div class="col-md-6">
          <div class="filter-input-wrapper">
            <input type="text" name="filtertxt" id="filtertxt" v-model.trim="filtertxt" @keydown.esc="clearFilter" class="form-control filter-input filter-box" placeholder="Filter colleges">
            <span v-if="filtertxt" class="filter-clear" @click="clearFilter"><i class="fa-solid fa-xmark"></i></span>
          </div>
        </div>
        <div v-if="accessLevels.level5 && authenticated" class="col-md-6 text-end">
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-college">+ Add a College</button>
        </div>
      </div>
      <div class='table-responsive mt-2'>
        <table class='table table-bordered table-hover table-striped'>
          <thead class='thead-light'>
            <tr>
              <th class="table-header">College<a href="#" class="filter-link" :class="{ activated: isSortActive('college') }" @click.prevent="toggleSort('college'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('college')"></i></a></th>
              <th class="table-header">Abbr<a href="#" class="filter-link" :class="{ activated: isSortActive('abbr') }" @click.prevent="toggleSort('abbr'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('abbr')"></i></a></th>
              <th class="table-header">Admin Group</th>
               <th class="table-header">Viewer Group</th>
              <th v-if="accessLevels.level4 && !viewermode"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="college in filteredColleges">
              <td>
                <a href="#" class="text-muted fs-6" @click.prevent="openHistory(college, 'college')" data-bs-toggle="modal" data-bs-target="#modal-history" title="View logs"><i class="fa-regular fa-rectangle-list"></i></a>
                {{ college.college }}
              </td>
              <td>{{ college.abbr }}</td>
              <td>{{ college.coladgrp }}</td>
              <td>{{ college.vieweradgrp }}</td>
              <td v-if="accessLevels.level4 && !viewermode">
                <a href="" @click="selectRecord(college)" data-bs-toggle="modal" data-bs-target="#modal-edit-college" title="Edit College"><i class="fa-solid fa-pen-to-square"></i></a>
                <a v-if="accessLevels.level5" href="" @click="selectRecord(college)" data-bs-toggle="modal" data-bs-target="#modal-del-college" title="Delete College"><i class="fa-solid fa-circle-xmark ms-1"></i></a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-else>
      <div class="alert alert--error">
        <i class="far fa-times-circle fa-2x alert--error-icon"></i> You are not authorized to view this page.
      </div>
    </div>
  </div>
  <!-- Modal Add -->
  <div v-if="accessLevels.level5" class="modal fade" id="modal-add-college" tabindex="-1" aria-labelledby="modal-add-college-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-college-label">Add a New College</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addCollege" id="form-modal-add-col">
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
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end required">
                College
              </div>
              <div class="col-md-6">
                <input type="text" id="college" name="college" required>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                Abbreviation
              </div>
              <div class="col-md-6">
                <input type="text" id="abbr" name="abbr">
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end required">
                Admin AD Group
              </div>
              <div class="col-md-6">
                <input type="text" id="adminadgroup" name="adminadgroup" required>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end required">
                Viewer AD Group
              </div>
              <div class="col-md-6">
                <input type="text" id="vieweradgroup" name="vieweradgroup" required>
                <div><small>It should exactly match the name of the group on AD. It is case-sensitive.</small></div>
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
  <div v-if="accessLevels.level5" class="modal fade" id="modal-del-college" tabindex="-1" aria-labelledby="modal-del-college-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-college-label">Delete College</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delCollege">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.college }}</strong> from the system?</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_colid" id="del_colid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit -->
  <div  v-if="accessLevels.level4 && !viewermode" class="modal fade" id="modal-edit-college" tabindex="-1" aria-labelledby="modal-edit-college-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-college-label">Update College</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateCollege" id="form-modal-upd-col">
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
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end required">
                College
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_college" name="upd_college" :value="selectedRecord.college" @input="updateField('college', $event)" required>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end">
                Abbreviation
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_abbr" name="upd_abbr" :value="selectedRecord.abbr" @input="updateField('abbr', $event)">
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end required">
                Admin AD Group
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_adminadgroup" name="upd_adminadgroup" :value="selectedRecord.coladgrp" @input="updateField('coladgrp', $event)" required>
              </div>
            </div>
            <div class="row m-2">
              <div class="col-md-4 fw-bold text-end required">
                Viewer AD Group
              </div>
              <div class="col-md-6">
                <input type="text" id="upd_vieweradgroup" name="upd_vieweradgroup" :value="selectedRecord.vieweradgrp" @input="updateField('vieweradgrp', $event)" required>
                <div><small>It should exactly match the name of the group on AD. It is case-sensitive.</small></div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_colid" id="upd_colid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal History -->
  <history-modal
    :record-name="selectedRecord?.college || ''"
    :history="selectedHistory"
    :loading="historyLoading"
    :error="historyError"
    :date-formatter="convertDateFormat"
    @close="unsetSelectedRecord()"
  ></history-modal>
</template>

<script>
import { globalMixin } from '../mixins/globalMixin.js';
import AppStatus from './parts/AppStatus.vue';
import HistoryModal from './modals/HistoryModal.vue';
import axios from 'axios';
export default {
  mixins: [globalMixin],
  components: {
    AppStatus,
    HistoryModal
  },
  name: 'CollegeManagement',

  data: function() {
    return {
      filtertxt: ''
    }
  },

  created() {
    this.sortKey = 'college';
    this.sortDirection = 'asc';
  },

  mounted: function(){
    const url = 'https://web.bftv.ucdavis.edu/inventory/col-get.php'
    this.getDataList(url, 'college')
  },
  methods: {
    filterArray(items, fields = [], minChars = 3) {
      if (!Array.isArray(items)) return [];
      const keyword = this.normalizeFilterValue(this.filtertxt);
      if (keyword.length < minChars) {
        return items;
      }
      return items.filter(item => {
      return fields.some(field => {
          const rawValue = this.getNestedValue(item, field);
          const value = this.normalizeFilterValue(rawValue);
          return value.includes(keyword);
        });
      });
    },
    clearFilter() {
      this.filtertxt = '';
    },
    getNestedValue(obj, path) {
      if (!obj || !path) return null;
      if (typeof path === 'function') {
        return path(obj);
      }
      return String(path).split('.').reduce((acc, part) => {
      return acc && acc[part] !== undefined ? acc[part] : null;
      }, obj);
    },
    normalizeFilterValue(value) {
      if (value === null || value === undefined) return '';
      return String(value).toLowerCase().trim();
    },
    addCollege(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-college'));
      var col = document.getElementById('college').value;
      var abb = document.getElementById('abbr').value;
      var adminadgrp = document.getElementById('adminadgroup').value;
      var vieweradgrp = document.getElementById('vieweradgroup').value;
      axios.post(this.baseurl+'/col-add.php', {
        college: col, abbreviation: abb, adminadgrp: adminadgrp, vieweradgrp: vieweradgrp,
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => { console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'college';
        this.sortDirection = 'asc';
        this.applySort('listData');
        document.getElementById('form-modal-add-col').reset();
        document.getElementById('modal-add-college').addEventListener('hidden.bs.modal', () => {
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
          document.getElementById('modal-add-college-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    updateCollege(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-college'));
      var colid = document.getElementById('upd_colid').value;
      var col = document.getElementById('upd_college').value;
      var abb = document.getElementById('upd_abbr').value;
      var adminadgrp = document.getElementById('upd_adminadgroup').value;
      var vieweradgrp = document.getElementById('upd_vieweradgroup').value;

      axios.post(this.baseurl+'/col-update.php', {
        id: colid, college: col, abbreviation: abb, adminadgrp: adminadgrp, vieweradgrp: vieweradgrp,
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => { console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'college';
        this.sortDirection = 'asc';
        this.applySort('listData');
        this.unsetSelectedRecord();
        document.getElementById('form-modal-upd-col').reset();
        document.getElementById('modal-edit-college').addEventListener('hidden.bs.modal', () => {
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
          document.getElementById('modal-edit-college-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    delCollege(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-college'));
      var colid = document.getElementById('del_colid').value;
      axios.post(this.baseurl+'/col-delete.php', {
        colid: colid
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'college';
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
    filteredColleges() {
      return this.filterArray(this.listData, ['college', 'abbr']);
    }
  }
};
</script>

<style scoped>
/* Add component-specific styles here */
</style>
