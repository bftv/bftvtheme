<template>
  <div class="container-fluid">
    <the-navigation></the-navigation>
    <div v-if="loading" id="loading" class="mt-3">
      <div class="spinner-border text-secondary loader" role="status">
        <span class="sr-only">Loading...</span>
      </div>
    </div>
    <div v-if="curlRole !== 'anonymous'">
      <div v-if="screenmsg" class="mt-5">
        <div :class="'alert alert--'+screenmsgtype">
          <i :class="screenmsgicon"></i> {{ screenmsg }} <span v-if="code == 401">Please <a href="/gsr-mgmt">click here</a> to refresh the page.</span><span v-if="screenmsgtype == 'error'">If the problem persists, please contact <a href="mailto:bftvtech@ucdavis.edu">bftvtech@ucdavis.edu</a>.</span>
        </div>
      </div>
      <div v-if="!hidebody" class="mt-3">
        <div class="row">
          <div v-if="!authenticated && !viewermode" class="col-md-12 mb-3">
            <div class="alert alert--error">
              <i class="far fa-times-circle fa-2x alert--error-icon"></i> Your changes will not be saved as you are not authenticated to the server. <a href="#" @click="authenticate()">Click here</a> to authenticate.
            </div>
          </div>
          <AdvancedSearch
            :model-value="advancedSearch"
            :departments="departments"
            :quarter_dates="quarter_dates"
            @search="searchAp"
            @reset="clearSearch"
          />
          <div class="col-md-12">
            <div v-if="hasApplicants && pendingTab && !search" class="alert alert--warning">
              <i class="fa-regular fa-clock fa-2x alert--error-icon"></i> <span class="text-muted"><small>There is an up to <strong>20-minute delay</strong> with the status updates. This results in not showing status updates for the newly created DocuSign applications.</small></span><br/><span class="fs-6">Last updated: {{ metaData.lastupdated }}</span>
            </div>
            <div v-if="search" class="alert alert--info">
              <small><strong>{{ totalRecords }} {{ totalRecords === 1 ? 'row' : 'rows' }}</strong> returned.</small>
            </div>
            <div v-if="hasApplicants || hasActiveFilters" class='table-responsive mt-2'>
              <div class="d-flex justify-content-between align-items-center">
                <div>
                  <small v-if="totalRecords > 0">Showing {{ startRecord.toLocaleString() }}–{{ endRecord.toLocaleString() }} of {{ totalRecords.toLocaleString() }} records</small>
                  <span v-if="curlDep === 'BFTV Admin' || curlDep === 'Test Department'" class="ms-3">
                    <small class="me-1">Quick Filter:</small>
                    <template v-for="(type, index) in applicationTypes" :key="type.value">
                      <span v-if="index > 0"> | </span>
                      <button type="button" class="btn btn-sm btn-link btn-resend" :class="{ 'fw-bold text-decoration-underline': quickAppType === type.value }" @click="setQuickAppType(type.value)">
                        {{ type.label }}
                      </button>
                    </template>
                  </span>
                </div>
                <div class="text-end">
                  <button v-if="hasAnySearch" class="btn btn-sm btn-link btn-resend" title="Exports current view to CSV." @click="exportToCSV(false)">Export Filtered Data to CSV</button>
                  <button v-if="!hasAnySearch" class="btn btn-sm btn-link btn-resend" title="Exports all records to CSV." @click="exportToCSV(true)">Export All Data to CSV</button>
                  <span style="font-size: 0.75rem;">
                    &nbsp;|&nbsp;Records Per Page
                    <select id="parent_search" class="fs-6 rpp" v-model="pageSize">
                      <option value="10">10</option>
                      <option value="25">25</option>
                      <option value="50">50</option>
                      <option value="100">100</option>
                      <option value="250">250</option>
                      <option value="500">500</option>
                    </select>
                  </span>
                </div>
              </div>
              <table class='table table-bordered table-hover table-striped'>
                <thead class='thead-light'>
                  <tr>
                    <th @click="sortData('sn')" class="sortable">
                      #
                      <span v-if="currentSortColumn === 'sn'">
                        <span v-if="sortAscending">&#9650;</span>
                        <span v-else>&#9660;</span>
                      </span>
                    </th>
                    <th @click="sortData('created')" class="sortable">
                      Date
                      <span v-if="currentSortColumn === 'created'">
                        <span v-if="sortAscending">&#9650;</span>
                        <span v-else>&#9660;</span>
                      </span>
                    </th>
                    <th @click="sortData('start_date')" class="sortable">
                      Period / Apptmt Type
                      <span v-if="currentSortColumn === 'start_date'">
                        <span v-if="sortAscending">&#9650;</span>
                        <span v-else>&#9660;</span>
                      </span>
                    </th>
                    <th @click="sortData('gsr_fname')" class="sortable">
                      Applicant
                      <span v-if="currentSortColumn === 'gsr_fname'">
                        <span v-if="sortAscending">&#9650;</span>
                        <span v-else>&#9660;</span>
                      </span>
                    </th>
                    <th @click="sortData('pi_fname')" class="sortable">
                      PI/Supervisor
                      <span v-if="currentSortColumn === 'pi_fname'">
                        <span v-if="sortAscending">&#9650;</span>
                        <span v-else>&#9660;</span>
                      </span>
                    </th>
                    <th v-if="pendingTab" @click="sortData('status_sort')" class="sortable">
                      Status
                      <span v-if="currentSortColumn === 'status_sort'">
                        <span v-if="sortAscending">&#9650;</span>
                        <span v-else>&#9660;</span>
                      </span>
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!specific">
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>
                      <div class="search-input-wrapper">
                        <input type="text" id="gsr_name_search" class="fs-6" v-model="searchTextGsr">
                        <button v-if="searchTextGsr" type="button" class="search-clear-btn" @click="clearGsrSearch()" aria-label="Clear GSR search">×</button>
                      </div>
                    </td>
                    <td>
                      <div class="search-input-wrapper">
                        <input type="text" id="pi_name_search" class="fs-6" v-model="searchTextPi">
                        <button v-if="searchTextPi" type="button" class="search-clear-btn" @click="clearPiSearch()" aria-label="Clear PI search">×</button>
                      </div>
                    </td>
                    <td v-if="pendingTab">
                      <div class="search-input-wrapper">
                        <select id="status_search" class="fs-6" v-model="searchStatus">
                          <option value=""></option>
                          <option value="1">Pending Advising Review</option>
                          <option value="2">Pending PI Review</option>
                          <option value="3">PI Requested Change</option>
                          <option value="4">Waiting DocuSign Initiation</option>
                          <option value="5">Pending Signature</option>
                        </select>
                        <button v-if="searchStatus" type="button" class="search-clear-btn search-clear-btn-select" @click="searchStatus = ''" aria-label="Clear status filter">×</button>
                      </div>
                    </td>
                    <td>&nbsp;</td>
                  </tr>
                  <tr v-if="filteredData.length === 0">
                    <td :colspan="pendingTab ? 7 : 6" class="text-center text-muted">
                      No matching records found.
                    </td>
                  </tr>
                  <tr v-for="applicant in filteredData" :key="applicant.sn" :class="{ 'table-danger': applicant.appointment_overlap && (applicant.status !== 'completed' && applicant.status !== 'rejected') }">
                    <td>{{ applicant.sn }}<br/><span class="text-muted fs-6">{{ applicant.app_type }}</span></td>
                    <td>{{ convertDateFormat(applicant.created, 'datetime') }}</td>
                    <td>{{ convertDateFormat(applicant.start_date, 'date') }} - {{ convertDateFormat(applicant.end_date, 'date') }}<br/><span class="text-muted fs-6">{{ applicant.appt_type }}</span></td>
                    <td>
                      <a href="" @click.prevent="selectRecord(applicant)" data-bs-toggle="modal" data-bs-target="#modalUserInfo">{{ applicant.gsr_fname }} {{ applicant.gsr_lname }}</a>
                      <span v-if="applicant.appointment_overlap && (applicant.status !== 'completed' && applicant.status !== 'rejected')" class="ms-1 text-muted fs-6">
                        <i class="fa-solid fa-circle-info" title="Applicant has an overlapping current/pending appointment. Please check the 'Applicant Hiring History' section."></i>
                      </span>
                    </td>
                    <td>
                      <a href="" @click.prevent="selectPiRecord(applicant)" data-bs-toggle="modal" data-bs-target="#modalPiInfo">{{ applicant.pi_fname }} {{ applicant.pi_lname }}</a>
                      <br/><span class="text-muted fs-6">{{ applicant.department }} <span v-if="applicant.abbr">({{ applicant.abbr }})</span></span>
                    </td>
                    <td v-if="pendingTab" class="text-muted fs-6">
                      {{ statusAnalyzer(applicant.status, applicant.sent_preview, applicant.approved_pi, applicant.change_request) }}
                      <span v-if="applicant.status == 'pending' && applicant.signers.signers !== 'NR'">
                        <a tabindex="0" role="button" data-bs-toggle="popover" data-bs-trigger='focus' data-bs-html="true" :data-bs-content="popoverContent(applicant.signers)">
                          <i class="fa-solid fa-circle-info"></i>
                        </a>
                      </span>
                      <div v-if="applicant.status == 'pending'">
                        <span v-if="applicant.signers.signers == 'NR'">Status not received yet.</span>
                        <span v-else>
                          <span v-for="signer in applicant.signers">
                            <span v-if="signer.status == 'sent' || signer.status == 'delivered'">
                              <a :href="'mailto:'+signer.email">{{ signer.name }}</a><span v-if="signer.currentresend == 1 && isGreaterThan24Hours(applicant.sent_pdate)" class="text-muted"> | <button class="btn btn-sm btn-link btn-resend" @click="resendDS(applicant.sn)" title="Resend DocuSign to the pending recepient."><i class="fa-solid fa-paper-plane"></i></button></span>
                              <span class="status_date">{{ signer.date }}</span>
                            </span>
                            <span v-if="signer.status == 'declined'">
                              <a :href="'mailto:'+signer.email">{{ signer.name }}</a> - <span class="text-uppercase fw-bold">DECLINED</span><br/>
                              <span class="status_date">{{ signer.date }}</span>
                            </span>
                          </span>
                        </span>
                      </div>
                      <div v-if="applicant.status == 'reviewed' && applicant.sent_preview == 1 && applicant.change_request == 0">
                        <span class="popper-text">{{ convertDateFormat(applicant.sent_pdate, 'datetime', true) }}</span><span v-if="isGreaterThan24Hours(applicant.sent_pdate)"> | <button class="btn btn-sm btn-link btn-resend" @click="resendPI(applicant.sn)" title="Resend offer letter preview to the PI."><i class="fa-solid fa-paper-plane"></i></button></span>
                      </div>
                    </td>
                    <td>
                      <a v-if="applicant.app_type === 'GSR'" href="" @click.prevent="selectRecord(applicant)" data-bs-toggle="modal" data-bs-target="#modal-gsr-applicant" title="View record">
                        <i class="fa-solid fa-pen-to-square"></i>
                      </a>
                      <a v-if="applicant.app_type !== 'GSR'" href="" @click.prevent="selectRecord(applicant)" data-bs-toggle="modal" data-bs-target="#modal-teaching-applicant" title="View record">
                        <i class="fa-solid fa-pen-to-square"></i>
                      </a>
                      <span v-if="applicant.status !== 'completed' && applicant.status !== 'rejected' && !viewermode"> |
                        <a data-bs-toggle="modal" href="" @click.prevent="selectRecord(applicant)" data-bs-target="#modalAddNote">
                          <i class="fa-solid fa-square-plus" title="Add a note."></i>
                        </a>
                      </span>
                      <span v-if="statusChecker(applicant.status) === 'rejectable' && !viewermode"> |
                        <a data-bs-toggle="modal" href="" @click.prevent="selectRecord(applicant)" data-bs-target="#modalRejectApp">
                          <i class="fa-solid fa-circle-xmark" title="Reject this application."></i>
                        </a>
                      </span>
                      <span v-if="statusChecker(applicant.status) === 'voidable' && !viewermode"> |
                        <a data-bs-toggle="modal" href="" @click.prevent="selectRecord(applicant)" data-bs-target="#modalVoidApp">
                          <i class="fa-solid fa-ban" title="Cancel DocuSign for this application."></i>
                        </a> |
                        <a data-bs-toggle="modal" href="" @click.prevent="selectRecord(applicant)" data-bs-target="#modalCompApp">
                          <i class="fa-solid fa-circle-check" title="Manually mark application complete."></i>
                        </a>
                      </span>
                      <span v-if="applicant.status == 'completed' && !viewermode"> |
                        <a :href="linkGenerator(applicant)" target="_blank">
                          <i class="fa-solid fa-rotate-right" title="Resubmit/extend this application."></i>
                        </a>
                      </span>
                      <span v-if="applicant.status == 'completed' && applicant.offerletterfile == true"> |
                        <a :href="baseurl+'/downloads/'+applicant.envelope_id+'.pdf'" target="_blank">
                          <i class="fa-solid fa-file-pdf" title="Download the completed offer letter."></i>
                        </a>
                      </span>
                      <span v-if="applicant.status == 'completed' && applicant.consentfile == true"> |
                        <a :href="baseurl+'/downloads/'+applicant.envelope_id+'-Auth.pdf'" target="_blank">
                          <i class="fa-solid fa-file-signature" title="Download the authorization consent form."></i>
                        </a>
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <PaginationControls
                :current-page="currentPage"
                :total-pages="totalPages"
                :visible-pages="visiblePages"
                :start-record="startRecord"
                :end-record="endRecord"
                :total-records="totalRecords"
                @go-to-page="goToPage"
                @first-page="firstPage"
                @previous-page="prevPage"
                @next-page="nextPage"
                @last-page="lastPage"
              />
            </div>
            <div v-else>
              <div class="alert alert--info">There is currently no record in this section.</div>
            </div>
          </div>
        </div>
      </div>
      <ApplicationActionModals
        :selected-record="selectedRecord"
        :convert-date-format="convertDateFormat"
        :status-analyzer="statusAnalyzer"
        :status-analyzer-other="statusAnalyzerOther"
        :pi-hiring="piHiring"
        :pi-hiring-loading="piHiringLoading"
        :pi-hiring-error="piHiringError"
        @add-note="addNoteApp"
        @reject="rejectApp"
        @void="voidApp"
        @complete="compApp"
        @close="unsetSelectedRecord"
      />
      <GsrUpdateModal
        :selected-record="selectedRecord"
        :departments="departments"
        :access-levels="accessLevels"
        :curl-role="curlRole"
        :curl-team="curlTeam"
        :viewer-mode="viewermode"
        :baseurl="baseurl"
        :selected-history="selectedHistory"
        :history-loading="historyLoading"
        :history-error="historyError"
        :convert-date-format="convertDateFormat"
        :status-analyzer="statusAnalyzer"
        :status-analyzer-other="statusAnalyzerOther"
        @save="updateApplicant"
        @close="unsetSelectedRecord"
      />
      <TeachingUpdateModal
        :selected-record="selectedRecord"
        :departments="departments"
        :quarter_dates="quarter_dates"
        :access-levels="accessLevels"
        :curl-role="curlRole"
        :curl-team="curlTeam"
        :viewer-mode="viewermode"
        :baseurl="baseurl"
        :selected-history="selectedHistory"
        :history-loading="historyLoading"
        :history-error="historyError"
        :convert-date-format="convertDateFormat"
        :status-analyzer="statusAnalyzer"
        :status-analyzer-other="statusAnalyzerOther"
        @save="updateTeachingApplicant"
        @close="unsetSelectedRecord"
      />
    </div>
    <div v-else class="mt-5">
      <div class="alert alert--error">
        <i class="far fa-times-circle fa-2x alert--error-icon"></i> You are not authorized to view this page.
      </div>
    </div>
  </div>
