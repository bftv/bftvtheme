<template>
  <div class="container-fluid">
    <the-navigation></the-navigation>
    <div v-if="loading" id="loading" class="mt-3">
      <div class="spinner-border text-secondary loader" role="status">
        <span class="sr-only">Loading...</span>
      </div>
    </div>
    <div v-if="accessLevels.level2">
      <div v-if="screenmsg" class="mt-5">
        <div :class="'alert alert--'+screenmsgtype">
         <i :class="screenmsgicon"></i> {{ screenmsg }} <span v-if="screenmsgtype == 'error'"> Please contact one of the SuperAdmins through the Slack channel.</span>
        </div>
      </div>
      <div class="row mt-3">
        <div v-if="!authenticated" class="col-md-12 mb-3">
          <div class="alert alert--error">
            <i class="far fa-times-circle fa-2x alert--error-icon"></i> Your changes will not be saved as you are not authenticated to the server. <a href="#" @click="authenticate()">Click here</a> to authenticate.
          </div>
        </div>
      </div>
      <div v-if="!hidebody" class="row">
        <div class="col-md-6">
          <fieldset  class="form-group">
            <legend>Global Settings</legend>
            <div class="text-center"><small>Only the <strong>developer</strong> can change the URL and the GSR Form Link.</small></div>
            <form method="post" @submit.prevent="updateSettings">
              <div class="row m-2">
                <div class="col-md-4 fw-bold text-end required">
                  Base URL <span class="fs-6">(Back-End)</span>
                </div>
                <div v-if="curlDev == 1" class="col-md-6">
                  <input type="text" id="baseurl" name="baseurl" :value="listData.base_url" required>
                </div>
                <div v-else class="col-md-6">
                  <span>{{ listData.base_url }}</span>
                </div>
              </div>
              <div class="row m-2">
                <div class="col-md-4 fw-bold text-end required">
                  GSR Portal <span class="fs-6">(Front-End)</span>
                </div>
                <div v-if="curlDev == 1" class="col-md-6">
                  <input type="text" id="gsrmgmt" name="gsrmgmt" :value="listData.gsr_mgmt_link" required>
                </div>
                <div v-else class="col-md-6">
                  <span>{{ listData.gsr_mgmt_link }}</span>
                </div>
              </div>
              <div class="row m-2">
                <div class="col-md-4 fw-bold text-end required">
                  GSR Form
                </div>
                <div v-if="curlDev == 1" class="col-md-6">
                  <input type="text" id="gsrform" name="gsrform" :value="listData.gsr_form_link" required>
                </div>
                <div v-else class="col-md-6">
                  <span>{{ listData.gsr_form_link }}</span>
                </div>
              </div>
              <div class="row m-2">
                <div class="col-md-4 fw-bold text-end required">
                  Generic E-mail
                </div>
                <div class="col-md-6">
                  <input type="email" id="genericemail" name="genericemail" :value="listData.generic_email" required>
                </div>
              </div>
              <div class="row m-2 text-end">
                <div class="col-md-10">
                  <input type="hidden" name="settingid" id="settingid" :value="listData.id" />
                  <button type="submit" class="btn btn-primary btn-sm">Update</button>
                </div>
              </div>
            </form>
          </fieldset>
        </div>
        <div class="col-md-6">
          <fieldset  class="form-group">
            <legend>Global GSR Email Templates</legend>
            <div v-if="!hidebody" class='table-responsive mt-2'>
              <table class='table table-bordered table-hover table-striped'>
                <thead class='thead-light'>
                  <th>Type</th>
                  <th>Description</th>
                  <th></th>
                </thead>
                <tbody>
                  <tr v-for="temp in defaultEmails">
                    <td class="text-capitalize">{{ temp.type }}</td>
                    <td>{{ temp.description }}</td>
                    <td><a href="" @click="selectRecord(temp)" data-bs-toggle="modal" data-bs-target="#modal-edit-email" title="Edit e-mail template"><i class="fa-solid fa-pen-to-square"></i></a></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </fieldset>
        </div>
      </div>
      <div v-if="!hidebody" class="row">
        <div class="col-md-12">
          <fieldset  class="form-group">
            <legend>Quarter Dates</legend>
            <div  v-if="accessLevels.level2" class="col-md-12 text-end">
              <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-quarter">+ Add a Quarter</button>
            </div>
            <div class='table-responsive mt-2'>
              <table class='table table-bordered table-hover table-striped'>
                <thead class='thead-light'>
                  <tr>
                    <th>Quarter</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Pay Period Start Date</th>
                    <th>Pay Period End Date</th>
                    <th>&nbsp;</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="quarter in quarter_dates" :key="quarter.id">
                    <td>{{ quarter.quarter }}</td>
                    <td>{{ convertDateFormat(quarter.start_date, 'date') }}</td>
                    <td>{{ convertDateFormat(quarter.end_date, 'date') }}</td>
                    <td>{{ convertDateFormat(quarter.pp_start_date, 'date') }}</td>
                    <td>{{ convertDateFormat(quarter.pp_end_date, 'date') }}</td>
                    <td><a href="" @click="selectRecord(quarter)" data-bs-toggle="modal" data-bs-target="#modal-edit-qdate" title="Edit quarter"><i class="fa-solid fa-pen-to-square"></i></a> <a v-if="accessLevels.level2" href="#" @click.prevent="selectRecord(quarter)" data-bs-toggle="modal" data-bs-target="#modal-del-quarter" title="Delete quarter"><i class="fa-solid fa-circle-xmark"></i></a></td>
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
  <!-- Modal Edit E-mail Template -->
  <div v-if="accessLevels.level1" class="modal fade" id="modal-edit-email" tabindex="-1" aria-labelledby="modal-edit-email-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-email">Update E-mail Template</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateEmail">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-8">
                <div class="row m-2">
                  <div class="col-md-12">
                    <label class="required" for="upd_subject">Subject</label>
                    <input type="text" id="upd_subject" name="upd_subject" :value="selectedRecord.subject" @input="updateField('subject', $event)" required>
                  </div>
                  <div class="col-md-12 mt-2">
                    <label class="required" for="upd_body">Body</label>
                    <textarea type="text" id="upd_body" name="upd_body" rows="20" :value="selectedRecord.body" @input="updateField('body', $event)" required></textarea>
                  </div>
                </div>
              </div>
              <div class="col-md-4">
                <h5>Available Tokens</h5>
                [PI_FULL_NAME]<br/>[PI_INITIAL_LASTNAME]<br/>[PI_LASTNAME_INITIAL]<br/>[PI_DEPARTMENT]<br/>[PI_EMAIL]<br/>[GSR_FULLNAME]<br/>[GSR_FIRSTNAME]<br/>[GSR_LASTNAME]<br/>[GSR_EMAIL]<br/>[WORKSITE]<br/>[GSR_START_DATE]<br/>[GSR_END_DATE]<br/>[PEP_STATUS]<br/>[APPOINTMENT_TYPE]<br/>[FTE_PERCENTAGE]<br/>[STEP]<br/>[ACCOUNT]<br/>[APPOINTMENT_TERM]<br/>[SALARY]<br/>[JOB_DESCRIPTION]<br/>[TRAINING_GRANT]<br/>[GRAD_GROUP]<br/>[ADDITIONAL_FUNDING]<br/>[OFFER_PREVIEW_LINK]<br/>[APPLICATION_LINK]
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_emailid" id="upd_emailid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <input type="hidden" name="upd_emaildepid" id="upd_emaildepid" :value="selectedRecord.depcode" @input="updateField('depcode', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Edit Quarter Dates -->
  <div v-if="accessLevels.level1" class="modal fade" id="modal-edit-qdate" tabindex="-1" aria-labelledby="modal-edit-qdate-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-email">Update Quarter Date</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateQuarter" id="update_quarter_form">
          <div class="modal-body">
            <div class="row">
              <div class="col-md-4">
                <label class="required" for="upd_quarter">Quarter</label>
                <input type="text" id="upd_quarter" name="upd_quarter" :value="selectedRecord.quarter" @input="updateField('quarter', $event)" required>
              </div>
              <div class="col-md-4">
                <label class="required" for="upd_start_date">Start Date</label>
                <input type="date" id="upd_start_date" name="upd_start_date" :value="selectedRecord.start_date" @input="updateField('start_date', $event)" required>
              </div>
              <div class="col-md-4">
                <label class="required" for="upd_end_date">End Date</label>
                <input type="date" id="upd_end_date" name="upd_end_date" :value="selectedRecord.end_date" @input="updateField('end_date', $event)" required>
              </div>
            </div>
            <div class="row mt-3">
              <div class="col-md-6">
                <label class="required" for="upd_pp_start_date">Pay Period Start Date</label>
                <input type="date" id="upd_pp_start_date" name="upd_pp_start_date" :value="selectedRecord.pp_start_date" @input="updateField('pp_start_date', $event)" required>
              </div>
              <div class="col-md-6">
                <label class="required" for="upd_pp_end_date">Pay Period End Date</label>
                <input type="date" id="upd_pp_end_date" name="upd_pp_end_date" :value="selectedRecord.pp_end_date" @input="updateField('pp_end_date', $event)" required>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_quarterid" id="upd_quarterid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Add Quarter Dates -->
  <div v-if="accessLevels.level1" class="modal fade" id="modal-add-quarter" tabindex="-1" aria-labelledby="modal-add-quarter-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-email">Add a Quarter</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addQuarter" id="add_quarter_form">
          <div class="modal-body">
            <div class="row">
              <div class="col-md-4">
                <label class="required" for="quarter">Quarter</label>
                <input type="text" id="quarter" name="quarter" required>
              </div>
              <div class="col-md-4">
                <label class="required" for="start_date">Start Date</label>
                <input type="date" id="start_date" name="start_date" required>
              </div>
              <div class="col-md-4">
                <label class="required" for="end_date">End Date</label>
                <input type="date" id="end_date" name="end_date" required>
              </div>
            </div>
            <div class="row mt-3">
              <div class="col-md-6">
                <label class="required" for="pp_start_date">Pay Period Start Date</label>
                <input type="date" id="pp_start_date" name="pp_start_date" required>
              </div>
              <div class="col-md-6">
                <label class="required" for="pp_end_date">Pay Period End Date</label>
                <input type="date" id="pp_end_date" name="pp_end_date" required>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Delete Quarter -->
  <div  v-if="accessLevels.level2" class="modal fade" id="modal-del-quarter" tabindex="-1" aria-labelledby="modal-del-quarter-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-del-quarter-label">Delete Quarter</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="delQuarter">
          <div class="modal-body">
            <div class="row m-2">
              <div class="col-md-12 mt-1">
                <span>Are you sure to delete <strong>{{ selectedRecord.quarter }} quarter</strong> from the system?</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="del_qid" id="del_qid" :value="selectedRecord.id" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Yes</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
  import axios from 'axios';
  import { globalMixin } from '../mixins/globalMixin.js';
  export default {
    mixins: [globalMixin],
    name: 'Settings',

    mounted: function(){
      const url = this.baseurl+'/settings-get.php'
      this.getDataList(url, 'settings')
    },
    methods: {
      updateSettings(e) {
        e.preventDefault();
        this.loading = true;
        var burl = '';
        var gurl = '';
        var gfrm = '';
        if(document.getElementById('baseurl')){
          burl = document.getElementById('baseurl').value;
        }
        if(document.getElementById('gsrmgmt')){
          gurl = document.getElementById('gsrmgmt').value;
        }
        if(document.getElementById('gsrform')){
          gfrm = document.getElementById('gsrform').value;
        }
        var gemail = document.getElementById('genericemail').value;
        var sid = document.getElementById('settingid').value;
        axios.post(this.baseurl+'/settings-update.php', {
          crossDomain: true,
          id: sid, baseurl: burl, gsrurl: gurl, gsrform: gfrm, genericemail: gemail,
          headers: {
            'Content-Type': 'application/json'
          }
        }).then(response => {
          this.screenmsg = response.data.message,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.listData = response.data.dataList
        }).catch(error => {
          if(error.response.data.message){
            this.screenmsg = error.response.data.message
          } else if(error.data.message){
            this.screenmsg = error.data.message
          } else {
            this.screenmsg = error.message
          }
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response.status
        }).finally(() => {
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      updateEmail(e) {
        e.preventDefault();
        this.loading = true;
        var modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-email'));
        var did = document.getElementById('upd_emailid').value;
        var depid = null;
        var es = document.getElementById('upd_subject').value;
        var eb = document.getElementById('upd_body').value;

        axios.post(this.baseurl+'/email-update.php', {
          crossDomain: true,
          id: did, depid: depid, subject: es, body: eb,
          headers: {
            'Content-Type': 'application/json'
          }
        }).then(response => {
          this.screenmsg = response.data.message,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.defaultEmails = response.data.dataList
        }).catch(error => {
          if(error.response.data.message){
            this.screenmsg = error.response.data.message
          } else if(error.data.message){
            this.screenmsg = error.data.message
          } else {
            this.screenmsg = error.message
          }
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response.status
        }).finally(() => {
          this.unsetSelectedRecord();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      updateQuarter(e) {
        e.preventDefault();
        this.loading = true;
        var modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-qdate'));
        var qid = document.getElementById('upd_quarterid').value;
        var qua = document.getElementById('upd_quarter').value;
        var qs = document.getElementById('upd_start_date').value;
        var qe = document.getElementById('upd_end_date').value;
        var ppqs = document.getElementById('upd_pp_start_date').value;
        var ppqe = document.getElementById('upd_pp_end_date').value;

        axios.post(this.baseurl+'/quarter-update.php', {
          crossDomain: true,
          id: qid, quarter: qua, start_date: qs, end_date: qe, pp_start_date: ppqs, pp_end_date: ppqe
        },{
          headers: {'Content-Type': 'application/json'}
        }).then(response => {
          this.screenmsg = response.data.message,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.quarter_dates = response.data.quarter_dates;
        }).catch(error => {
          if(error.response.data.message){
            this.screenmsg = error.response.data.message
          } else if(error.data.message){
            this.screenmsg = error.data.message
          } else {
            this.screenmsg = error.message
          }
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response.status
        }).finally(() => {
          this.unsetSelectedRecord();
          document.getElementById('update_quarter_form').reset();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      addQuarter(e) {
        e.preventDefault();
        this.loading = true;
        var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-quarter'));
        var qua = document.getElementById('quarter').value;
        var qs = document.getElementById('start_date').value;
        var qe = document.getElementById('end_date').value;
        var ppqs = document.getElementById('pp_start_date').value;
        var ppqe = document.getElementById('pp_end_date').value;

        axios.post(this.baseurl+'/quarter-add.php', {
          crossDomain: true,
          quarter: qua, start_date: qs, end_date: qe, pp_start_date: ppqs, pp_end_date: ppqe
        },{
          headers: {'Content-Type': 'application/json'}
        }).then(response => {
          this.screenmsg = response.data.message,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.quarter_dates = response.data.quarter_dates;
        }).catch(error => {
          if(error.response.data.message){
            this.screenmsg = error.response.data.message
          } else if(error.data.message){
            this.screenmsg = error.data.message
          } else {
            this.screenmsg = error.message
          }
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response.status
        }).finally(() => {
          document.getElementById('add_quarter_form').reset();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      delQuarter(e) {
        e.preventDefault();
        this.loading = true;
        var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-quarter'));
        var qid = document.getElementById('del_qid').value;

        axios.post(this.baseurl+'/quarter-delete.php', {
          crossDomain: true,
          id: qid
        },{
          headers: {'Content-Type': 'application/json'}
        }).then(response => {
          this.screenmsg = response.data.message,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.quarter_dates = response.data.quarter_dates;
        }).catch(error => {
          if(error.response.data.message){
            this.screenmsg = error.response.data.message
          } else if(error.data.message){
            this.screenmsg = error.data.message
          } else {
            this.screenmsg = error.message
          }
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response.status
        }).finally(() => {
          document.getElementById('add_quarter_form').reset();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      }
    }
  };
</script>

<style scoped>


</style>