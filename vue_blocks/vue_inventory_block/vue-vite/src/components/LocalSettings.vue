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
    <div v-if="accessLevels.level2">
      <div v-if="accessLevels.level3" class="row">
        <div class="col-md-12">
          <fieldset  class="form-group">
            <legend>Sync AD Groups</legend>
            <form method="post" @submit.prevent="syncAD">
              <div class="row">
                <div class="col-md-8">
                  <label for="adgrp" class="input-label required">AD Groups</label>
                  <v-select
                    id="adgrp"
                    v-model="selectedADGroup"
                    :options="adgroupOptions"
                    label="displayName"
                    :taggable="false"
                    :clearable="true"
                    placeholder="-- select an AD Group --"
                  >
                    <template #option="{ displayName, group }">
                      <div>
                        <small class="text-muted">{{ group }}</small>
                        <div>{{ displayName }}</div>
                      </div>
                    </template>
                  </v-select>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <button type="submit" name="sync" class="btn btn-primary btn-sm">Sync</button>
                  <button type="submit" name="syncAll" class="btn btn-primary btn-sm ms-1">Sync All</button>
                </div>
              </div>
            </form>
          </fieldset>
        </div>
      </div>
      <div v-if="importLogs.length" class="row mt-3">
        <div class="col-md-12">
          <fieldset class="form-group">
            <legend>Equipment Import History</legend>
            <div class="table-responsive">
              <table class="table table-striped table-hover table-bordered table-sm align-middle">
                <thead class="table-header">
                  <tr>
                    <th>Import Date</th>
                    <th>Status</th>
                    <th>Added</th>
                    <th>Updated</th>
                    <th>Unchanged</th>
                    <th>Report</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="log in importLogs" :key="log.filename">
                    <td>{{ formatImportDate(log) }}</td>
                    <td>
                      <span class="badge" :class="log.status === 'Completed' ? 'bg-success' : 'bg-danger'">
                        {{ log.status }}
                      </span>
                    </td>
                    <td>{{ log.added }}</td>
                    <td>{{ log.updated }}</td>
                    <td>{{ log.unchanged }}</td>
                    <td>
                      <a href="#" @click.prevent="openImportLog(log)"><i class="far fa-file-alt me-1"></i>View Report
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </fieldset>
        </div>
      </div>
    </div>
    <div v-else>
      <div class="alert alert--error">
        <i class="far fa-times-circle fa-2x alert--error-icon"></i> You are not authorized to view this page.
      </div>
    </div>
  </div>
  <!-- Modal Log-->
  <div class="modal fade" id="modal-import-log" tabindex="-1" aria-labelledby="modal-import-log-label" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title" id="modal-import-log-label">Equipment Import Report</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div v-if="importLogLoading" class="text-center py-5">
            <div class="spinner-border text-primary"></div>
            <p class="mt-2">Loading import report...</p>
          </div>
          <div v-else-if="importLogError" class="alert alert-danger">
            {{ importLogError }}
          </div>
          <template v-else-if="selectedImportReport">
            <div class="mb-3">
              <strong>Imported By:</strong>
              {{ selectedImportReport.created_by }}
              <span class="ms-3">
                <strong>Date:</strong>
                {{ convertDateFormat(selectedImportReport.created_at, 'datetime', true) }}
              </span>
            </div>
            <div v-if="selectedImportReport.error" class="alert alert-danger">
              <strong>Import Failed:</strong>
              {{ selectedImportReport.error }}
            </div>
            <div class="row g-3 mb-4">
              <div v-for="item in importSummary" :key="item.label" class="col-6 col-md-3">
                <div class="border rounded p-3 text-center h-100">
                  <div class="fs-4 fw-bold">{{ item.value }}</div>
                  <small class="text-muted">{{ item.label }}</small>
                </div>
              </div>
            </div>
            <h6>Equipment Changes</h6>
            <div v-if="importChanges.length" class="table-responsive mb-4">
              <table class="table table-bordered table-striped table-sm">
                <thead class='thead-light'>
                  <tr>
                    <th>UCOP Tag</th>
                    <th>Equipment ID</th>
                    <th>Field</th>
                    <th>Previous Value</th>
                    <th>New Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(change, index) in importChanges" :key="index">
                    <td>{{ change.ucop_tag }}</td>
                    <td>{{ change.equipment_id }}</td>
                    <td>{{ formatImportField(change.field) }}</td>
                    <td class="text-capitalize">{{ displayImportValue(change.old) }}</td>
                    <td class="text-capitalize">{{ displayImportValue(change.new) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="text-muted">No existing equipment fields were changed.</p>
            <template v-for="section in importDetailSections" :key="section.key">
              <div v-if="section.rows.length" class="mb-4">
                <h6>{{ section.title }} ({{ section.rows.length }})</h6>
                <div class="table-responsive">
                  <table class="table table-bordered table-sm">
                    <thead>
                      <tr>
                        <th v-for="column in section.columns" :key="column">
                          {{ formatImportField(column) }}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(record, index) in section.rows" :key="index">
                        <td v-for="column in section.columns" :key="column">
                          {{ displayImportValue(record[column]) }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </template>
            <div v-if="selectedImportReport.warning" class="alert alert-warning">
              {{ selectedImportReport.warning }}
            </div>
            <div v-if="selectedImportReport.warnings?.length" class="mb-3">
              <h6>Warnings</h6>
              <div v-for="(warning, index) in selectedImportReport.warnings" :key="index" class="alert alert-warning py-2">
                {{ warning }}
              </div>
            </div>
          </template>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Close</button>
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
    components: {
      AppStatus
    },
    mixins: [globalMixin],
    name: 'LocalSettings',

    data: function() {
      return {
        selectedADGroup: null,
        importLogLoading: false,
        importLogError: '',
        selectedImportReport: null
      }
    },

    mounted: function(){
      const url = this.baseurl+'/local-settings-get.php'
      this.getDataList(url, 'local-settings')
    },
    methods: {
      syncAD(e) {
        e.preventDefault();
        this.loading = true;
        let adgrouplist = [];
        if(e.submitter.name == 'sync'){
          if(!this.selectedADGroup?.adgroup){
            this.screenmsg = "Please select an AD Group.";
            this.screenmsgtype = "error";
            this.screenmsgicon = this.erroricon;
            return;
          }
          adgrouplist = [this.selectedADGroup.adgroup];
        } else if(e.submitter.name == 'syncAll') {
          adgrouplist = [
            ...(this.listData.superadmin_adgroup || []),
            ...(this.listData.college_adgroups || []),
            ...(this.listData.department_adgroups || []),
            ...(this.listData.lab_adgroups || [])
          ].map(group => group.adgroup).filter(Boolean);
        }

        adgrouplist = [...new Set(adgrouplist)];

        if(!adgrouplist.length){
          this.screenmsg = "No AD Groups available to sync.";
          this.screenmsgtype = "error";
          this.screenmsgicon = this.erroricon;
          return;
        }

        axios.post(this.baseurl+'/local-settings-update.php', {
          adgroups: adgrouplist
        },{
          headers: { 'Content-Type': 'application/json' }
        }).then(response => { console.log(response);
          this.screenmsg = response.data.message,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.listData = response.data.dataList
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
        }).finally(() => {
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      async openImportLog(log){
        this.importLogLoading = true;
        this.importLogError = '';
        this.selectedImportReport = null;
        const modalElement = document.getElementById('modal-import-log');
        const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
        modal.show();
        try {
          const response = await axios.post(this.baseurl + '/equipment-import-log.php', {
            readToken: this.readToken,
            filename: log.filename
          }, {
            headers: { 'Content-Type': 'application/json' }
          });
          this.selectedImportReport = response.data.report;
        } catch(error){
          this.importLogError = error.response?.data?.message || error.message || 'Unable to load import report.';
        } finally {
          this.importLogLoading = false;
        }
      },
      formatImportDate(log){
        if(log.created_at){
          return log.created_at;
        }
        const match = log.filename.match(/^(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})(\d{2})/);
        return match ? `${match[1]} ${match[2]}:${match[3]}:${match[4]}` : log.filename;
      },
      formatImportField(field){
        return String(field).replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
      },
      displayImportValue(value){
        if(value === null || value === undefined || value === ''){
          return '—';
        }
        if(typeof value === 'object'){
          return JSON.stringify(value);
        }
        return String(value);
      }
    },
    computed: {
      adgroupOptions(){
        const groups = [
          { key: 'superadmin_adgroup', label: 'SuperAdmin' },
          { key: 'college_adgroups', label: 'College Level' },
          { key: 'department_adgroups', label: 'Department Level' },
          { key: 'lab_adgroups', label: 'Lab Level' }
        ];
        const seen = new Set();
        return groups.flatMap(group =>
          (this.listData?.[group.key] || []).map(adgroup => ({
            ...adgroup,
            group: group.label,
            displayName: `${adgroup.adgroup} (${adgroup.name})`
          }))
        ).filter(adgroup => {
          if(!adgroup.adgroup || seen.has(adgroup.adgroup)){ return false; }
          seen.add(adgroup.adgroup);
          return true;
        });
      },
      importLogs(){
        return this.listData?.import_logs || [];
      },
      importSummary(){
        const report = this.selectedImportReport;
        if(!report) return [];
        return [
          { label: 'Total Rows', value: report.total_rows ?? 0 },
          { label: 'Added', value: report.added ?? 0 },
          { label: 'Updated', value: report.updated ?? 0 },
          { label: 'Unchanged', value: report.unchanged ?? 0 },
          { label: 'Users Added', value: report.users_added?.length ?? 0 },
          { label: 'Users Failed', value: report.users_failed?.length ?? 0 },
          { label: 'Rooms Added', value: report.rooms_added?.length ?? 0 },
          { label: 'Permission Rejected', value: report.permission_rejected?.length ?? 0 }
        ];
      },
      importChanges(){
        const changes = this.selectedImportReport?.changes || [];
        return changes.flatMap(item =>
          Object.entries(item.fields || {}).map(([field, values]) => ({
            ucop_tag: item.ucop_tag,
            equipment_id: item.equipment_id,
            field,
            old: values.old,
            new: values.new
          }))
        );
      },
      importDetailSections(){
        const report = this.selectedImportReport;
        if(!report) return [];
        const sections = [
          { key: 'users_added', title: 'Users Added' },
          { key: 'users_failed', title: 'Users Failed' },
          { key: 'buildings_added', title: 'Buildings Added' },
          { key: 'department_buildings_added', title: 'Building / Department Associations Added' },
          { key: 'rooms_added', title: 'Rooms Added' },
          { key: 'permission_rejected', title: 'Permission Rejected' }
        ];
        return sections.map(section => {
          const rawRows = report[section.key] || [];
          const rows = rawRows.map(item =>
            item !== null && typeof item === 'object' && !Array.isArray(item) ? item : { value: item }
          );
          const columns = [...new Set(
            rows.flatMap(row => Object.keys(row))
          )];
          return { ...section, rows, columns };
        });
      }
    }
  };
</script>

<style scoped>


</style>