</template>

<script>
  import axios from 'axios';
  import PaginationControls from './PaginationControls.vue';
  import AdvancedSearch from './AdvancedSearch.vue';
  import ApplicationActionModals from './modals/ApplicationActionModals.vue';
  import GsrUpdateModal from './modals/GsrUpdateModal.vue';
  import TeachingUpdateModal from './modals/TeachingUpdateModal.vue';
  import { globalMixin } from '../mixins/globalMixin.js';
  export default {
    components: {
      PaginationControls,
      AdvancedSearch,
      ApplicationActionModals,
      GsrUpdateModal,
      TeachingUpdateModal
    },
    mixins: [globalMixin],
    name: 'Apps',
    watch: {
      searchTextGsr() {
        if(!this.suppressSearchReload){
          this.reloadSearch();
        }
      },
      searchTextPi() {
        if(!this.suppressSearchReload){
          this.reloadSearch();
        }
      },
      searchStatus() {
        if(!this.suppressSearchReload){
          this.reloadSearch();
        }
      },
    },
    data() {
      return {
        searchTextGsr: '',
        searchTextPi: '',
        searchStatus: '',
        searchDepartment: '',
        quickAppType: '',
        search: false,
        serverSidePagination: true,
        advancedSearch: {
          sn: '',
          appType: '',
          studentStatus: '',
          status: '',
          piName: '',
          piEmail: '',
          gsrName: '',
          gsrEmail: '',
          department: '',
          hiringQuarter: '',
          appointmentTerm: '',
          appointmentType: '',
          startDateOperator: 'on',
          startDate: '',
          endDateOperator: 'on',
          endDate: '',
          fte: '',
          step: '',
          account: '',
          gradGroup: '',
          courseName: '',
          courseNumber: '',
          trainingGrant: '',
          additionalFunding: '',
          salary: '',
          pepStatus: ''
        },
        applicationTypes: [
          { value: '', label: 'All' },
          { value: 'GSR', label: 'GSR' },
          { value: 'TA', label: 'TA' },
          { value: 'Reader', label: 'Reader' },
          { value: 'AI', label: 'Associate Instructor' }
        ],
        routeWatcher: null,
      }
    },
    mounted: function(){
      this.routeWatcher = Vue.watch(
        () => this.$route.fullPath,
        () => {
          if (this.$store.state.username) {
            this.processRouteChange(this.$route);
          }
        },
        { immediate: true }
      );
      this.userNameWatcher = Vue.watch(
        () => this.$store.state.username,
        (newUserName) => {
          if (newUserName) {
            this.processRouteChange(this.$route);
          }
        }
      );
    },
    beforeUnmount() {
      if (this.routeWatcher) {
        this.routeWatcher(); // This stops the watcher
      }
      if (this.userNameWatcher) {
        this.userNameWatcher(); // This stops the watcher
      }
    },
    methods: {
      async processRouteChange(to) {
        const routeContext = this.getRouteSection(to);
        if(!routeContext){
          return;
        }
        if(this.currentSection !== routeContext.section){
          this.suppressSearchReload = true;
          clearTimeout(this.searchTimer);
          this.searchTextGsr = '';
          this.searchTextPi = '';
          this.searchStatus = '';
          this.searchDepartment = '';
          this.quickAppType = '';
          this.resetAdvancedSearch();
          this.suppressSearchReload = false;
        }
        await this.reloadCurrentSection({
          resetPage: true
        });
      },
      getRouteSection(route = this.$route) {
        const routeMap = {
          'pen-apps': {
            section: 'pending',
            specific: false
          },
          'new-apps': {
            section: 'new',
            specific: false
          },
          'rej-apps': {
            section: 'rejected',
            specific: false
          },
          'com-apps': {
            section: 'completed',
            specific: false
          },
          'my-apps': {
            section: 'all',
            specific: false
          },
          'GsrMgmtFiltered': {
            section: 'specific',
            specific: true
          }
        };
        return routeMap[route?.name] || null;
      },
      async reloadCurrentSection({
        resetPage = false,
        initializePendingPopovers = true
      } = {}) {
        const routeContext = this.getRouteSection(this.$route);
        if(!routeContext){
          return false;
        }
        const {section, specific} = routeContext;
        this.specific = specific;
        this.currentSection = section;
        if(resetPage){
          this.currentPage = 1;
        }
        await this.getDataList(
          this.baseurl + '/data-get.php',
          'data',
          section
        );
        const latestContext = this.getRouteSection(this.$route);
        if(!latestContext || latestContext.section !== section){
          return false;
        }
        if(initializePendingPopovers && section === 'pending'        ){
          await this.$nextTick();
          const currentContext = this.getRouteSection(this.$route);
          if(currentContext?.section === 'pending'){
            this.initializePopovers();
          }
        }
        return true;
      },
      initializePopovers() {
        const popoverTriggerList = document.querySelectorAll('[data-bs-toggle="popover"]');
        popoverTriggerList.forEach(element => {
          const existingPopover = bootstrap.Popover.getInstance(element);
          if(existingPopover){
            existingPopover.dispose();
          }
          new bootstrap.Popover(element);
        });
      },
      setQuickAppType(appType) {
        if(this.quickAppType === appType){
          return;
        }
        this.quickAppType = appType;
        this.currentPage = 1;
        this.reloadCurrentPage();
      },
      searchAp(filters) {
        this.advancedSearch = {
          ...filters
        };
        this.search = this.hasAdvancedSearchFilters;
        this.currentPage = 1;
        this.reloadCurrentPage();
      },
      clearSearch() {
        this.resetAdvancedSearch();
        this.search = false;
        this.currentPage = 1;
        this.reloadCurrentPage();
      },
      resetAdvancedSearch() {
        this.advancedSearch = {
          sn: '',
          appType: '',
          studentStatus: '',
          status: '',
          piName: '',
          piEmail: '',
          gsrName: '',
          gsrEmail: '',
          department: '',
          hiringQuarter: '',
          appointmentTerm: '',
          appointmentType: '',
          startDateOperator: 'on',
          startDate: '',
          endDateOperator: 'on',
          endDate: '',
          fte: '',
          step: '',
          account: '',
          gradGroup: '',
          courseName: '',
          courseNumber: '',
          trainingGrant: '',
          additionalFunding: '',
          salary: '',
          pepStatus: ''
        };
        this.search = false;
      },
      removeAllBackslashes(inputString) {
        return inputString.replace(/\\/g, "");
      },
      statusChecker: function(status){
        if(status == 'new' || status == 'reviewed' || status == 'pi_approved'){
          return 'rejectable';
        } else if(status == 'pending'){
          return 'voidable';
        } else if(status == 'completed'){
          return 'completed';
        } else if(status == 'rejected'){
          return 'rejected';
        }
      },
      popoverContent(signers) {
        var content = '<ul>';
        for(var i=0; i<signers.length; i++){
          content += '<li class="popper-text"><a href="mailto:'+signers[i]['email']+'">'+signers[i]['name']+'</a> - <span class="text-uppercase fw-bold text-muted">'+signers[i]['status']+'</span><br/><span class="text-muted">'+signers[i]['date']+'</span></li>';
        }
        content += '</ul>';
        return content;
      },
      isGreaterThan24Hours(datetimeString) {
        const givenDateTime = new Date(datetimeString);
        const currentDateTime = new Date();
        const differenceInMilliseconds = currentDateTime - givenDateTime;
        const hoursDifference = differenceInMilliseconds / (1000 * 60 * 60);
        return hoursDifference > 24;
      },
      linkGenerator(app){
        var webform_url = app.gsrform;
        var apptype = app.app_type;
        var pifname = app.pi_fname;
        var pilname = app.pi_lname;
        var pititle = app.pi_title;
        var piemail = app.pi_email;
        var pidep = app.depcode;
        var gsrfname = app.gsr_fname;
        var gsrlname = app.gsr_lname;
        var gsremail = app.gsr_email;
        var worksite = app.worksite;//course location as well
        var appttype = 'Extension';
        var gradgroup = app.grad_group;
        var jobdescription = app.job_description;
        var studentstatus = app.student_status;
        var coursename = app.course_name;
        var coursenumber = app.course_number;
        var secondins = app.has_second_ins;
        var secondinsname = app.second_ins_name;
        var secondinsemail = app.second_ins_email;
        var url = "apptype="+apptype+"&faculty_pi_firstname="+pifname+"&faculty_pi_lastname="+pilname+"&title="+pititle+"&faculty_pi_email="+piemail+"&faculty_pi_department="+pidep+"&first_name="+gsrfname+"&last_name="+gsrlname+"&e_mail_address="+gsremail+"&worksite="+worksite+"&appointment_type="+appttype+"&job_description="+jobdescription+"&grad_group="+gradgroup+"&studentstatus="+studentstatus+"&courselocation="+worksite+"&coursename="+coursename+"&coursenumber="+coursenumber+"&secondins="+secondins+"&secondinsname="+secondinsname+"&secondinsemail="+secondinsemail;
        var finalUrl = webform_url+"?data="+btoa(unescape(encodeURIComponent(url)));
        return finalUrl;
      },
      clearGsrSearch(){
        this.searchTextGsr = '';
      },
      clearPiSearch(){
        this.searchTextPi = '';
      },
      updateApplicant(data) {
        this.loading = true;
        axios.post(this.baseurl + '/data-update.php', {
            crossDomain: true,
            ...data
          },
          {
            headers: {'Content-Type': 'application/json'}
          }
        ).then(async response => {
          const successMessage = response.data.message || 'The application was updated successfully.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage;
          this.screenmsgtype = 'success';
          this.screenmsgicon = this.successicon;
          this.code = response.data.code || 200;
        }).catch(error => {
          this.screenmsg = error.response?.data?.message || error.data?.message || error.message || 'The application could not be updated.';
          this.screenmsgtype = 'error';
          this.screenmsgicon = this.erroricon;
          this.code = error.response?.status || 500;
        }).finally(() => {
          this.unsetSelectedRecord();
          this.loading = false;
        });
        window.scrollTo(0, 150);
      },
      updateTeachingApplicant(data) {
        this.loading = true;
        axios.post(this.baseurl + '/data-update.php', {
            crossDomain: true,
            ...data
          },
          {
            headers: {'Content-Type': 'application/json'}
          }
        ).then(async response => {
          const successMessage = response.data.message || 'The application was updated successfully.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage;
          this.screenmsgtype = 'success';
          this.screenmsgicon = this.successicon;
          this.code = response.data.code || 200;
        }).catch(error => {
          this.screenmsg = error.response?.data?.message || error.data?.message || error.message || 'The application could not be updated.';
          this.screenmsgtype = 'error';
          this.screenmsgicon = this.erroricon;
          this.code = error.response?.status || 500;
        }).finally(() => {
          this.unsetSelectedRecord();
          this.loading = false;
        });
        window.scrollTo(0, 150);
      },
      addNoteApp(data) {
        this.loading = true;
        const modal = bootstrap.Modal.getInstance(document.getElementById('modalAddNote'));
        axios.post(this.baseurl+'/data-add-note.php', {
          crossDomain: true,
          sn: data.sn,
          sid: data.sid,
          note: data.note,
          headers: {'Content-Type': 'application/json'}
        }).then(async response => {
          const successMessage = response.data.message || 'Note was added successfully.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.code = response.data.code || 200;
        }).catch(error => {
          this.screenmsg = error.response?.data?.message || error.data?.message || error.message;
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response?.data.status || error.response?.status || 500;
        }).finally(() => {
          this.unsetSelectedRecord();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      rejectApp(data) {
        this.loading = true;
        const modal = bootstrap.Modal.getInstance(document.getElementById('modalRejectApp'));
        axios.post(this.baseurl+'/data-reject.php', {
          crossDomain: true,
          sn: data.sn,
          sid: data.sid,
          reason: data.reason,
          headers: {'Content-Type': 'application/json'}
        }).then(async response => {
          const successMessage = response.data.message || 'Application was rejected.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.code = response.data.code || 200;
        }).catch(error => {
          this.screenmsg = error.response?.data?.message || error.data?.message || error.message;
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response?.data.status || error.response?.status || 500;
        }).finally(() => {
          this.unsetSelectedRecord();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      voidApp(data) {
        this.loading = true;
        const modal = bootstrap.Modal.getInstance(document.getElementById('modalVoidApp'));
        axios.post(this.baseurl+'/data-void.php', {
          crossDomain: true,
          sn: data.sn,
          sid: data.sid,
          reason: data.reason,
          envid: data.envid,
          restart: data.restart,
          headers: {'Content-Type': 'application/json'}
        }).then(async response => {
          const successMessage = response.data.message || 'Application was voided.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.code = response.data.code || 200;
        }).catch(error => {
          this.screenmsg = error.response?.data?.message || error.data?.message || error.message;
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response?.data.status || error.response?.status || 500;
        }).finally(() => {
          this.unsetSelectedRecord();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      compApp(data) {
        this.loading = true;
        const modal = bootstrap.Modal.getInstance(document.getElementById('modalCompApp'));
        axios.post(this.baseurl+'/data-complete.php', {
          crossDomain: true,
          sn: data.sn,
          sid: data.sid,
          headers: {'Content-Type': 'application/json'}
        }).then(async response => {
          const successMessage = response.data.message || 'Application was marked completed.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.code = response.data.code || 200;
        }).catch(error => {
          this.screenmsg = error.response?.data?.message || error.data?.message || error.message;
          this.screenmsgtype = "error",
          this.screenmsgicon = this.erroricon,
          this.code = error.response?.data.status || error.response?.status || 500;
        }).finally(() => {
          this.unsetSelectedRecord();
          modal.hide();
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      resendDS(id){
        this.loading = true;
        var mode = 'docusign';
        axios.post(this.baseurl+'/app-reminder.php', {
          crossDomain: true,
          sn: id,
          sid: id,
          mode: mode,
          headers: {
            'Content-Type': 'application/json'
          }
        }).then(async response => {
          const successMessage = response.data.message || 'DocuSign reminder resent successfully.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.code = response.data.code || 200;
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
          this.code = error.response.data.status
        }).finally(() => {
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      resendPI(id){
        this.loading = true;
        var mode = 'resend_preview';
        axios.post(this.baseurl+'/data-update.php', {
          crossDomain: true,
          sn: id,
          sid: id,
          mode: mode,
          headers: {
            'Content-Type': 'application/json'
          }
        }).then(async response => {
          const successMessage = response.data.message || 'Offer Letter reminder resent to the PI.';
          await this.reloadCurrentSection({
            resetPage: true
          });
          this.screenmsg = successMessage,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.code = response.data.code || 200;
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
          this.code = error.response.data.status
        }).finally(() => {
          this.loading = false;
        });
        window.scrollTo(0, 400);
      },
      async exportToCSV(all=false) {
        try {
          const requestData = {
            readToken: this.readToken,
            section: !all && this.hasAdvancedSearchFilters ? 'all' : this.currentSection,
            filtered: !all
          };
          if (!all) {
            requestData.searchGsr = this.searchTextGsr || '';
            requestData.searchPi =  this.searchTextPi || '';
            requestData.searchDepartment = this.searchDepartment || '';
            requestData.searchStatus = this.searchStatus || '';
            requestData.quickAppType = this.quickAppType || '';
            requestData.advancedSearch = {
              ...this.advancedSearch
            };
          }
          const response = await axios.post(
            this.baseurl + '/data-export.php',
            requestData,
            {
              responseType: 'blob'
            }
          );

          const contentType = response.headers['content-type'] || '';
          if (contentType.includes('application/json')) {
            const errorText = await response.data.text();
            const errorData = JSON.parse(errorText);
            throw new Error(errorData.message || 'CSV export failed.');
          }
          const blob = new Blob([response.data], {type: 'text/csv;charset=utf-8;'});
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          const today = new Date().toISOString().split('T')[0];
          const exportType = all ? 'All' : 'Filtered';
          let filename = `${today}_GSR_Data_${exportType}_${this.currentSection}.csv`;

          const disposition = response.headers['content-disposition'];
          if (disposition) {
            const filenameMatch = disposition.match(
              /filename="?([^"]+)"?/i
            );
            if (filenameMatch && filenameMatch[1]) {
              filename = filenameMatch[1];
            }
          }

          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        } catch (error) {
          console.error('CSV export failed:', error);
          alert(error.message || 'The CSV export could not be completed.');
        }
      }
    },
    computed: {
      hasApplicants() {
        return Object.keys(this.currentOriginalListData).length > 0;
      },
      filteredListData() {
        const conditions = [];
        if(this.searchTextGsr.length >= 3){
          conditions.push(applicant =>
            this.matchesSearch(applicant.gsr_fname, this.searchTextGsr) || this.matchesSearch(applicant.gsr_lname, this.searchTextGsr)
          );
        }
        if(this.searchTextPi.length >= 3){
          conditions.push(applicant =>
            this.matchesSearch(applicant.pi_fname, this.searchTextPi) || this.matchesSearch(applicant.pi_lname, this.searchTextPi)
          );
        }
        if(conditions.length === 0){
          return this.listData;
        }
        return this.listData.filter(applicant =>
          conditions.every(condition =>
            condition(applicant)
          )
        );
      },
      hasAdvancedSearchFilters(){
        return Object.entries(this.advancedSearch).some(([key, value]) => {
          if(key === 'startDateOperator' || key === 'endDateOperator'){
            return false;
          }
          return String(value ?? '').trim() !== '';
        });
      },
       hasAnySearch() {
        return (
          this.hasAdvancedSearchFilters ||
          !!this.searchTextGsr ||
          !!this.searchTextPi ||
          !!this.searchDepartment ||
          !!this.searchStatus ||
          !!this.quickAppType
        );
      }
    }
  };
</script>

<style scoped>


</style>