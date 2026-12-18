<template>
  <div class="container-fluid">
    <the-navigation></the-navigation>
    <div v-if="loading" id="loading" class="mt-3">
      <div class="spinner-border text-secondary loader" role="status">
        <span class="sr-only">Loading...</span>
      </div>
    </div>
    <div v-if="accessLevels.level1">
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
      <div v-if="!hidebody" class="row mt-3">
        <div  v-if="accessLevels.level2" class="col-md-12 text-end">
          <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-add-dep">+ Add a Department</button>
        </div>
      </div>
      <div v-if="!hidebody" class='table-responsive mt-3'>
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
              <th @click="sortData('department')" class="sortable">
                Department
                <span v-if="currentSortColumn === 'department'">
                  <span v-if="sortAscending">&#9650;</span>
                  <span v-else>&#9660;</span>
                </span>
              </th>
              <th>Parent</th>
              <th>Support E-mail</th>
              <th></th>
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
                    <option v-for="department in departments" :key="department.id" :value="String(department.id)">{{ department.department }}</option>
                  </select>
                  <button v-if="searchParent" type="button" class="search-clear-btn search-clear-btn-select" @click="searchParent = ''" aria-label="Clear parent department filter">×</button>
                </div>
              </td>
              <td>&nbsp;</td>
              <td>&nbsp;</td>
            </tr>
            <tr v-if="filteredListData.length === 0">
              <td colspan="4" class="text-center text-muted">
                No matching records found.
              </td>
            </tr>
            <tr v-for="department in paginatedListData" :key="department.id">
              <td>{{ department.department }} <span v-if="department.abbr !== ''">({{ department.abbr }})</span></td>
              <td><span v-if="department.parentdep">{{ getDepartmentById(department.parentdep) }}</span></td>
              <td>{{ department.support_email }}</td>
              <td><a href="#" @click.prevent="selectRecord(department)" data-bs-toggle="modal" data-bs-target="#modal-edit-dep" title="Edit department"><i class="fa-solid fa-pen-to-square"></i></a> <a v-if="accessLevels.level2" href="#" @click.prevent="selectRecord(department)" data-bs-toggle="modal" data-bs-target="#modal-del-dep" title="Delete department"><i class="fa-solid fa-circle-xmark"></i></a></td>
            </tr>
          </tbody>
        </table>
        <PaginationControls
          :current-page="currentPage"
          :total-pages="totalPages"
          :visible-pages="visiblePages"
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
  <div v-if="accessLevels.level2" class="modal fade" id="modal-add-dep" tabindex="-1" aria-labelledby="modal-add-dep-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-add-dep-label">Add a New Department</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <form method="post" @submit.prevent="addDep" id="form-modal-add-dep">
          <div class="modal-body">
            <fieldset  class="form-group">
              <legend>Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="department" class="input-label required">Department</label>
                  <input type="text" id="department" name="department" required>
                </div>
                <div class="col-md-4">
                  <label for="abbr" class="input-label ">Abbreviation</label>
                  <input type="text" id="abbr" name="abbr">
                </div>
                <div class="col-md-4">
                  <label for="depcode" class="input-label required">PPS Code</label>
                  <input type="text" id="depcode" name="depcode" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="parentdep" class="input-label" :class="{ 'required': inherit }">Parent</label>
                  <select name="parentdep" id="parentdep" :required="inherit">
                    <option>-- select an option --</option>
                    <option v-for="department in departments" :key="department" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label for="email" class="input-label">Support E-mail</label>
                  <input type="email" id="email" name="email">
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <input type="checkbox" id="maindep" name="maindep" />
                  <label class="radio-check-label" for="maindep">Main Department</label>
                </div>
                <div class="col-md-6">
                  <input type="checkbox" id="inherit" name="inherit" v-model="inherit" />
                  <label class="radio-check-label" for="inherit">Inherit all settings from parent department</label>
                </div>
              </div>
            </fieldset>
            <div v-if="!inherit">
              <fieldset class="form-group">
                <legend>Communication Settings</legend>
                <div class="row">
                  <div class="col-md-12">
                    <label class="radio-check-main-label" :class="{ 'required': !inherit }">Communication Type</label>
                    <input type="radio" id="comrt" name="com" value="rt" v-model="comtype" :required="!inherit">
                    <label class="radio-check-label" for="comrt">RT</label>
                    <input type="radio" id="comemail" name="com" value="email" v-model="comtype" :required="!inherit">
                    <label class="radio-check-label" for="comemail">Regular E-mail</label>
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="amqemail" class="input-label" :class="{ 'required': !inherit }">Account Managers RT Queue/E-mail</label>
                    <input type="text" id="amqemail" name="amqemail" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="advqemail" class="input-label" :class="{ 'required': !inherit }">Advising RT Queue/E-mail</label>
                    <input type="text" id="advqemail" name="advqemail" :required="!inherit">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="payemail" class="input-label" :class="{ 'required': !inherit }">Payroll E-mail</label>
                    <input type="text" id="payemail" name="payemail" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="viewemail" class="input-label" :class="{ 'required': viewernot }">Viewer E-mail</label>
                    <input type="text" id="viewemail" name="viewemail" :required="viewernot">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="email" class="input-label">From E-mail</label>
                    <input type="email" id="fromemail" name="fromemail">
                    <div><small>By default the from e-mail address is the one who initiates the DocuSign.</small></div>
                  </div>
                </div>
              </fieldset>
              <fieldset v-if="comtype == 'rt'" class="form-group">
                <legend>RT Settings</legend>
                <div class="row">
                  <div class="col-md-6">
                    <label for="rtapiurl" class="input-label" :class="{ 'required': comtype == 'rt' }">RT API URL</label>
                    <input type="text" id="rtapiurl" name="rtapiurl" :required="comtype == 'rt'">
                  </div>
                  <div class="col-md-6">
                    <label for="rturl" class="input-label" :class="{ 'required': comtype == 'rt' }">RT URL</label>
                    <input type="text" id="rturl" name="rturl" :required="comtype == 'rt'">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="rttoken" class="input-label" :class="{ 'required': comtype == 'rt' }">RT API Token</label>
                    <input type="text" id="rttoken" name="rttoken" :required="comtype == 'rt'">
                  </div>
                </div>
              </fieldset>
              <fieldset class="form-group">
                <legend>DocuSign Settings</legend>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="dsuser" class="input-label" :class="{ 'required': !inherit }">DocuSign User</label>
                    <input type="text" id="dsuser" name="dsuser" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="dsuserid" class="input-label" :class="{ 'required': !inherit }">DocuSign User ID</label>
                    <input type="text" id="dsuserid" name="dsuserid" :required="!inherit">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="dstempid" class="input-label" :class="{ 'required': !inherit }">DocuSign GSR Template ID</label>
                    <input type="text" id="dstempid" name="dstempid" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="dstatempid" class="input-label" :class="{ 'required': !inherit }">DocuSign TA Template ID</label>
                    <input type="text" id="dstatempid" name="dstatempid" :required="!inherit">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="dsrutempid" class="input-label" :class="{ 'required': !inherit }">DocuSign Reader Undergrad Template ID</label>
                    <input type="text" id="dsrutempid" name="dsrutempid" :required="!inherit">
                  </div>
                  <div class="col-md-6">
                    <label for="dsrgtempid" class="input-label" :class="{ 'required': !inherit }">DocuSign Reader Graduate Template ID</label>
                    <input type="text" id="dsrgtempid" name="dsrgtempid" :required="!inherit">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="dsaitempid" class="input-label" :class="{ 'required': !inherit }">DocuSign Associate Instructor Template ID</label>
                    <input type="text" id="dsaitempid" name="dsaitempid" :required="!inherit">
                  </div>
                </div>
              </fieldset>
              <fieldset class="form-group">
                <legend>Notification Settings</legend>
                <div class="row">
                  <div class="col-md-6">
                    <label class="radio-check-main-label">GSR Notifications</label>
                    <div>
                      <input type="checkbox" id="notification_new" name="notification_new" />
                      <label class="radio-check-label" for="notification_new">Inform Account Management on New Application</label>
                    </div>
                    <div>
                      <input type="checkbox" id="notification_pay1" name="notification_pay1" />
                      <label class="radio-check-label" for="notification_pay1">Inform Payroll on DocuSign Initiation</label>
                    </div>
                    <div>
                      <input type="checkbox" id="notification_am" name="notification_am" />
                      <label class="radio-check-label" for="notification_am">Inform Account Management on DocuSign Initiation</label>
                    </div>
                    <div>
                      <input type="checkbox" id="notification_pay2" name="notification_pay2" />
                      <label class="radio-check-label" for="notification_pay2">Inform Payroll on Final Status of the Offer Letter</label>
                    </div>
                    <div>
                      <input type="checkbox" id="notification_view" name="notification_view" v-model="viewernot" />
                      <label class="radio-check-label" for="notification_view">Inform Viewer on Completion of the Offer Letter</label>
                    </div>
                    <div>
                      <input type="checkbox" id="notification_pi_pd" name="notification_pi_pd" />
                      <label class="radio-check-label" for="notification_pi_pd">E-mail PI to send Position Description separately</label>
                    </div>
                  </div>
                  <div class="col-md-6">
                    <label class="radio-check-main-label">TA/Readers/AI Notifications</label>
                    <div>
                      <input type="checkbox" id="notification_other_pay" name="notification_other_pay" />
                      <label class="radio-check-label" for="notification_other_pay">Inform Payroll on Final Status of the Offer Letter</label>
                    </div>
                    <div>
                      <input type="checkbox" id="notification_other_pi_pd" name="notification_other_pi_pd" />
                      <label class="radio-check-label" for="notification_other_pi_pd">E-mail PI to send Position Description separately</label>
                    </div>
                  </div>
                </div>
              </fieldset>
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
  <div  v-if="accessLevels.level2" class="modal fade" id="modal-del-dep" tabindex="-1" aria-labelledby="modal-del-dep-label" aria-hidden="true">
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
                <span>Are you sure to delete <strong>{{ selectedRecord.department }}</strong> from the system?</span>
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
  <div  v-if="accessLevels.level1" class="modal fade" id="modal-edit-dep" tabindex="-1" aria-labelledby="modal-edit-dep-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-edit-dep-label">Update Department</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="unsetSelectedRecord()"></button>
        </div>
        <form method="post" @submit.prevent="updateDep" id="form-modal-upd-dep">
          <div class="modal-body">
            <fieldset class="form-group">
              <legend>Information</legend>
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
                  <label for="upd_depcode" class="input-label required">PPS Code</label>
                  <input type="text" id="upd_depcode" name="upd_depcode" :value="selectedRecord.depcode" @input="updateField('depcode', $event)" required>
                  <div><small>Only SuperAdmins can update the PPS Code.</small></div>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="upd_parentdep" class="input-label" :class="{ 'required': inheritSettings }">Parent</label>
                  <select name="upd_parentdep" id="upd_parentdep" v-model="selectedRecord.parentdep" :required="inheritSettings">
                    <option>-- select an option --</option>
                    <option v-for="department in departments" :key="department" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label for="upd_email" class="input-label">Support E-mail</label>
                  <input type="email" id="upd_email" name="upd_email" :value="selectedRecord.support_email" @input="updateField('support_email', $event)">
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <input type="checkbox" id="upd_maindep" name="upd_maindep" :checked="selectedRecord.maindep == '1'" />
                  <label class="radio-check-label" for="upd_maindep">Main Department</label>
                </div>
                <div class="col-md-6">
                  <input type="checkbox" id="upd_inherit" name="upd_inherit" v-model="inheritSettings" />
                  <label class="radio-check-label" for="upd_inherit">Inherit all settings from parent department</label>
                </div>
              </div>
            </fieldset>
            <div v-if="!inheritSettings">
              <fieldset class="form-group">
                <legend>Communication Settings</legend>
                <div class="row">
                  <div class="col-md-12">
                    <label class="radio-check-main-label" :class="{ 'required': !inheritSettings }">Communication Type</label>
                    <input type="radio" id="updcomrt" name="upd_com" value="rt" v-model="selectedRecord.com_type" :required="!inheritSettings">
                    <label class="radio-check-label" for="updcomrt">RT</label>
                    <input type="radio" id="updcomemail" name="upd_com" value="email" v-model="selectedRecord.com_type" :required="!inheritSettings">
                    <label class="radio-check-label" for="updcomemail">Regular E-mail</label>
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_amqemail" class="input-label" :class="{ 'required': !inheritSettings }">Account Managers RT Queue/E-mail</label>
                    <input type="text" id="upd_amqemail" name="upd_amqemail" :value="selectedRecord.am_channel" @input="updateField('am_channel', $event)" :required="!inheritSettings">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_advqemail" class="input-label" :class="{ 'required': !inheritSettings }">Advising RT Queue/E-mail</label>
                    <input type="text" id="upd_advqemail" name="upd_advqemail" :value="selectedRecord.adv_channel" @input="updateField('adv_channel', $event)" :required="!inheritSettings">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_payemail" class="input-label" :class="{ 'required': !inheritSettings }">Payroll E-mail</label>
                    <input type="text" id="upd_payemail" name="upd_payemail" :value="selectedRecord.pay_channel" @input="updateField('pay_channel', $event)" :required="!inheritSettings">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_viewemail" class="input-label" :class="{ 'required': selectedRecord.notification_view == '1' }">Viewer E-mail</label>
                    <input type="text" id="upd_viewemail" name="upd_viewemail" :value="selectedRecord.view_channel" @input="updateField('view_channel', $event)" :required="selectedRecord.notification_view == '1'">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_fromemail" class="input-label">From E-mail</label>
                    <input type="email" id="upd_fromemail" name="upd_fromemail" :value="selectedRecord.from_email" @input="updateField('from_email', $event)">
                    <div><small>By default the from e-mail address is the one who initiates the DocuSign.</small></div>
                  </div>
                </div>
              </fieldset>
              <fieldset v-if="selectedRecord.com_type == 'rt'" class="form-group">
                <legend>RT Settings</legend>
                <div class="row">
                  <div class="col-md-6">
                    <label for="upd_rtapiurl" class="input-label" :class="{ 'required': selectedRecord.com_type == 'rt' }">RT API URL</label>
                    <input type="text" id="upd_rtapiurl" name="upd_rtapiurl" :value="selectedRecord.rtapiurl" @input="updateField('rtapiurl', $event)" :required="selectedRecord.com_type == 'rt'">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_rturl" class="input-label" :class="{ 'required': selectedRecord.com_type == 'rt' }">RT URL</label>
                    <input type="text" id="upd_rturl" name="upd_rturl" :value="selectedRecord.rturl" @input="updateField('rturl', $event)" :required="selectedRecord.com_type == 'rt'">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_rttoken" class="input-label" :class="{ 'required': selectedRecord.com_type == 'rt' }">RT API Token</label>
                    <input type="text" id="upd_rttoken" name="upd_rttoken" :value="selectedRecord.rt_token" @input="updateField('rt_token', $event)" :required="selectedRecord.com_type == 'rt'">
                  </div>
                </div>
              </fieldset>
              <fieldset class="form-group">
                <legend>DocuSign Settings</legend>
                <div><small>Only SuperAdmins can update DocuSign settings. They need to validate the DocuSign user and template.</small></div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_dsuser" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign User</label>
                    <input type="text" id="upd_dsuser" name="upd_dsuser" :value="selectedRecord.ds_user" @input="updateField('ds_user', $event)" :required="!inheritSettings" :disabled="curlRole !== 'superadmin'">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_dsuserid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign User ID</label>
                    <input type="text" id="upd_dsuserid" name="upd_dsuserid" :value="selectedRecord.ds_userid" @input="updateField('ds_userid', $event)" :required="!inheritSettings" :disabled="curlRole !== 'superadmin'">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_dstempid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign GSR Template ID</label>
                    <input type="text" id="upd_dstempid" name="upd_dstempid" :value="selectedRecord.ds_tempid" @input="updateField('ds_tempid', $event)" :required="!inheritSettings" :disabled="curlRole !== 'superadmin'">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_dstatempid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign TA Template ID</label>
                    <input type="text" id="upd_dstatempid" name="upd_dstatempid" :value="selectedRecord.ds_tatempid" @input="updateField('ds_tatempid', $event)" :required="!inheritSettings" :disabled="curlRole !== 'superadmin'">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_dsrutempid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign Reader Undergrad Template ID</label>
                    <input type="text" id="upd_dsrutempid" name="upd_dsrutempid" :value="selectedRecord.ds_rutempid" @input="updateField('ds_rutempid', $event)" :required="!inheritSettings" :disabled="curlRole !== 'superadmin'">
                  </div>
                  <div class="col-md-6">
                    <label for="upd_dsrgtempid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign Reader Graduate Template ID</label>
                    <input type="text" id="upd_dsrgtempid" name="upd_dsrgtempid" :value="selectedRecord.ds_rgtempid" @input="updateField('ds_rgtempid', $event)" :required="!inheritSettings" :disabled="curlRole !== 'superadmin'">
                  </div>
                </div>
                <div class="row mt-3">
                  <div class="col-md-6">
                    <label for="upd_dsaitempid" class="input-label" :class="{ 'required': !inheritSettings }">DocuSign Associate Instructor Template ID</label>
                    <input type="text" id="upd_dsaitempid" name="upd_dsaitempid" :value="selectedRecord.ds_aitempid" @input="updateField('ds_aitempid', $event)" :required="!inheritSettings" :disabled="curlRole !== 'superadmin'">
                  </div>
                </div>
              </fieldset>
              <fieldset class="form-group">
                <legend>Notification Settings</legend>
                <div class="row">
                  <div class="col-md-6">
                    <label class="radio-check-main-label">GSR Notifications</label>
                    <div>
                      <input type="checkbox" id="upd_notification_new" name="upd_notification_new" :value="selectedRecord.notification_new" :checked="selectedRecord.notification_new == 1" />
                      <label class="radio-check-label" for="upd_notification_new">Inform Account Management on New Application</label>
                    </div>
                    <div>
                      <input type="checkbox" id="upd_notification_pay1" name="upd_notification_pay1" :value="selectedRecord.notification_pay_a" :checked="selectedRecord.notification_pay_a == 1" />
                      <label class="radio-check-label" for="upd_notification_pay1">Inform Payroll on DocuSign Initiation</label>
                    </div>
                    <div>
                      <input type="checkbox" id="upd_notification_am" name="upd_notification_am" :value="selectedRecord.notification_am" :checked="selectedRecord.notification_am == 1" />
                      <label class="radio-check-label" for="upd_notification_am">Inform Account Management on DocuSign Initiation</label>
                    </div>
                    <div>
                      <input type="checkbox" id="upd_notification_pay2" name="upd_notification_pay2" :value="selectedRecord.notification_pay_b" :checked="selectedRecord.notification_pay_b == 1" />
                      <label class="radio-check-label" for="upd_notification_pay2">Inform Payroll on Final Status of the Offer Letter</label>
                    </div>
                    <div>
                      <input type="checkbox" id="upd_notification_view" name="upd_notification_view" :value="selectedRecord.notification_view" v-model="viewerNotification"/>
                      <label class="radio-check-label" for="upd_notification_view">Inform Viewer on Completion of the Offer Letter</label>
                    </div>
                    <div>
                      <input type="checkbox" id="upd_notification_pi_pd" name="upd_notification_pi_pd" :value="selectedRecord.notification_pi_pd" :checked="selectedRecord.notification_pi_pd == 1" />
                      <label class="radio-check-label" for="upd_notification_pi_pd">E-mail PI to send Position Description separately</label>
                    </div>
                  </div>
                  <div class="col-md-6">
                    <label class="radio-check-main-label">TA/Readers/AI Notifications</label>
                    <div>
                      <input type="checkbox" id="upd_notification_other_pay" name="upd_notification_other_pay" :value="selectedRecord.notify_other_pay_comp" :checked="selectedRecord.notify_other_pay_comp == 1" />
                      <label class="radio-check-label" for="upd_notification_other_pay">Inform Payroll on Final Status of the Offer Letter</label>
                    </div>
                    <div>
                      <input type="checkbox" id="upd_notification_other_pi_pd" name="upd_notification_other_pi_pd" :value="selectedRecord.notification_other_pi_pd" :checked="selectedRecord.notification_other_pi_pd == 1" />
                      <label class="radio-check-label" for="upd_notification_other_pi_pd">E-mail PI to send Position Description separately</label>
                    </div>
                  </div>
                </div>
              </fieldset>
            </div>
          </div>
          <div class="modal-footer">
            <input type="hidden" name="upd_depid" id="upd_depid" :value="selectedRecord.id" @input="updateField('id', $event)" />
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="unsetSelectedRecord()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';
import PaginationControls from './PaginationControls.vue';
import { globalMixin } from '../mixins/globalMixin.js';
export default {
  components: {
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
      comtype: ''
    }
  },

  mounted: function(){
    const url = this.baseurl+'/dep-get.php'
    this.getDataList(url, 'department')
  },
  methods: {
    getDepartmentById(id) {
      const department = this.listData.find(item => item.id === id);
      if (department) {
        return department.department+" ("+department.abbr+")";
      } else {
        return null;
      }
    },
    clearDepSearch(){
      this.searchTextDep = '';
    },
    addDep(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-add-dep'));
      var dep = document.getElementById('department').value;
      var abb = document.getElementById('abbr').value;
      var dcode = document.getElementById('depcode').value;
      var pdep = document.getElementById('parentdep').value;
      var support = document.getElementById('email').value;
      var mdep = document.getElementById('maindep').checked ? 1 : 0;
      var inh = document.getElementById('inherit').checked;
      var amqe = document.getElementById('amqemail')?.value ?? null;
      var advqe = document.getElementById('advqemail')?.value ?? null;
      var payqe = document.getElementById('payemail')?.value ?? null;
      var viewqe = document.getElementById('viewemail')?.value ?? null;
      var fe = document.getElementById('fromemail')?.value ?? null;
      var rapiurl = document.getElementById('rtapiurl')?.value ?? null;
      var rurl = document.getElementById('rturl')?.value ?? null;
      var rttok = document.getElementById('rttoken')?.value ?? null;
      var dsu = document.getElementById('dsuser')?.value ?? null;
      var dsui = document.getElementById('dsuserid')?.value ?? null;
      var dsti = document.getElementById('dstempid')?.value ?? null;
      var dstati = document.getElementById('dstatempid')?.value ?? null;
      var dsruti = document.getElementById('dsrutempid')?.value ?? null;
      var dsrgti = document.getElementById('dsrgtempid')?.value ?? null;
      var dsaiti = document.getElementById('dsaitempid')?.value ?? null;
      var notnew = document.getElementById('notification_new')?.checked ? 1 : 0;
      var notpay1 = document.getElementById('notification_pay1')?.checked ? 1 : 0;
      var notam = document.getElementById('notification_am')?.checked ? 1 : 0;
      var notpay2 = document.getElementById('notification_pay2')?.checked ? 1 : 0;
      var notview = document.getElementById('notification_view')?.checked ? 1 : 0;
      var notpipd = document.getElementById('notification_pi_pd')?.checked ? 1 : 0;
      var notpay2oth = document.getElementById('notification_other_pay')?.checked ? 1 : 0;
      var notpipdoth = document.getElementById('notification_other_pi_pd')?.checked ? 1 : 0;
      var ctype = '';
      if(inh == true){
        inh = 1;
      } else {
        inh = 0;
        ctype = document.querySelector('input[name="com"]:checked').value;
      }
      axios.post(this.baseurl+'/dep-add.php', {
        crossDomain: true,
        department: dep, abbreviation: abb, depcode: dcode, parentdep: pdep, support_email: support, maindep: mdep, inherit: inh, comtype: ctype, rturl: rurl, rtapiurl: rapiurl, amqemail: amqe, advqemail: advqe, payemail: payqe, viewemail: viewqe, fromemail: fe, rt_token: rttok, ds_user: dsu, ds_userid: dsui, ds_tempid: dsti, ds_tatempid: dstati, ds_rutempid: dsruti, ds_rgtempid: dsrgti, ds_aitempid: dsaiti, notification_new: notnew, notification_pay1: notpay1, notification_am: notam, notification_pay2: notpay2, notification_view: notview, notification_pi_pd: notpipd, notification_pay2_other: notpay2oth, notification_pi_pd_other: notpipdoth
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.departments = response.data.departments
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
        document.getElementById('form-modal-add-dep').reset();
        modal.hide();
        this.loading = false;
      });
      window.scrollTo(0, 400);
    },
    updateDep(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-edit-dep'));
      var depid = document.getElementById('upd_depid').value;
      var dep = document.getElementById('upd_department').value;
      var abb = document.getElementById('upd_abbr').value;
      var dcode = document.getElementById('upd_depcode').value;
      var pdep = document.getElementById('upd_parentdep').value;
      var support = document.getElementById('upd_email').value;
      var mdep = document.getElementById('upd_maindep').checked ? 1 : 0;;
      var inh = document.getElementById('upd_inherit').checked;
      var rurl    = document.getElementById('upd_rturl')?.value ?? null;
      var rapiurl = document.getElementById('upd_rtapiurl')?.value ?? null;
      var amqe = document.getElementById('upd_amqemail')?.value ?? null;
      var advqe = document.getElementById('upd_advqemail')?.value ?? null;
      var payqe = document.getElementById('upd_payemail')?.value ?? null;
      var viewqe = document.getElementById('upd_viewemail')?.value ?? null;
      var fe = document.getElementById('upd_fromemail')?.value ?? null;
      var rttok = document.getElementById('upd_rttoken')?.value ?? null;
      var dsu = document.getElementById('upd_dsuser')?.value ?? null;
      var dsui = document.getElementById('upd_dsuserid')?.value ?? null;
      var dsti = document.getElementById('upd_dstempid')?.value ?? null;
      var dstati = document.getElementById('upd_dstatempid')?.value ?? null;
      var dsruti = document.getElementById('upd_dsrutempid')?.value ?? null;
      var dsrgti = document.getElementById('upd_dsrgtempid')?.value ?? null;
      var dsaiti = document.getElementById('upd_dsaitempid')?.value ?? null;
      var notnew = document.getElementById('upd_notification_new')?.checked ? 1 : 0;
      var notpay1 = document.getElementById('upd_notification_pay1')?.checked ? 1 : 0;
      var notam = document.getElementById('upd_notification_am')?.checked ? 1 : 0;
      var notpay2 = document.getElementById('upd_notification_pay2')?.checked ? 1 : 0;
      var notview = document.getElementById('upd_notification_view')?.checked ? 1 : 0;
      var notpipd = document.getElementById('upd_notification_pi_pd')?.checked ? 1 : 0;
      var notpay2oth = document.getElementById('upd_notification_other_pay')?.checked ? 1 : 0;
      var notpipdoth = document.getElementById('upd_notification_other_pi_pd')?.checked ? 1 : 0;
      var ctype = '';
      if(inh == true){
        inh = 1;
      } else {
        inh = 0;
        ctype = document.querySelector('input[name="upd_com"]:checked').value;
      }
      axios.post(this.baseurl+'/dep-update.php', {
        crossDomain: true,
        id: depid, department: dep, abbreviation: abb, depcode: dcode, parentdep: pdep, support_email: support, maindep: mdep, inherit: inh, comtype: ctype, rturl: rurl, rtapiurl: rapiurl, amqemail: amqe, advqemail: advqe, payemail: payqe, viewemail: viewqe, fromemail: fe, rt_token: rttok, ds_user: dsu, ds_userid: dsui, ds_tempid: dsti, ds_tatempid: dstati, ds_rutempid: dsruti, ds_rgtempid: dsrgti, ds_aitempid: dsaiti, notification_new: notnew, notification_pay1: notpay1, notification_am: notam, notification_pay2: notpay2, notification_view: notview, notification_pi_pd: notpipd, notification_pay2_other: notpay2oth, notification_pi_pd_other: notpipdoth
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.departments = response.data.departments
      }).catch(error => {console.log(error);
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
        document.getElementById('form-modal-upd-dep').reset();
        modal.hide();
        this.loading = false;
      });
      window.scrollTo(0, 400);
    },
    delDep(e) {
      e.preventDefault();
      this.loading = true;
      var modal = bootstrap.Modal.getInstance(document.getElementById('modal-del-dep'));
      var depid = document.getElementById('del_depid').value;
      axios.post(this.baseurl+'/dep-delete.php', {
        crossDomain: true,
        depid: depid,
        headers: {
          'Content-Type': 'application/json'
        }
      }).then(response => {
        this.screenmsg = response.data.message,
        this.screenmsgtype = "success",
        this.screenmsgicon = this.successicon,
        this.listData = response.data.dataList,
        this.departments = response.data.departments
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
    }
  }
};
</script>

<style scoped>
/* Add component-specific styles here */
</style>
