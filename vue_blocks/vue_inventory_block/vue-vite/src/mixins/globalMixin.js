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
      success: null,
      code: null,
      listData: [],
      colleges: [],
      departments: [],
      buildings: [],
      labs: [],
      users: [],
      adgroups: [],
      roles: ['SuperAdmin', 'CollegeAdmin', 'CollegeReportAdmin', 'OrgAdmin', 'OrgReportAdmin', 'OrgInventoryAdmin', 'OrgInventoryViewer', 'LabAdmin', 'LabReportAdmin'],
      selectedRecord: {},
      showAdminContact: true,
      currentPage: 1,
      pageSize: 25,
      totalPages: 0,
      totalRecords: 0,
      sortKey: null,
      sortDirection: 'asc',
      //system log
      selectedHistory: [],
      historyLoading: false,
      historyError: '',
      loading: true,
      isDev: window.location.hostname !== 'bftv.ucdavis.edu'
    }
  },

  methods: {
    getDataList: function(url, type){
      this.loading = true;
      return axios.post(url, {
        readToken: this.readToken,
        page: this.currentPage,
        pageSize: Number(this.pageSize),
      }).then(response => { console.log(response);
        this.listData = response.data.dataList;
        this.message = response.data.message,
        this.success = response.data.success,
        this.code = response.data.code,
        this.colleges = response.data.colleges ?? [];
        this.departments = response.data.departments ?? [];
        if(this.departments.length) this.applySort('departments', 'department', 'asc');
        this.buildings = response.data.buildings ?? [];
        this.labs = response.data.labs ?? [];
        this.users = response.data.users ?? [];
        if(this.users.length) this.applySort('users', 'first_name', 'asc');
        if(type === 'college'){
          this.sortKey = 'college';
          this.sortDirection = 'asc';
          this.applySort('listData');
        } else if (type === 'department'){
          this.sortKey = 'department';
          this.sortDirection = 'asc';
          this.applySort('listData');
        } else if (type === 'lab'){
          this.sortKey = 'lab';
          this.sortDirection = 'asc';
          this.applySort('listData');
        } else if (type === 'building'){
          this.sortKey = 'building';
          this.sortDirection = 'asc';
          this.applySort('listData');
        } else if (type === 'user'){
          this.sortKey = 'first_name';
          this.sortDirection = 'asc';
          this.applySort('listData');
        } else if (type === 'equipment'){
          this.sortKey = 'ucop_tag';
          this.sortDirection = 'asc';
          this.applySort('listData');
        } else if (type === 'inventory'){
          this.sortKey = 'inventory_year';
          this.sortDirection = 'desc';
          this.applySort('listData');
        }
      }).catch(error => { console.log(error);
          this.showAdminContact = error.response?.status !== 409;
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
    getHistoryData(id, type) {
      this.historyLoading = true;
      this.historyError = '';
      this.selectedHistory = [];

      return axios.post(this.baseurl + '/syslog_get.php', {
        readToken: this.readToken,
        id: id,
        type: type
      },{
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.selectedHistory = response.data.log || [];
      }).catch(error => {console.log(error);
        this.selectedHistory = [];
        if (error.response?.data?.message) {
          this.historyError = error.response.data.message;
        } else {
          this.historyError = 'Unable to load the history for this record.';
        }
      }).finally(() => {
        this.historyLoading = false;
      });
    },
    openHistory(record, type) {
      this.selectRecord(record);
      this.getHistoryData(record.id, type);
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
    },
    unsetSelectedRecord: function(){
      this.selectedRecord = {};
    },
    updateField(fieldName, event) {
      this.selectedRecord[fieldName] = event.target.value;
    },
    updateMultipleValueField(fieldName, index, event, delimiter = ';') {
      const valuesArray = this.selectedRecord[fieldName].split(delimiter);
      valuesArray[index] = event.target.value;
      this.selectedRecord[fieldName] = valuesArray.join(delimiter);
    },
    matchesSearch(fieldValue, searchText) {
      return fieldValue.toLowerCase().includes(searchText.toLowerCase());
    },
    isSortActive(column) {
      return this.sortKey === column;
    },
    getSortIcon(column) {
      if (this.sortKey !== column || this.sortDirection === 'asc') {
        return 'fa-arrow-down-short-wide';
      }
      return 'fa-arrow-down-wide-short';
    },
    getSortValue(row, key) {
      if (!row || !key) return null;
      if (typeof key === 'function') {
        return key(row);
      }
      if (String(key).includes('.')) {
        return String(key).split('.').reduce((obj, part) => {
        return obj && obj[part] !== undefined ? obj[part] : null;
        }, row);
      }
      return row[key] ?? null;
    },
    toggleSort(column, defaultDirection = 'asc') {
      if (this.sortKey === column) {
        this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        this.sortKey = column;
        this.sortDirection = defaultDirection;
      }
    },
    applySort(arrayName, sortKey = null, sortDirection = null) {
      if (!Array.isArray(this[arrayName])) return;
      const activeKey = sortKey ?? this.sortKey;
      const activeDirection = sortDirection ?? this.sortDirection;
      if (!activeKey) return;
      this[arrayName] = [...this[arrayName]].sort((a, b) => {
        const aVal = this.getSortValue(a, activeKey);
        const bVal = this.getSortValue(b, activeKey);
        return this.compareSortValues(aVal, bVal, activeDirection);
      });
    },
    compareSortValues(a, b, direction = 'asc') {
      const aEmpty = a === null || a === undefined || a === '';
      const bEmpty = b === null || b === undefined || b === '';
      if (aEmpty && bEmpty) return 0;
      if (aEmpty) return 1;
      if (bEmpty) return -1;
      const aNum = typeof a === 'number' || (!isNaN(a) && a !== '' && a !== false);
      const bNum = typeof b === 'number' || (!isNaN(b) && b !== '' && b !== false);
      let result = 0;
      if (aNum && bNum) {
        result = Number(a) - Number(b);
      } else {
        result = String(a).localeCompare(String(b), undefined, {
        numeric: true,
        sensitivity: 'base'
        });
      }
      return direction === 'asc' ? result : result * -1;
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
    getBuildingName(buildingid) {
      if (buildingid === null || buildingid === undefined || buildingid === '') {
        return '—';
      }
      const building = this.buildings.find(b => Number(b.id) === Number(buildingid));
      return building ? building.building+' ('+building.code+')' : `Building #${buildingid}`;
    },
    getRoomName(roomid) {
      if (roomid === null || roomid === undefined || roomid === '') {
        return '—';
      }
      const room = this.rooms.find(r => Number(r.id) === Number(roomid));
      return room ? room.description !== 'DEFAULT' ? `${room.code} — ${room.description}` : room.code : `Room #${roomid}`;
    },
    async reloadCurrentPage() {
      await this.getDataList(this.baseurl + '/settings.php');
      await this.$nextTick();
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
    async masqueradeUser(user) {
      if(!this.canMasquerade(user)){
        console.log('Masquerade blocked by canMasquerade()', {
          authenticated: this.authenticated,
          curlRole: this.curlRole,
          target: user
        });
        return;
      }
      if(!confirm('Are you sure you want to masquerade as ' + user.first_name + ' ' + user.last_name + '?')){
        return;
      }

      this.loading = true;
      try {
        const response = await axios.post(this.baseurl + '/masquerade-start.php', {
          userid: user.id
        },{
          headers: { 'Content-Type': 'application/json' }
        });
        console.log('Masquerade start:', response.data);
        const sessionData = await this.$store.dispatch('fetchUserData');
        console.log('Session after masquerade:', sessionData);
        this.$router.push('/');
      } catch(error) {
        console.error('Masquerade failed:', error);
        console.error('Response:', error.response?.data);
        this.screenmsg = error.response?.data?.message || 'Unable to masquerade as this user.';
        this.screenmsgtype = 'error';
        this.screenmsgicon = this.erroricon;
      } finally {
        this.loading = false;
      }
    },
    canMasquerade(user) {
      if(!this.authenticated || !user || !user.role){
        return false;
      }
      if(this.curlRole === 'SuperAdmin'){
        return user.role !== 'SuperAdmin';
      }
      if(this.curlRole === 'CollegeAdmin'){
        return !['SuperAdmin', 'CollegeAdmin'].includes(user.role);
      }
      if(this.curlRole === 'OrgAdmin'){
        return ['OrgReportAdmin', 'OrgInventoryAdmin', 'OrgInventoryViewer', 'LabAdmin', 'LabReportAdmin'].includes(user.role);
      }
      return false;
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
            return;
          } else {
            console.error('CAS succeeded but backend session was not available.');
          }
        }
      };
      window.addEventListener('message', messageHandler);
    },
  },
  computed: {
    fullLength(){
      return Array.isArray(this.listData) ? this.listData.length : 0;
    },
    curlRole() {
      return this.$store.state.curlRole;
    },
    curlName() {
      return this.$store.state.curlName;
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
        level1r: this.$store.state.accesslevel1r,
        level1: this.$store.state.accesslevel1,
        level2v: this.$store.state.accesslevel2v,
        level2: this.$store.state.accesslevel2,
        level3r: this.$store.state.accesslevel3r,
        level3: this.$store.state.accesslevel3,
        level4r: this.$store.state.accesslevel4r,
        level4: this.$store.state.accesslevel4,
        level5: this.$store.state.accesslevel5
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
    },
    canEdit() {
      return ['SuperAdmin', 'CollegeAdmin', 'OrgAdmin'].includes(this.curlRole);
    },
  }
}