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
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-building">+ Add a Building</button>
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
              <th class="table-header">Building<a href="#" class="filter-link" :class="{ activated: isSortActive('building') }" @click.prevent="toggleSort('building'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('building')"></i></a></th>
              <th class="table-header">Code<a href="#" class="filter-link" :class="{ activated: isSortActive('code') }" @click.prevent="toggleSort('code'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('code')"></i></a></th>
              <th>Department Association<a href="#" class="filter-link" :class="{ activated: isSortActive('departmentAssociation') }" @click.prevent="toggleSort('departmentAssociation'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('departmentAssociation')"></i></a></th>
              <th v-if="accessLevels.level3 || accessLevels.level3r"></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="building_search" class="fs-6" v-model="searchTextBuilding">
                  <button v-if="searchTextBuilding" type="button" class="search-clear-btn" @click="clearBuildingSearch()" aria-label="Clear building search">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="building_search" class="fs-6" v-model="searchCode">
                  <button v-if="searchCode" type="button" class="search-clear-btn search-clear-btn-select" @click="searchCode = ''" aria-label="Clear building code filter">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="building_search" class="fs-6" v-model="searchDep">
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
            <tr v-for="building in paginatedListData" :key="building.id">
              <td>
                <a href="#" class="text-muted fs-6" @click.prevent="openHistory(building, 'building')" data-bs-toggle="modal" data-bs-target="#modal-history" title="View logs"><i class="fa-regular fa-rectangle-list"></i></a>
                {{ building.building }} <span v-if="building.abbr">({{ building.abbr }})</span>
              </td>
              <td>{{ building.code }}</td>
              <td>{{  building.departmentAssociation }}</td>
              <td v-if="accessLevels.level3 || accessLevels.level3r">
                <a href="#" @click.prevent="selectBuilding(building)" data-bs-toggle="modal" data-bs-target="#modal-edit-building" title="View/Edit Building"><i class="fa-solid fa-pen-to-square"></i></a>
                <a v-if="accessLevels.level3" href="#" @click.prevent="selectBuilding(building)" data-bs-toggle="modal" data-bs-target="#modal-del-building" title="Delete building"><i class="fa-solid fa-circle-xmark ms-1"></i></a>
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
  <div v-if="accessLevels.level3" class="modal fade" id="modal-add-building" tabindex="-1" aria-labelledby="modal-add-building-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-building-label">Add a New Building</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addBuilding" id="form-modal-add-building">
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
              <legend>Building Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="code" class="input-label required">Code</label>
                  <input type="text" id="code" name="code" required>
                </div>
                <div class="col-md-4">
                  <label for="building" class="input-label required">Building Name</label>
                  <input type="text" id="building" name="building" required>
                </div>
                <div class="col-md-4">
                  <label for="abbr" class="input-label">Abbreviation</label>
                  <input type="text" id="abbr" name="abbr">
                </div>
              </div>
            </fieldset>
            <fieldset  class="form-group">
              <legend>Rooms</legend>
              <div class="row mt-3" v-for="(room, index) in addRooms" :key="index">
                <div class="col-md-4">
                  <input type="text" :id="'code' + index" v-model="room.code" placeholder="Room Code" required>
                </div>
                <div class="col-md-6">
                  <input type="text" :id="'description' + index" v-model="room.description" placeholder="Room Description">
                </div>
                <div class="col-md-2">
                  <a href="#" v-if="addRooms.length > 1" @click.prevent="removeAddRoom(index)" title="Remove room"><i class="fa-solid fa-circle-minus align-middle"></i></a>
                </div>
              </div>
              <div class="row mt-2">
                <div class="col-md-12">
                  <a href="#" @click.prevent="addAnotherRoom"><i class="fa-solid fa-circle-plus"></i> Add another room</a>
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
  <div  v-if="accessLevels.level3" class="modal fade" id="modal-del-building" tabindex="-1" aria-labelledby="modal-del-building-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-building-label">Delete Building</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delBuilding">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.building }}</strong> from the system?<br/><br/>All rooms associated with this building will also be deleted.<br/><br/><strong>Note: </strong>A building cannot be removed if it has any department associated with it.</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_buildingid" id="del_buildingid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit -->
  <div v-if="accessLevels.level3 || accessLevels.level3r" class="modal fade" id="modal-edit-building" tabindex="-1" aria-labelledby="modal-edit-building-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-building-label">Update Building</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateBuilding" id="form-modal-upd-building">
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
              <legend>Building Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="upd_code" class="input-label required">Code</label>
                  <input type="text" id="upd_code" name="upd_code" :value="selectedRecord.code" @input="updateField('code', $event)" required>
                </div>
                <div class="col-md-4">
                  <label for="upd_building" class="input-label ">Building Name</label>
                  <input type="text" id="upd_building" name="upd_building" :value="selectedRecord.building" @input="updateField('building', $event)">
                </div>
                <div class="col-md-4">
                  <label for="upd_abbr" class="input-label ">Abbreviation</label>
                  <input type="text" id="upd_abbr" name="upd_abbr" :value="selectedRecord.abbr" @input="updateField('abbr', $event)">
                </div>
              </div>
              <div v-if="selectedRecord?.departments?.length > 0" class="row mt-3">
                <div class="col-md-12">
                  <label class="input-label">Associated Departments</label>
                  <div>{{ (selectedRecord.departments || []).map(dep => dep.department || dep.abbr).join(', ') || 'None' }}</div>
                </div>
              </div>
            </fieldset>
            <fieldset  class="form-group">
              <legend>Rooms</legend>
              <div class="row mt-3" v-for="(room, index) in updateRooms" :key="room.id || index">
                <div class="col-md-4">
                  <input type="text" :id="'upd_code' + index" v-model="room.code" placeholder="Room Code" required>
                </div>
                <div class="col-md-6">
                  <input type="text" :id="'upd_description' + index" v-model="room.description" placeholder="Room Description">
                </div>
                <div class="col-md-2">
                  <a href="#" v-if="updateRooms.length > 1" @click.prevent="removeUpdRooms(index)" title="Remove room"><i class="fa-solid fa-circle-minus align-middle"></i></a>
                </div>
              </div>
              <div class="row mt-2">
                <div class="col-md-12">
                  <a href="#" @click.prevent="addAnotherUpdRoom"><i class="fa-solid fa-circle-plus"></i> Add another room</a>
                </div>
              </div>
            </fieldset>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_bid" id="upd_bid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">{{ canEdit ? 'Cancel' : 'Close' }}</button>
            <button v-if="canEdit" type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal History -->
  <history-modal
    :record-name="selectedRecord?.building || ''"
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
  name: 'BuildingManagement',
  watch: {
    searchTextBuilding(){
      this.resetClientPagination();
    },
    searchCode(){
      this.resetClientPagination();
    },
    searchDep(){
      this.resetClientPagination();
    },
    listData: {
      handler(buildings){
        if(!Array.isArray(buildings)){ return; }
        buildings.forEach(building => {
          building.departmentAssociation = (building.departments || [])
            .map(department => department.abbr || department.department)
            .join(', ');
        });
      },
      immediate: true
    }
  },

  data: function() {
    return {
      serverSidePagination: false,
      searchTextBuilding: '',
      searchCode: '',
      searchDep: '',
      addRooms: [{code: '', description: ''}],
      updateRooms: [{code: '', description: ''}]
    }
  },

  mounted: function(){
    const url = this.baseurl+'/building-get.php'
    this.getDataList(url, 'building');
  },
  methods: {
    clearBuildingSearch(){
      this.searchTextBuilding = '';
    },
    selectBuilding(row) {
      this.selectRecord(row);
      this.updateRooms = row.rooms && row.rooms.length ? row.rooms.map(room => ({...room})) : [{id: null, code: '', description: ''}];
    },
    addAnotherRoom() {
      this.addRooms.push({
        code: '',
        description: ''
      });
    },
    removeAddRoom(index) {
      if(this.addRooms.length > 1){
        this.addRooms.splice(index, 1);
      }
    },
    addAnotherUpdRoom() {
      this.updateRooms.push({id: null, code: '', description: ''});
    },
    removeUpdRooms(index) {
      if(this.updateRooms.length > 1){
        this.updateRooms.splice(index, 1);
      }
    },
    addBuilding(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-building'));
      var code = document.getElementById('code').value;
      var bldg = document.getElementById('building').value;
      var abb = document.getElementById('abbr').value;
      axios.post(this.baseurl+'/building-add.php', {
        code: code, building: bldg, abbreviation: abb, rooms: this.addRooms
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => { console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'building';
        this.sortDirection = 'asc';
        this.applySort('listData');
        document.getElementById('form-modal-add-building').reset();
        this.addRooms = [{code: '', description: ''}];
        document.getElementById('modal-add-building').addEventListener('hidden.bs.modal', () => {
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
          document.getElementById('modal-add-building-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    updateBuilding(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-building'));
      var bid = document.getElementById('upd_bid').value;
      var code = document.getElementById('upd_code').value;
      var bldg = document.getElementById('upd_building').value;
      var abb = document.getElementById('upd_abbr').value;
      axios.post(this.baseurl+'/building-update.php', {
        id: bid, code: code, building: bldg, abbreviation: abb, rooms: this.updateRooms
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'building';
        this.sortDirection = 'asc';
        this.applySort('listData');
        this.unsetSelectedRecord();
        document.getElementById('form-modal-upd-building').reset();
        this.updateRooms = [{id: null, code: '', description: ''}];
        document.getElementById('modal-edit-building').addEventListener('hidden.bs.modal', () => {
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
          document.getElementById('modal-edit-building-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    delBuilding(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-building'));
      var bid = document.getElementById('del_buildingid').value;
      axios.post(this.baseurl+'/building-delete.php', {
        bid: bid
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'building';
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
      const searchText = this.searchTextBuilding.trim();
      return this.listData.filter(building => {
        const matchesBuildingSearch = searchText.length < 3 || this.matchesSearch(building.building || '', searchText) || this.matchesSearch(building.abbr || '', searchText) || this.matchesSearch(String(building.code || ''), searchText);
        const matchesCode = this.searchCode === '' || String(building.code).toLowerCase().includes(String(this.searchCode).trim().toLowerCase());
        const matchesDep = this.searchDep === '' || String(building.departmentAssociation).toLowerCase().includes(String(this.searchDep).trim().toLowerCase());
        return matchesBuildingSearch && matchesCode && matchesDep;
      });
    },
    fullLength() {
      return this.filteredListData.length;
    },
    paginatedListData() {
      const pageSize = Number(this.pageSize);
      const start = (this.currentPage - 1) * pageSize;
      return this.filteredListData.slice(start, start + pageSize);
    }
  }
};
</script>

<style scoped>
/* Add component-specific styles here */
</style>
