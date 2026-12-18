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
    <div v-if="accessLevels.level1 || accessLevels.level1r">
      <div v-if="importReport" class="alert alert-info mt-3">
        <strong>Import report</strong>
        <div>Equipment added: {{ importReport.added }}; updated: {{ importReport.updated }}; unchanged: {{ importReport.unchanged }}</div>
        <div>Users added: {{ importReport.users_added.length }}; users failed: {{ importReport.users_failed.length }}; rooms added: {{ importReport.rooms_added.length }}; permission rejected: {{ importReport.permission_rejected.length }}</div>
        <div>Server log: {{ importReport.log_file }}</div>
        <details><summary>Full import report</summary><pre class="small" style="white-space:pre-wrap">{{ JSON.stringify(importReport, null, 2) }}</pre></details>
      </div>
      <div v-if="accessLevels.level2 && authenticated" class="row mt-3">
        <div class="col-md-12 text-end">
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-import-eq"><i class="fa-solid fa-file-import me-1"></i>Import</button>
          <button type="button" class="btn btn-primary btn-sm ms-1" data-bs-toggle="modal" data-bs-target="#modal-add-eq">+ Add an Equipment</button>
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
              <th class="table-header">Equipment<a href="#" class="filter-link" :class="{ activated: isSortActive('ucop_tag') }" @click.prevent="toggleSort('ucop_tag'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('ucop_tag')"></i></a></th>
              <th>Department<a href="#" class="filter-link" :class="{ activated: isSortActive('department_abbr') }" @click.prevent="toggleSort('department_abbr'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('department_abbr')"></i></a></th>
              <th>Lab / Section<a href="#" class="filter-link" :class="{ activated: isSortActive('lab') }" @click.prevent="toggleSort('lab'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('lab')"></i></a></th>
              <th>Location<a href="#" class="filter-link" :class="{ activated: isSortActive('building_abbr') }" @click.prevent="toggleSort('building_abbr'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('building_abbr')"></i></a></th>
              <th>Condition<a href="#" class="filter-link" :class="{ activated: isSortActive('condition_code') }" @click.prevent="toggleSort('condition_code'); applySort('listData')"><i class="fa-solid" :class="getSortIcon('condition_code')"></i></a></th>
              <th v-if="accessLevels.level1 || accessLevels.level1r"></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div class="search-input-wrapper">
                  <input type="text" id="equipment_search" class="fs-6" placeholder="UCOP Tag, PI, manufacturer, model, serial, description" v-model="searchTextEq">
                  <button v-if="searchTextEq" type="button" class="search-clear-btn" @click="clearEqSearch()" aria-label="Clear Equipment search">×</button>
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
                  <select id="lab_search" class="fs-6" v-model="searchLab">
                    <option value=""></option>
                    <option v-for="lab in labs" :key="lab.id" :value="lab.id">{{ lab.lab }}</option>
                  </select>
                  <button v-if="searchLab" type="button" class="search-clear-btn search-clear-btn-select" @click="searchLab = ''" aria-label="Clear lab filter">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <select id="building_search" class="fs-6" v-model="searchBuilding">
                    <option value=""></option>
                    <option v-for="building in buildings" :key="building.id" :value="building.id">{{ building.building }}</option>
                  </select>
                  <button v-if="searchBuilding" type="button" class="search-clear-btn search-clear-btn-select" @click="searchBuilding = ''" aria-label="Clear building filter">×</button>
                </div>
              </td>
              <td>
                <div class="search-input-wrapper">
                  <select id="condition_search" class="fs-6" v-model="searchCondition">
                    <option value=""></option>
                    <option v-for="condition in assetConditions" :key="condition.code" :value="condition.code">{{ condition.code }}</option>
                  </select>
                  <button v-if="searchCondition" type="button" class="search-clear-btn search-clear-btn-select" @click="searchCondition = ''" aria-label="Clear building filter">×</button>
                </div>
              </td>
              <td v-if="accessLevels.level1 || accessLevels.level1r">&nbsp;</td>
            </tr>
            <tr v-if="filteredListData.length === 0">
              <td colspan="4" class="text-center text-muted">
                No matching records found.
              </td>
            </tr>
            <tr v-for="equipment in paginatedListData" :key="equipment.id">
              <td>
                <a href="#" class="text-muted fs-6" @click.prevent="openHistory(equipment, 'equipment')" data-bs-toggle="modal" data-bs-target="#modal-history" title="View logs"><i class="fa-regular fa-rectangle-list"></i></a>
                {{ equipment.ucop_tag }} - <small class="text-muted">{{ [equipment.pi_first_name, equipment.pi_last_name].filter(Boolean).join(' ') || 'Unassigned' }}</small><br/><small class="text-muted">({{ equipment.asset_description }})</small>
              </td>
              <td>{{ equipment.department_abbr }}<br/><small class="text-muted">({{ equipment.department }})</small></td>
              <td>{{ equipment.lab || 'Unassigned' }}</td>
              <td>{{ equipment.building_abbr || equipment.building }}<br/><small class="text-muted">{{ equipment.room_description }}</small></td>
              <td>{{ equipment.condition_code }}<br/><small class="text-muted text-capitalize">{{ equipment.asset_status }}</small></td>
              <td v-if="accessLevels.level3 || accessLevels.level3r" class="text-nowrap">
                <a href="#" @click.prevent="selectEq(equipment)" data-bs-toggle="modal" data-bs-target="#modal-update-eq" title="View/Edit Equipment"><i class="fa-solid fa-pen-to-square"></i></a><a v-if="accessLevels.level2" href="#" @click.prevent="selectEq(equipment)" data-bs-toggle="modal" data-bs-target="#modal-del-eq" title="Delete equipment" class="ms-1"><i class="fa-solid fa-circle-xmark ms-1"></i></a>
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
  <div v-if="accessLevels.level2" class="modal fade" id="modal-add-eq" tabindex="-1" aria-labelledby="modal-add-eq-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-eq-label">Add a New Equipment</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addEq" id="form-modal-add-eq">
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
            <div class="row">
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Equipment Details</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="ucop" class="input-label required">UCOP Tag#</label>
                      <input type="text" id="ucop" name="ucop" required>
                    </div>
                    <div class="col-md-6">
                      <label for="oracle" class="input-label required">Oracle Asset#</label>
                      <input type="text" id="oracle" name="oracle" required>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="manufacturer" class="input-label required">Manufacturer</label>
                      <input type="text" id="manufacturer" name="manufacturer" required>
                    </div>
                    <div class="col-md-6">
                      <label for="model" class="input-label">Model</label>
                      <input type="text" id="model" name="model" >
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="serialnum" class="input-label">Serial Number</label>
                      <input type="text" id="serialnum" name="serialnum">
                    </div>
                    <div class="col-md-6">
                      <label for="description" class="input-label required">Asset Description</label>
                      <input type="text" id="description" name="description" required>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="condition" class="input-label required">Condition Code</label>
                      <select id="condition" required>
                        <option value="">-- Condition Code --</option>
                        <option v-for="condition in assetConditions" :key="condition.code" :value="condition.code">{{ condition.code }} - {{ condition.name }}</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="status" class="input-label required">Asset Status</label>
                      <select id="status">
                        <option value="">-- Status --</option>
                        <option value="active">Active</option>
                        <option value="retired">Retired</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="cost" class="input-label required">Asset Cost</label>
                      <input type="number" id="cost" name="cost" min="0" step="0.01" placeholder="0.00" required>
                    </div>
                    <div class="col-md-6">
                      <label for="serviceDate" class="input-label required">Date Placed in Service</label>
                      <input type="date" id="serviceDate" name="serviceDate" required>
                    </div>
                  </div>
                </fieldset>
              </div>
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Assignment and Location</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="department" class="input-label required">Department</label>
                      <select id="department" v-model="selectedDepartment" @change="selectedCustodialCode = ''; selectedBuilding = ''; selectedRoom = ''" required>
                        <option value="">-- Departments --</option>
                        <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="custodialCode" class="input-label required">Custodial Code</label>
                      <select id="custodialCode" v-model="selectedCustodialCode" :disabled="!selectedDepartment" required>
                        <option value="">-- Custodial Code --</option>
                        <option v-for="cc in filteredCustodialCodes" :key="cc.id" :value="cc.id">{{ cc.code }}</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="building" class="input-label required">Building</label>
                      <select id="building" v-model="selectedBuilding" @change="selectedRoom = ''" :disabled="!selectedDepartment" required>
                        <option value="">-- Building --</option>
                        <option v-for="building in filteredBuildings" :key="building.id" :value="building.id">{{ building.code }} - {{ building.building }}</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="room" class="input-label required">Room</label>
                      <select id="room" v-model="selectedRoom" :disabled="!selectedBuilding" required>
                        <option value="">-- Room --</option>
                        <option v-for="room in filteredRooms" :key="room.id" :value="room.id">{{ room.code }} - {{ room.description }}</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="pi" class="input-label">PI</label>
                      <select id="pi" v-model="selectedPI" @change="selectedLab = ''">
                        <option value="">-- PI --</option>
                        <option v-for="user in users" :key="user.id" :value="user.id">{{ user.first_name }} {{ user.last_name }} ({{ user.emp_id }})</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="lab" class="input-label">Lab / Office / Section</label>
                      <select id="lab" v-model="selectedLab" :disabled="!selectedPI">
                        <option value="">-- Lab --</option>
                        <option v-for="lab in filteredLabs" :key="lab.id" :value="lab.id">{{ lab.lab }}</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-12">
                      <label for="altadd" class="input-label required">Alt Address</label>
                      <input type="text" id="altadd" name="altadd" value="DEFAULT" required>
                    </div>
                  </div>
                </fieldset>
              </div>
            </div>
            <div class="row mt-3">
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Asset Information</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="campuscode" class="input-label required">Campus Code</label>
                      <select id="campuscode" required>
                        <option value="0301">0301 - UC Davis Campus</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="type" class="input-label required">Asset Type</label>
                      <select id="type" required>
                        <option value="">-- Asset Type --</option>
                        <option value="capitalized">Capitalized</option>
                        <option value="expensed">Expensed</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="majorCategory" class="input-label required">Asset Major Category</label>
                      <select id="majorCategory" required>
                        <option value="">-- Asset Major Category --</option>
                        <option value="equipment">Equipment</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="minorCategory" class="input-label required">Asset Minor Category</label>
                      <input type="text" id="minorCategory" name="minorCategory" required />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="usefulLife" class="input-label">Useful Life</label>
                      <input type="number" id="usefulLife" name="usefulLife" />
                    </div>
                    <div class="col-md-6">
                      <label for="disposalCode" class="input-label">Disposal Code</label>
                      <input type="text" id="disposalCode" name="disposalCode" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="lastInventory" class="input-label">Last Inventory Cert Date</label>
                      <input type="date" id="lastInventory" name="lastInventory" />
                    </div>
                    <div class="col-md-6">
                      <label for="retirementDate" class="input-label">Retirement Date</label>
                      <input type="date" id="retirementDate" name="retirementDate" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="titleFlag" class="input-label required">Title Flag</label>
                      <select id="titleFlag" required>
                        <option value="">-- Title Flag --</option>
                        <option value="Y">Yes</option>
                        <option value="N">No</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="custodialDivision" class="input-label">Custodial Division</label>
                      <input type="text" id="custodialDivision" name="custodialDivision" />
                    </div>
                  </div>
                </fieldset>
              </div>
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Funding Info</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="primaryFund" class="input-label required">Primary Fund Number</label>
                      <input type="text" id="primaryFund" name="primaryFund" required />
                    </div>
                    <div class="col-md-6">
                      <label for="eqFundSource" class="input-label required">EQ Fund Source Code</label>
                      <input type="text" id="eqFundSource" name="eqFundSource" required />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="loanCode" class="input-label">Loan Code</label>
                      <input type="text" id="loanCode" name="loanCode" />
                    </div>
                    <div class="col-md-6">
                      <label for="loanDetail" class="input-label">Loan Detail</label>
                      <input type="text" id="loanDetail" name="loanDetail" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-12">
                      <label for="sponsorInfo" class="input-label">Sponsor Info</label>
                      <input type="text" id="sponsorInfo" name="sponsorInfo" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="acqCode" class="input-label required">ACQ Code</label>
                      <input type="text" id="acqCode" name="acqCode" required />
                    </div>
                    <div class="col-md-6">
                      <label for="lawsonNo" class="input-label">Lawson Asset No</label>
                      <input type="text" id="lawsonNo" name="lawsonNo" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="currentDepreciation" class="input-label required">Current Period Depreciation</label>
                      <input type="text" id="currentDepreciation" name="currentDepreciation" min="0" step="0.01" placeholder="0.00" required />
                    </div>
                    <div class="col-md-6">
                      <label for="accumulatedDepreciation" class="input-label required">Accumulated Depreciation</label>
                      <input type="text" id="accumulatedDepreciation" name="accumulatedDepreciation" min="0" step="0.01" placeholder="0.00" required />
                    </div>
                  </div>
                </fieldset>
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
  <div  v-if="accessLevels.level2" class="modal fade" id="modal-del-eq" tabindex="-1" aria-labelledby="modal-del-eq-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-eq-label">Delete Equipment</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delEq">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.asset_description }} ({{ selectedRecord.ucop_tag }})</strong> from the system?</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_eqid" id="del_eqid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit -->
  <div v-if="accessLevels.level2" class="modal fade" id="modal-update-eq" tabindex="-1" aria-labelledby="modal-update-eq-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-update-eq-label">Update Equipment</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="updateEq" id="form-modal-update-eq">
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
            <div class="row">
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Equipment Details</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="upd_ucop" class="input-label required">UCOP Tag#</label>
                      <input type="text" id="upd_ucop" name="upd_ucop" :value="selectedRecord.ucop_tag" @input="updateField('ucop_tag', $event)" required>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_oracle" class="input-label required">Oracle Asset#</label>
                      <input type="text" id="upd_oracle" name="upd_oracle" :value="selectedRecord.oracle_asset_number" @input="updateField('oracle_asset_number', $event)" required>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_manufacturer" class="input-label required">Manufacturer</label>
                      <input type="text" id="upd_manufacturer" name="upd_manufacturer" :value="selectedRecord.manufacturer" @input="updateField('manufacturer', $event)" required>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_model" class="input-label">Model</label>
                      <input type="text" id="upd_model" name="upd_model" :value="selectedRecord.model" @input="updateField('model', $event)">
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_serialnum" class="input-label">Serial Number</label>
                      <input type="text" id="upd_serialnum" name="upd_serialnum" :value="selectedRecord.serial_number" @input="updateField('serial_number', $event)">
                    </div>
                    <div class="col-md-6">
                      <label for="upd_description" class="input-label required">Asset Description</label>
                      <input type="text" id="upd_description" name="upd_description" :value="selectedRecord.asset_description" @input="updateField('asset_description', $event)" required>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_condition" class="input-label required">Condition Code</label>
                      <select id="upd_condition" :value="selectedRecord.condition_code" @input="updateField('condition_code', $event)" required>
                        <option value="">-- Condition Code --</option>
                        <option v-for="condition in assetConditions" :key="condition.code" :value="condition.code">{{ condition.code }} - {{ condition.name }}</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_status" class="input-label required">Asset Status</label>
                      <select id="upd_status" :value="selectedRecord.asset_status" @input="updateField('asset_status', $event)">
                        <option value="">-- Status --</option>
                        <option value="active">Active</option>
                        <option value="retired">Retired</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_cost" class="input-label required">Asset Cost</label>
                      <input type="number" id="upd_cost" name="upd_cost" min="0" step="0.01" placeholder="0.00" :value="selectedRecord.asset_cost" @input="updateField('asset_cost', $event)" required>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_serviceDate" class="input-label required">Date Placed in Service</label>
                      <input type="date" id="upd_serviceDate" name="upd_serviceDate" :value="selectedRecord.date_in_service" @input="updateField('date_in_service', $event)" required>
                    </div>
                  </div>
                </fieldset>
              </div>
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Assignment and Location</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="upd_department" class="input-label required">Department</label>
                      <select id="upd_department" v-model="selectedRecord.depid"  @change="selectedRecord.custodial_codeid = ''; selectedRecord.buildingid = ''; selectedRecord.roomid = ''" required>
                        <option value="">-- Departments --</option>
                        <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_custodialCode" class="input-label required">Custodial Code</label>
                      <select id="upd_custodialCode" v-model="selectedRecord.custodial_codeid" :disabled="!selectedRecord.depid" required>
                        <option value="">-- Custodial Code --</option>
                        <option v-for="cc in filteredUpdateCustodialCodes" :key="cc.id" :value="cc.id">{{ cc.code }}</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_building" class="input-label required">Building</label>
                      <select id="upd_building" v-model="selectedRecord.buildingid" @change="selectedRecord.roomid = ''" :disabled="!selectedRecord.depid" required>
                        <option value="">-- Building --</option>
                        <option v-for="building in filteredUpdateBuildings" :key="building.id" :value="building.id">{{ building.code }} - {{ building.building }}</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_room" class="input-label required">Room</label>
                      <select id="upd_room" v-model="selectedRecord.roomid" :disabled="!selectedRecord.buildingid" required>
                        <option value="">-- Room --</option>
                        <option v-for="room in filteredUpdateRooms" :key="room.id" :value="room.id">{{ room.code }} - {{ room.description }}</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_pi" class="input-label">PI</label>
                      <select id="upd_pi" v-model="selectedRecord.pi_userid" @change="selectedRecord.labid = ''">
                        <option value="">-- PI --</option>
                        <option v-for="user in users" :key="user.id" :value="user.id">{{ user.first_name }} {{ user.last_name }} ({{ user.emp_id }})</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_lab" class="input-label">Lab / Office / Section</label>
                      <select id="upd_lab" v-model="selectedRecord.labid" :disabled="!selectedRecord.pi_userid">
                        <option value="">-- Lab --</option>
                        <option v-for="lab in filteredUpdateLabs" :key="lab.id" :value="lab.id">{{ lab.lab }}</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-12">
                      <label for="upd_altadd" class="input-label required">Alt Address</label>
                      <input type="text" id="upd_altadd" name="upd_altadd" :value="selectedRecord.alt_address" @input="updateField('alt_address', $event)" required>
                    </div>
                  </div>
                </fieldset>
              </div>
            </div>
            <div class="row mt-3">
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Asset Information</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="upd_campuscode" class="input-label required">Campus Code</label>
                      <select id="upd_campuscode" v-model="selectedRecord.campus_code" required>
                        <option value="0301">0301 - UC Davis Campus</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_type" class="input-label required">Asset Type</label>
                      <select id="upd_type" v-model="selectedRecord.asset_type" required>
                        <option value="">-- Asset Type --</option>
                        <option value="capitalized">Capitalized</option>
                        <option value="expensed">Expensed</option>
                      </select>
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_majorCategory" class="input-label required">Asset Major Category</label>
                      <select id="upd_majorCategory" v-model="selectedRecord.major_category" required>
                        <option value="">-- Asset Major Category --</option>
                        <option value="equipment">Equipment</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_minorCategory" class="input-label required">Asset Minor Category</label>
                      <input type="text" id="upd_minorCategory" name="upd_minorCategory" :value="selectedRecord.minor_category" @input="updateField('minor_category', $event)" required />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_usefulLife" class="input-label">Useful Life</label>
                      <input type="number" id="upd_usefulLife" name="upd_usefulLife" :value="selectedRecord.useful_life_years" @input="updateField('useful_life_years', $event)" />
                    </div>
                    <div class="col-md-6">
                      <label for="upd_disposalCode" class="input-label">Disposal Code</label>
                      <input type="text" id="upd_disposalCode" name="upd_disposalCode" :value="selectedRecord.disposal_code" @input="updateField('disposal_code', $event)" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_lastInventory" class="input-label">Last Inventory Cert Date</label>
                      <input type="date" id="upd_lastInventory" name="upd_lastInventory" :value="selectedRecord.last_inventory_cert_date" @input="updateField('last_inventory_cert_date', $event)" />
                    </div>
                    <div class="col-md-6">
                      <label for="upd_retirementDate" class="input-label">Retirement Date</label>
                      <input type="date" id="upd_retirementDate" name="upd_retirementDate" :value="selectedRecord.retirement_date" @input="updateField('retirement_date', $event)" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_titleFlag" class="input-label required">Title Flag</label>
                      <select id="upd_titleFlag" v-model="selectedRecord.title_flag" required>
                        <option value="">-- Title Flag --</option>
                        <option value="Y">Yes</option>
                        <option value="N">No</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="upd_custodialDivision" class="input-label">Custodial Division</label>
                      <input type="text" id="upd_custodialDivision" name="upd_custodialDivision" :value="selectedRecord.custodial_division" @input="updateField('custodial_division', $event)" />
                    </div>
                  </div>
                </fieldset>
              </div>
              <div class="col-md-6">
                <fieldset class="form-group">
                  <legend>Funding Info</legend>
                  <div class="row">
                    <div class="col-md-6">
                      <label for="upd_primaryFund" class="input-label required">Primary Fund Number</label>
                      <input type="text" id="upd_primaryFund" name="upd_primaryFund" :value="selectedRecord.primary_fund_number" @input="updateField('primary_fund_number', $event)" required />
                    </div>
                    <div class="col-md-6">
                      <label for="upd_eqFundSource" class="input-label required">EQ Fund Source Code</label>
                      <input type="text" id="upd_eqFundSource" name="upd_eqFundSource" :value="selectedRecord.eqfund_source" @input="updateField('eqfund_source', $event)" required />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_loanCode" class="input-label">Loan Code</label>
                      <input type="text" id="upd_loanCode" name="upd_loanCode" :value="selectedRecord.loan_code" @input="updateField('loan_code', $event)" />
                    </div>
                    <div class="col-md-6">
                      <label for="upd_loanDetail" class="input-label">Loan Detail</label>
                      <input type="text" id="upd_loanDetail" name="upd_loanDetail" :value="selectedRecord.loan_detail" @input="updateField('loan_detail', $event)" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-12">
                      <label for="upd_sponsorInfo" class="input-label">Sponsor Info</label>
                      <input type="text" id="upd_sponsorInfo" name="upd_sponsorInfo" :value="selectedRecord.sponsor_info" @input="updateField('sponsor_info', $event)" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_acqCode" class="input-label required">ACQ Code</label>
                      <input type="text" id="upd_acqCode" name="upd_acqCode" :value="selectedRecord.acq_code" @input="updateField('acq_code', $event)" required />
                    </div>
                    <div class="col-md-6">
                      <label for="upd_lawsonNo" class="input-label">Lawson Asset No</label>
                      <input type="text" id="upd_lawsonNo" name="upd_lawsonNo" :value="selectedRecord.lawson_no" @input="updateField('lawson_no', $event)" />
                    </div>
                  </div>
                  <div class="row mt-3">
                    <div class="col-md-6">
                      <label for="upd_currentDepreciation" class="input-label required">Current Period Depreciation</label>
                      <input type="text" id="upd_currentDepreciation" name="upd_currentDepreciation" min="0" step="0.01" placeholder="0.00" :value="selectedRecord.current_depreciation" @input="updateField('current_depreciation', $event)" required />
                    </div>
                    <div class="col-md-6">
                      <label for="upd_accumulatedDepreciation" class="input-label required">Accumulated Depreciation</label>
                      <input type="text" id="upd_accumulatedDepreciation" name="upd_accumulatedDepreciation" min="0" step="0.01" placeholder="0.00" :value="selectedRecord.accumulated_depreciation" @input="updateField('accumulated_depreciation', $event)" required />
                    </div>
                  </div>
                </fieldset>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_eqid" id="upd_eqid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Close</button>
            <button type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Import -->
  <div  v-if="accessLevels.level2" class="modal fade" id="modal-import-eq" tabindex="-1" aria-labelledby="modal-import-eq-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-import-eq-label">Import Equipment</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="importEq">
          <div class="modal-body">
            <div class="row">
              <div class="col-md-12">
                <label for="importEq" class="input-label required">Choose a file:</label>
                <input type="file" id="importEq" name="importEq" accept=".csv,text/csv" :disabled="importingEq" required>
              </div>
              <div v-if="importingEq" class="mt-3" role="status">
                <div class="d-flex justify-content-between"><span>{{ importStage }}</span><span>{{ importProgress }}%</span></div>
                <div class="progress" role="progressbar" :aria-valuenow="importProgress" aria-valuemin="0" aria-valuemax="100">
                  <div class="progress-bar progress-bar-striped progress-bar-animated" :style="{ width: importProgress + '%' }"></div>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" :disabled="importingEq">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm" :disabled="importingEq">{{ importingEq ? 'Importing...' : 'Import' }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal History -->
  <history-modal
    :record-name="selectedRecord?.asset_description || ''"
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
  name: 'EquipmentManagement',
  watch: {
    searchTextEq(){
      this.resetClientPagination();
    },
    searchDep(){
      this.resetClientPagination();
    },
    searchLab(){
      this.resetClientPagination();
    },
    searchBuilding(){
      this.resetClientPagination();
    },
    searchCondition(){
      this.resetClientPagination();
    }
  },

  data: function() {
    return {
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
      selectedDepartment: '',
      selectedCustodialCode: '',
      selectedBuilding: '',
      selectedRoom: '',
      selectedPI: '',
      selectedLab: '',
      serverSidePagination: false,
      searchTextEq: '',
      searchDep: '',
      searchLab: '',
      searchBuilding: '',
      searchCondition: '',
      importProgress: 0,
      importStage: '',
      importReport: null,
      importingEq: false,
    }
  },

  mounted: function(){
    const url = this.baseurl+'/equipment-get.php'
    this.getDataList(url, 'equipment');
  },
  methods: {
    clearEqSearch(){
      this.searchTextEq = '';
    },
    selectEq(row) {
      this.selectRecord(row);
      [
        'depid',
        'custodial_codeid',
        'buildingid',
        'roomid',
        'pi_userid',
        'labid'
      ].forEach(field => {
        this.selectedRecord[field] = row[field] != null ? Number(row[field]) : '';
      });
    },
    addEq(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-eq'));
      const data = {
        ucop: document.getElementById('ucop').value,
        oracle: document.getElementById('oracle').value,
        manufacturer: document.getElementById('manufacturer').value || null,
        model: document.getElementById('model').value || null,
        serialnum: document.getElementById('serialnum').value || null,
        description: document.getElementById('description').value || null,
        condition: document.getElementById('condition').value,
        status: document.getElementById('status').value,
        cost: document.getElementById('cost').value || null,
        serviceDate: document.getElementById('serviceDate').value || null,
        depid: this.selectedDepartment,
        custodialCode: this.selectedCustodialCode,
        buildingid: this.selectedBuilding,
        roomid: this.selectedRoom,
        pi: this.selectedPI,
        labid: this.selectedLab || null,
        altadd: document.getElementById('altadd').value || null,
        campuscode: document.getElementById('campuscode').value,
        type: document.getElementById('type').value,
        majorCategory: document.getElementById('majorCategory').value || null,
        minorCategory: document.getElementById('minorCategory').value || null,
        usefulLife: document.getElementById('usefulLife').value || null,
        disposalCode: document.getElementById('disposalCode').value || null,
        lastInventory: document.getElementById('lastInventory').value || null,
        retirementDate: document.getElementById('retirementDate').value || null,
        titleFlag: document.getElementById('titleFlag').value || null,
        custodialDivision: document.getElementById('custodialDivision').value || null,
        primaryFund: document.getElementById('primaryFund').value || null,
        eqFundSource: document.getElementById('eqFundSource').value || null,
        loanCode: document.getElementById('loanCode').value || null,
        loanDetail: document.getElementById('loanDetail').value || null,
        sponsorInfo: document.getElementById('sponsorInfo').value || null,
        acqCode: document.getElementById('acqCode').value || null,
        lawsonNo: document.getElementById('lawsonNo').value || null,
        currentDepreciation: document.getElementById('currentDepreciation').value || null,
        accumulatedDepreciation: document.getElementById('accumulatedDepreciation').value || null
      }
      axios.post(this.baseurl+'/equipment-add.php', {
        data: data
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => { console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList;
        this.sortKey = 'ucop_tag';
        this.sortDirection = 'asc';
        this.applySort('listData');
        document.getElementById('form-modal-add-eq').reset();
        this.selectedDepartment = '';
        this.selectedCustodialCode = '';
        this.selectedBuilding = '';
        this.selectedRoom = '';
        this.selectedPI = '';
        this.selectedLab = '';
        // Scroll the main page after the modal closes
        document.getElementById('modal-add-eq').addEventListener('hidden.bs.modal', () => {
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
          document.getElementById('modal-add-eq-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    updateEq(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-update-eq'));
      const data = {
        id: document.getElementById('upd_eqid').value,
        ucop: document.getElementById('upd_ucop').value,
        oracle: document.getElementById('upd_oracle').value,
        manufacturer: document.getElementById('upd_manufacturer').value || null,
        model: document.getElementById('upd_model').value || null,
        serialnum: document.getElementById('upd_serialnum').value || null,
        description: document.getElementById('upd_description').value || null,
        condition: document.getElementById('upd_condition').value,
        status: document.getElementById('upd_status').value,
        cost: document.getElementById('upd_cost').value || null,
        serviceDate: document.getElementById('upd_serviceDate').value || null,
        depid: this.selectedRecord.depid,
        custodialCode: this.selectedRecord.custodial_codeid,
        buildingid: this.selectedRecord.buildingid,
        roomid: this.selectedRecord.roomid,
        pi: this.selectedRecord.pi_userid,
        labid: this.selectedRecord.labid || null,
        altadd: document.getElementById('upd_altadd').value || null,
        campuscode: document.getElementById('upd_campuscode').value,
        type: document.getElementById('upd_type').value,
        majorCategory: document.getElementById('upd_majorCategory').value || null,
        minorCategory: document.getElementById('upd_minorCategory').value || null,
        usefulLife: document.getElementById('upd_usefulLife').value || null,
        disposalCode: document.getElementById('upd_disposalCode').value || null,
        lastInventory: document.getElementById('upd_lastInventory').value || null,
        retirementDate: document.getElementById('upd_retirementDate').value || null,
        titleFlag: document.getElementById('upd_titleFlag').value || null,
        custodialDivision: document.getElementById('upd_custodialDivision').value || null,
        primaryFund: document.getElementById('upd_primaryFund').value || null,
        eqFundSource: document.getElementById('upd_eqFundSource').value || null,
        loanCode: document.getElementById('upd_loanCode').value || null,
        loanDetail: document.getElementById('upd_loanDetail').value || null,
        sponsorInfo: document.getElementById('upd_sponsorInfo').value || null,
        acqCode: document.getElementById('upd_acqCode').value || null,
        lawsonNo: document.getElementById('upd_lawsonNo').value || null,
        currentDepreciation: document.getElementById('upd_currentDepreciation').value || null,
        accumulatedDepreciation: document.getElementById('upd_accumulatedDepreciation').value || null
      }
      axios.post(this.baseurl+'/equipment-update.php', {
        data: data
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'ucop_tag';
        this.sortDirection = 'asc';
        this.applySort('listData');
        document.getElementById('form-modal-update-eq').reset();
        // Scroll the main page after the modal closes
        document.getElementById('modal-update-eq').addEventListener('hidden.bs.modal', () => {
            window.scrollTo({top: 400, behavior: 'smooth'});
          }, { once: true }
        );
        modal.hide();
        this.unsetSelectedRecord();
      }).catch(error => {console.log(error);
        this.showAdminContact = error.response?.status !== 409;
        if(error.response?.data?.message){
          this.screenmsg = error.response.data.message
        } else {
          this.screenmsg = error.message
        }
        this.screenmsgtype = "error",
        this.screenmsgicon = this.erroricon,
        this.code = error.response?.status,

        this.$nextTick(() => {//scroll to top of modal
          document.getElementById('modal-update-eq-label')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        });
      }).finally(() => {
        this.loading = false;
      });
    },
    delEq(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-eq'));
      var eqid = document.getElementById('del_eqid').value;
      axios.post(this.baseurl+'/equipment-delete.php', {
        id: eqid
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.sortKey = 'ucop_tag';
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
    async importEq(e) {
      e.preventDefault();
      const fileInput = document.getElementById('importEq');
      const file = fileInput.files[0];
      if (!file) return;
      this.loading = true;
      this.importingEq = true;
      this.importProgress = 0;
      this.importStage = 'Uploading CSV';
      this.importReport = null;
      const job = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      const form = new FormData();
      form.append('file', file);
      form.append('job', job);
      const poll = setInterval(async () => {
        try {
          const result = await axios.get(this.baseurl + '/equipment-import-progress.php', {
            params: { job },
            headers: { 'Cache-Control': 'no-cache' }
          });
          this.importProgress = result.data.percent || 0;
          this.importStage = result.data.stage || 'Importing';
        } catch (err) { console.warn('Progress poll failed', err); }
      }, 700);
      try {
        const response = await axios.post(this.baseurl + '/equipment-import.php', form);
        this.importProgress = 100;
        this.importStage = 'Completed';
        this.importReport = response.data.report;
        this.screenmsg = response.data.message;
        this.screenmsgtype = 'success';
        this.screenmsgicon = this.successicon;
        this.listData = response.data.dataList;
        this.sortKey = 'ucop_tag';
        this.sortDirection = 'asc';
        this.applySort('listData');
      } catch (error) {
        this.showAdminContact = error.response?.status !== 409;
        this.screenmsg = error.response?.data?.message || error.message;
        this.screenmsgtype = 'error';
        this.screenmsgicon = this.erroricon;
        this.code = error.response?.status;
        this.importStage = 'Failed';
      } finally {
        clearInterval(poll);
        this.importingEq = false;
        this.loading = false;
        bootstrap.Modal.getInstance(document.getElementById('modal-import-eq'))?.hide();
      }
    },
  },
  computed: {
    filteredListData() {
      const searchText = this.searchTextEq.trim();
      return this.listData.filter(eq => {
        const matchesEqSearch = searchText.length < 3 || this.matchesSearch(eq.ucop_tag || '', searchText) || this.matchesSearch(eq.manufacturer || '', searchText) || this.matchesSearch(eq.model || '', searchText) || this.matchesSearch(eq.serial_number || '', searchText) || this.matchesSearch(eq.asset_description || '', searchText) || this.matchesSearch(eq.pi_first_name || '', searchText) || this.matchesSearch(eq.pi_last_name || '', searchText);
        const matchesDep = this.searchDep === '' || String(eq.depid) === String(this.searchDep);
        const matchesLab = this.searchLab === '' || String(eq.labid) === String(this.searchLab);
        const matchesBuilding = this.searchBuilding === '' || String(eq.buildingid) === String(this.searchBuilding);
        const matchesCondition = this.searchCondition === '' || String(eq.condition_code) === String(this.searchCondition);
        return matchesEqSearch && matchesDep && matchesLab && matchesBuilding && matchesCondition;
      });
    },
    filteredCustodialCodes(){
      const department = this.departments.find(dep => dep.id == this.selectedDepartment);
      return department?.custodial_codes || [];
    },
    filteredBuildings(){
      const department = this.departments.find(dep => dep.id == this.selectedDepartment);
      return department?.buildings || [];
    },
    filteredRooms(){
      const building = this.buildings.find(b => b.id == this.selectedBuilding);
      return building?.rooms || [];
    },
    filteredLabs(){
      const pi = this.selectedPI;
      if(!pi) return [];
      return this.labs.filter(lab =>
        lab.owner_userid == pi ||
        (lab.lab_users || []).some(user =>
          user.userid == pi &&
          user.role === 'LabAdmin'
        )
      );
    },
    filteredUpdateCustodialCodes(){
      const department = this.departments.find(
        dep => dep.id == this.selectedRecord.depid
      );
      return department?.custodial_codes || [];
    },

    filteredUpdateBuildings(){
      const department = this.departments.find(
        dep => dep.id == this.selectedRecord.depid
      );
      return department?.buildings || [];
    },

    filteredUpdateRooms(){
      const building = this.buildings.find(
        b => b.id == this.selectedRecord.buildingid
      );
      return building?.rooms || [];
    },

    filteredUpdateLabs(){
      const pi = this.selectedRecord.pi_userid;
      if(!pi) return [];
      return this.labs.filter(lab =>
        lab.owner_userid == pi ||
        (lab.lab_users || []).some(user =>
          user.userid == pi &&
          user.role === 'LabAdmin'
        )
      );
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
