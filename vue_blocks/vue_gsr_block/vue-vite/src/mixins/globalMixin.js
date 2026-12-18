import axios from 'axios';
export var globalMixin = {
  watch: {
    pageSize(){
      this.currentPage = 1;
      if(this.serverSidePagination){
        this.reloadCurrentPage();
      } else {
        this.updateClientPagination();
      }
    },
    totalPages(newTotalPages) {
      if (newTotalPages === 0) {
        this.currentPage = 1;
      } else if (this.currentPage > newTotalPages) {
        this.currentPage = newTotalPages;
      }
    },
    listData() {
      if(!this.serverSidePagination){
        this.updateClientPagination();
      }
    }
  },
  data: function() {
    return {
      message: "",
      screenmsg: "",
      screenmsgtype: "",
      screenmsgicon: "",
      erroricon: "far fa-times-circle fa-2x alert--error-icon",
      successicon: "far fa-check-circle fa-2x alert--success-icon",
      hidebody: false,
      success: null,
      code: null,
      specific:  false,
      allListData: [],
      listData: [],
      currentOriginalListData: [],
      metaData: [],
      pendingTab:  false,
      departments: [],
      quarter_dates: [],
      defaultEmails: [],
      selectedRecord: {},
      initialState: {},
      selectedFunding: [],
      searchValue: '',
      selectedpis: [],
      otherAdditionalFunding: 0,
      otherAdditionalFundingText: '',
      approvedAM: 0,
      approvedAdvising: 0,
      approvedPI: false,
      inherit: false,
      viewernot: false,
      loading: true,
      //pagination and search
      currentPage: 1,
      pageSize: 25,
      totalPages: 0,
      totalRecords: 0,
      currentSection: '',
      searchTimer: null,
      suppressSearchReload: false,
      //sorting
      currentSortColumn: 'created',
      sortAscending: false,
      //application history
      selectedHistory: [],
      historyLoading: false,
      historyError: '',
      //PI hiring history
      piHiring: [],
      piHiringLoading: false,
      piHiringError: '',
      isDev: window.location.hostname !== 'gsr.caes.ucdavis.edu'
    }
  },

  methods: {
    getDataList: function(url, type, section=null, retryCount=0){
      this.loading = true;
      const requestedSection = this.hasAdvancedSearchFilters ? 'all' : section;
      return axios.post(url, {
        readToken: this.readToken,
        page: this.currentPage,
        pageSize: Number(this.pageSize),
        section: requestedSection,
        sn: this.$route.query.sn || null,
        searchGsr: this.searchTextGsr || '',
        searchPi: this.searchTextPi || '',
        searchStatus: this.searchStatus || '',
        searchDepartment: this.searchDepartment || '',
        quickAppType: this.quickAppType || '',
        advancedSearch: {
          ...this.advancedSearch
        },
        sortColumn: this.currentSortColumn,
        sortDirection: this.sortAscending ? 'asc' : 'desc'
      }).then(response => { console.log(response);
        if(type === 'data'){
          const pagination = response.data.pagination || {};
          this.totalRecords = Number(pagination.totalRecords) || 0;
          this.totalPages = Number(pagination.totalPages) || 0;
          this.currentPage = Number(pagination.currentPage) || 1;

          this.allListData = Array.isArray(response.data.data) ? response.data.data : [];
          this.listData = [...this.allListData];
          this.metaData = response.data.metadata;
          this.departments = response.data.departments || [];
          this.quarter_dates = response.data.quarter_dates || [];
          let id = false;
          if(this.$route.query.sn){
            id = this.$route.query.sn
          }
          if(id){
            this.currentOriginalListData = this.listData;
            this.filterObjectByKeyValue("sn", id);
          } else {
            if(this.curlRole !== 'submitter'){
              if (section === 'pending') {
                this.pendingTab = true;
              } else {
                this.pendingTab = false;
              }
              this.screenmsg = '';
            }
            this.currentOriginalListData = this.listData;
            //this.clearSearch();
          }
        } else if(type === 'users'){
          this.listData = Array.isArray(response.data.users) ? response.data.users : [];
          this.$nextTick(() => {
            this.updateClientPagination();
          });
          this.departments = response.data.departments || [];
          this.listData.sort(this.sortFname);
        } else {
          this.listData = response.data.dataList;
          if(response.data.departments){
            this.departments = response.data.departments
          }
          if(response.data.emailList){
            this.defaultEmails = response.data.emailList
          }
          this.quarter_dates = response.data.quarter_dates || [];
        }
        this.message = response.data.message,
        this.success = response.data.success,
        this.code = response.data.code
      }).catch(error => {
          if(type === 'data' && error.response?.status === 409 && retryCount < 3){
            setTimeout(() => {
              this.getDataList(url, type, section, retryCount + 1);
            }, 2000);
            return;
          }
          const status = error.response?.status;
          if([400, 401, 403, 404].includes(status)){
            this.screenmsg = error.response?.data?.message || 'There was a problem loading the data.';
            this.screenmsgtype = "error",
            this.screenmsgicon = this.erroricon,
            this.code = status,
            this.hidebody = true
          } else {
            this.screenmsg = 'Unable to connect to the server.';
            this.screenmsgtype = 'error';
            this.screenmsgicon = this.erroricon;
            this.hidebody = true
          }
      }).finally(() => {
        this.loading = false;
      })
    },
    getHistoryData: function (url, sn, type) {
      this.historyLoading = true;
      this.historyError = '';
      return axios.post(url, {
        readToken: this.readToken,
        sn: sn,
        app_type: type
      }).then(response => {
        this.selectedHistory = response.data.log || [];
      }).catch(error => {
        this.selectedHistory = [];
        this.historyError = 'Unable to load the history for this record.';
      }).finally(() => {
        this.historyLoading = false;
      });
    },
    getPiHiringData: function(url, piEmail, depid) {
      this.piHiringLoading = true;
      this.piHiringError = '';
      this.piHiring = [];
      return axios.post(url, {
        readToken: this.readToken,
        pi_email: piEmail,
        depid: depid
      }).then(response => {
        this.piHiring = response.data.pi_hiring?.data || [];
      }).catch(error => {
        this.piHiring = [];
        this.piHiringError = error.response?.data?.message || 'Unable to load hiring history for this supervisor.';
      }).finally(() => {
        this.piHiringLoading = false;
      });
    },
    sortFname: function(a, b){
      if(a['firstname'] === b['firstname']){
        return 0;
      } else {
        return (a['firstname'] < b['firstname']) ? -1 : 1;
      }
    },
    convertDateFormat(dateString, type, time=false) {
      if(!dateString){
        return '';
      }
      if(type == 'date'){
        const dateParts = dateString.split('-');
        if (dateParts.length === 3) {
          const year = dateParts[0];
          const month = dateParts[1];
          const day = dateParts[2];
          return `${month}/${day}/${year}`;
        } else {
          return 'Invalid date format';
        }
      } else if(type == 'datetime'){
        const [datePart, timePart] = dateString.split(' ');
        if(!datePart || !timePart){
          return 'Invalid date format';
        }
        const dateParts = datePart.split('-');
        const [hours, minutes, seconds] = timePart.split(':');
        if (dateParts.length === 3 && hours && minutes && seconds) {
          const year = dateParts[0];
          const month = dateParts[1];
          const day = dateParts[2];
          let hour = parseInt(hours, 10);
          const ampm = hour >= 12 ? 'PM' : 'AM';
          hour = hour % 12;
          hour = hour ? hour : 12;
          if(time){
            return `${month}/${day}/${year} | ${hour.toString().padStart(2, '0')}:${minutes}:${seconds} ${ampm}`;
          } else {
            return `${month}/${day}/${year}`;
          }
        } else {
          return 'Invalid date format';
        }
      }
      return '';
    },
    filterObjectByKeyValue(key, value){
      if(!Array.isArray(this.listData)){
        this.listData = [];
        return;
      }
      if(value !== 'pending'){
        this.listData = this.listData.filter(obj => {
          return obj && obj[key] === value;
        });
      } else{
        this.listData = this.listData.filter(obj => {
          return obj && (
            obj[key] === value ||
            obj.status === 'reviewed' ||
            obj.status === 'pi_approved'
          );
        });
      }
    },
    selectRecord: function(row){
      this.selectedRecord = { ...row };
      this.selectedHistory = [];
      this.historyError = '';
      if(this.selectedRecord.additional_funding){
        this.selectedFunding = this.selectedRecord.additional_funding.split(',').map(item => item.trim());
        const predefinedOptions = ['None', 'External Fellowship', 'Internal Fellowship', 'TAship'];
        const otherOptions = this.selectedFunding.filter(item => !predefinedOptions.includes(item));
        if(otherOptions.length > 0){
          this.otherAdditionalFunding = 1;
          this.otherAdditionalFundingText = otherOptions.join(', ');
        }
      }
      //get history
      if(this.selectedRecord.sn && this.selectedRecord.app_type){
        var url = this.baseurl+'/data-history-get.php';
        this.getHistoryData(url, this.selectedRecord.sn, this.selectedRecord.app_type);
      }


      if(this.selectedRecord.approved_am){
        this.approvedAM = 1
      }
      if(this.selectedRecord.approved_advising){
        this.approvedAdvising = 1
      }
      this.approvedPI = Number(this.selectedRecord?.approved_pi) === 1;
    },
    selectPiRecord: function(row) {
      this.selectedRecord = { ...row };
      this.piHiring = [];
      this.piHiringError = '';
      if(this.selectedRecord.pi_email && this.selectedRecord.depid){
        const url = this.baseurl + '/data-pi-hiring.php';
        this.getPiHiringData(url, this.selectedRecord.pi_email, this.selectedRecord.depid);
      }
    },
    selectOtherRecord(row){
      this.selectedRecord = { ...row };
    },
    unsetSelectedRecord: function(){
      this.selectedFunding = [];
      this.selectedRecord = {};
      this.selectedHistory = [];
      this.historyError = '';
      this.otherAdditionalFunding = 0;
      this.otherAdditionalFundingText = '';
      this.approvedAM = 0;
      this.approvedAdvising = 0;
      this.approvedPI = false;
      this.piHiring = [];
      this.piHiringError = '';
      this.piHiringLoading = false;
    },
    updateField(fieldName, event) {
      this.selectedRecord[fieldName] = event.target.value;
    },
    updateMultipleValueField(fieldName, index, event, delimiter = ';') {
      const valuesArray = this.selectedRecord[fieldName].split(delimiter);
      valuesArray[index] = event.target.value;
      this.selectedRecord[fieldName] = valuesArray.join(delimiter);
    },
    statusAnalyzer(status, sent=0, piapproved=0, change_request=0){
      if(status == 'new'){
        return 'Pending AM Review';
      } else if(status == 'reviewed'){
        if(sent == 0 && change_request == 0){
          return 'Pending Advising Review';
        } else if(sent == 1 && change_request == 0){
          return 'Waiting PI Review';
        } else if(sent == 0 && change_request == 1){
          return 'PI Requested Change';
        }
      } else if(status == 'pi_approved'){
        return 'PI Approved - Waiting DocuSign Initiation';
      } else if(status == 'pending'){
        return 'Pending Signature';
      } else if(status == 'completed'){
        return 'Completed';
      } else if(status == 'rejected'){
        return 'Rejected';
      }
    },
    statusAnalyzerOther(status){
      if(status == 'new'){
        return 'Pending Advising Review';
      } else if(status == 'reviewed'){
        return 'Waiting DocuSign Initiation';
      } else if(status == 'pending'){
        return 'Pending Signature';
      } else if(status == 'completed'){
        return 'Completed';
      } else if(status == 'rejected'){
        return 'Rejected';
      }
    },
    matchesSearch(fieldValue, searchText) {
      return fieldValue.toLowerCase().includes(searchText.toLowerCase());
    },
    authenticate(){
      const w = 600;
      const h = 800;
      const frontendOrigin = window.location.origin;
      const url = this.baseurl + '/auth.php?origin=' + encodeURIComponent(frontendOrigin);
      const LeftPosition = screen.width ? (screen.width - w) / 2 : 0;
      const TopPosition = screen.height ? (screen.height - h) / 2 : 0;
      const settings = 'height=' + h + ',width=' + w + ',top=' + TopPosition + ',left=' + LeftPosition + ',scrollbars=yes,resizable';
      const popupWindow = window.open(url, 'CAS - Central Authentication Service', settings);

      const messageHandler = async (event) => {
        const backendOrigin = new URL(this.baseurl).origin;
        if(event.origin !== backendOrigin){
          return;
        }
        if(event.source !== popupWindow){
          return;
        }
        if(event.data === 'Authenticated.'){
          window.removeEventListener('message', messageHandler);
          if(popupWindow){
            popupWindow.close();
          }
          const result = await this.$store.dispatch(
            'fetchUserData'
          );
          if(result?.authenticated === true){
            //window.location.reload();
            return;
          } else {
              console.error('CAS succeeded but backend session was not available.');
          }
        }
      };
      window.addEventListener('message', messageHandler);
    },
    goToPage: function (page){
      const requestedPage = Number(page);
      if(requestedPage < 1 || requestedPage > this.totalPages || requestedPage === this.currentPage){
        return;
      }
      this.currentPage = requestedPage;
      if(this.serverSidePagination){
        this.reloadCurrentPage();
      }
    },
    nextPage() {
      if(this.currentPage >= this.totalPages){
        return;
      }
      this.currentPage++;
      if(this.serverSidePagination){
        this.reloadCurrentPage();
      }
    },
    prevPage() {
      if(this.currentPage <= 1){
        return;
      }
      this.currentPage--;
      if(this.serverSidePagination){
        this.reloadCurrentPage();
      }
    },
    firstPage() {
      if(this.currentPage === 1){
        return;
      }
      this.currentPage = 1;
      if(this.serverSidePagination){
        this.reloadCurrentPage();
      }
    },
    lastPage() {
      if(this.totalPages === 0 || this.currentPage === this.totalPages){
        return;
      }
      this.currentPage = this.totalPages;
      if(this.serverSidePagination){
        this.reloadCurrentPage();
      }
    },
    async reloadCurrentPage() {
      await this.getDataList(this.baseurl + '/data-get.php', 'data', this.currentSection);
      await this.$nextTick();
      if(this.currentSection === 'pending'){
        this.initializePopovers();
      }
    },
    updateClientPagination() {
      const totalRecords = Number(this.fullLength || 0);
      const pageSize = Number(this.pageSize || 25);
      this.totalRecords = totalRecords;
      this.totalPages = totalRecords > 0 ? Math.ceil(totalRecords / pageSize) : 0;
      if(this.totalPages === 0){
        this.currentPage = 1;
      } else if(this.currentPage > this.totalPages){
        this.currentPage = this.totalPages;
      }
    },
    resetClientPagination() {
      this.currentPage = 1;
      this.$nextTick(() => {
        this.updateClientPagination();
      });
    },
    reloadSearch: function() {
      clearTimeout(this.searchTimer);
      this.searchTimer =
        setTimeout(() => {
          this.currentPage = 1;
          this.reloadCurrentPage();
        }, 400);
    },
    sortData(column) {
      if(this.currentSortColumn === column){
        this.sortAscending = !this.sortAscending;
      } else {
        this.currentSortColumn = column;
        this.sortAscending = true;
      }
      if(this.serverSidePagination){
        this.currentPage = 1;
        this.reloadCurrentPage();
        return;
      }
      this.listData.sort((a, b) => {
        let valA = a[column];
        let valB = b[column];
        if(valA === null && valB === null) return 0;
        if(valA === null) return this.sortAscending ? 1 : -1;
        if(valB === null) return this.sortAscending ? -1 : 1;
        const columnName = column.toLowerCase();

        if(columnName.includes('date') || columnName === 'created' || columnName === 'changed' ){
          valA = valA ? new Date(valA) : null;
          valB = valB ? new Date(valB) : null;
        }
        if(typeof valA === 'string'){
          valA = valA.toLowerCase();
        }
        if(typeof valB === 'string'){
          valB = valB.toLowerCase();
        }
        if(valA < valB){
          return this.sortAscending ? -1 : 1;
        }
        if(valA > valB){
          return this.sortAscending ? 1 : -1;
        }
        return 0;
      });
    },
  },
  computed: {
    fullLength(){
      return Array.isArray(this.listData)
        ? this.listData.length
        : 0;
    },
    filteredData(){
      return this.listData;
    },
    filteredListData() {
      return Array.isArray(this.listData) ? this.listData : [];
    },
    visiblePages(){
      const pages = [];
      const total = this.totalPages;
      const current = this.currentPage;
      const pageWindow = 2;
      if(total <= 0){
        return pages;
      }
      if(total <= 7){
        for(let page = 1; page <= total; page++){
          pages.push(page);
        }
        return pages;
      }
      pages.push(1);
      let startPage = Math.max(2, current - pageWindow);
      let endPage = Math.min(total - 1, current + pageWindow);

      if(current <= 4){
        startPage = 2;
        endPage = 5;
      }
      if(current >= total - 3){
        startPage = total - 4;
        endPage = total - 1;
      }

      if(startPage > 2){
        pages.push('start-ellipsis');
      }
      for(let page = startPage; page <= endPage; page++){
        pages.push(page);
      }
      if(endPage < total - 1){
        pages.push('end-ellipsis');
      }
      pages.push(total);
      return pages;
    },
    startRecord() {
      if(this.totalRecords === 0 || this.listData.length === 0){
        return 0;
      }
      return ((this.currentPage - 1) * Number(this.pageSize)) + 1;
    },
    endRecord() {
      if(this.totalRecords === 0 || this.listData.length === 0){
        return 0;
      }
      return Math.min(
        this.currentPage *
          Number(this.pageSize),
        this.totalRecords
      );
    },
    hasActiveFilters() {
      return !!(
        this.searchTextGsr ||
        this.searchTextPi ||
        this.searchStatus ||
        this.searchDepartment ||
        this.quickAppType
      );
    },
    inheritSettings: {
      get() {
        return this.selectedRecord.inherit_settings === '1';
      },
      set(value) {
        this.selectedRecord.inherit_settings = value ? '1' : '0';
      }
    },
    viewerNotification: {
      get() {
        return this.selectedRecord.notification_view === '1';
      },
      set(value) {
        this.selectedRecord.notification_view = value ? '1' : '0';
      }
    },
    curlRole() {
      return this.$store.state.curlRole;
    },
    curlName() {
      return this.$store.state.curlName;
    },
    curlTeam() {
      return this.$store.state.curlTeam;
    },
    curlDep() {
      return this.$store.state.curlDep;
    },
    curlDev() {
      return this.$store.state.curlDev;
    },
    authText() {
      return this.$store.state.authText;
    },
    authenticated() {
      return this.$store.state.authenticated;
    },
    accessLevels() {
      return {
        level0s: this.$store.state.accesslevel0s,
        level0r: this.$store.state.accesslevel0r,
        level0: this.$store.state.accesslevel0,
        level1: this.$store.state.accesslevel1,
        level2: this.$store.state.accesslevel2
      };
    },
    viewermode() {
      return this.$store.state.viewermode;
    },
    username() {
      return this.$store.state.username;
    },
    readToken() {
      return this.$store.state.readToken;
    },
    baseurl() {
      return this.$store.state.baseurl;
    }
  }
}