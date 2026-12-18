import { createStore } from 'vuex';
import axios from 'axios';

export default createStore({
  state: {
    username: drupalSettings.assignments.username,
    email: drupalSettings.assignments.useremail,
    role: drupalSettings.assignments.role,
    readToken: drupalSettings.assignments.read_token,
    csrfToken: '',
    curlCode: '',
    curlRole: '',
    curlName: '',
    curlDep: '',
    curlDev: '',
    authenticated: '',
    authText: '',
    masquerading: false,
    realUsername: '',
    realUserrole: '',
    sessionLoaded: false,
    needsDepartment: false,
    accesslevel1r: false,
    accesslevel1: false,
    accesslevel2v: false,
    accesslevel2: false,
    accesslevel3r: false,
    accesslevel3: false,
    accesslevel4r: false,
    accesslevel4: false,
    accesslevel5: false,
    viewermode: false,
    baseurl: 'https://web.bftv.ucdavis.edu/inventory',
  },
  mutations: {
    SET_BASEURL(state, newUrl) {
      state.baseurl = newUrl;
    },
    setCsrfToken(state, token) {
      state.csrfToken = token;
    },
    setCurlCode(state, code) {
      state.curlCode = code;
    },
    setCurlRole(state, role) {
      state.curlRole = role;
    },
    setCurlName(state, name) {
      state.curlName = name;
    },
    setCurlDep(state, dep) {
      state.curlDep = dep;
    },
    setCurlDev(state, dev) {
      state.curlDev = dev;
    },
    setAuthenticated(state, auth) {
      state.authenticated = auth;
    },
    setAuthText(state, authtext) {
      state.authText = authtext;
    },
    setMasquerading(state, value) {
      state.masquerading = value;
    },
    setRealUsername(state, value) {
      state.realUsername = value;
    },
    setRealUserrole(state, value) {
      state.realUserrole = value;
    },
    setSessionLoaded(state, value) {
      state.sessionLoaded = value;
    },
    setNeedsDepartment(state, value) {
      state.needsDepartment = value;
    },
    setAccessLevels(state, { level1r, level1, level2v, level2, level3r, level3, level4r, level4, level5 }) {
      state.accesslevel1r = level1r;
      state.accesslevel1 = level1;
      state.accesslevel2v = level2v;
      state.accesslevel2 = level2;
      state.accesslevel3r = level3r;
      state.accesslevel3 = level3;
      state.accesslevel4r = level4r;
      state.accesslevel4 = level4;
      state.accesslevel5 = level5;
    },
    setViewerMode(state, mode) {
      state.viewermode = mode;
    },
  },
  actions: {
    updateBaseUrl({ commit }) {
      const url = window.location.href;
      commit('SET_BASEURL', 'https://web.bftv.ucdavis.edu/inventory');
      /* if (url.includes('gsr.sf.ucdavis.edu') || url.includes('gsr.caes.ucdavis.edu') || url.includes('169.237.124.76')) {
        commit('SET_BASEURL', 'https://caes-gsrtool.caes.ucdavis.edu');
      } else if (url.includes('bftv.local') || url.includes('bftv.ucdavis.edu')) {
        commit('SET_BASEURL', 'https://web.bftv.ucdavis.edu/inventory');
      } */
    },
    async fetchUserData({ commit, state }) {
      try {
        const response = await axios.post(
          state.baseurl + '/session.php',
          {
            readToken: state.readToken
          },
          {
            withCredentials: true
          }
        );

        const data = response.data;
        commit('setCurlCode', data.code);
        commit('setCurlRole', data.userrole);
        commit('setCurlName', data.username);
        commit('setCurlDep', data.userdep);
        commit('setCurlDev', data.userdev);
        commit('setAuthenticated', data.authenticated === true);
        commit('setCsrfToken', data.csrfToken || '');
        commit('setMasquerading', data.masquerading === true);
        commit('setRealUsername', data.realUsername || '');
        commit('setRealUserrole', data.realUserrole || '');
        commit('setNeedsDepartment', data.needsDepartment === true);

        if(data.csrfToken){
          axios.defaults.headers.common['X-CSRF-Token'] = data.csrfToken;
        } else {
          delete axios.defaults.headers.common['X-CSRF-Token'];
        }

        if(data.authenticated){
          commit('setAuthText', 'Authenticated');
        } else {
          commit('setAuthText', 'Read Only Mode');
        }

        let accessLevels = {level1r: false, level1: false, level2v: false, level2: false, level3r: false, level3: false, level4r: false, level4: false, level5: false};
        switch(data.userrole){
          case 'SuperAdmin':
            accessLevels = {level1r: false, level1: true, level2v: false, level2: true, level3r: false, level3: true, level4r: false, level4: true, level5: true};
            break;
          case 'CollegeAdmin':
            accessLevels = {level1r: false, level1: true, level2v: false, level2: true, level3r: false, level3: true, level4r: false, level4: true, level5: false};
            break;
          case 'OrgAdmin':
            accessLevels = {level1r: false, level1: true, level2v: false, level2: true, level3r: false, level3: true, level4r: false, level4: false, level5: false};
            break;
          case 'OrgInventoryAdmin':
            accessLevels = {level1r: false, level1: true, level2v: false, level2: true, level3r: false, level3: false, level4r: false, level4: false, level5: false};
            break;
          case 'LabAdmin':
            accessLevels = {level1r: false, level1: true, level2v: false, level2: false, level3r: false, level3: false, level4r: false, level4: false, level5: false};
            break;
          case 'CollegeReportAdmin':
            accessLevels = {level1r: true, level1: false, level2v: true, level2: false, level3r: true, level3: false, level4r: true, level4: false, level5: false};
            break;
          case 'OrgReportAdmin':
            accessLevels = {level1r: true, level1: false, level2v: true, level2: false, level3r: true, level3: false, level4r: false, level4: false, level5: false};
            break;
          case 'OrgInventoryViewer':
            accessLevels = {level1r: true, level1: false, level2v: true, level2: false, level3r: false, level3: false, level4r: false, level4: false, level5: false};
            break;
          case 'LabReportAdmin':
            accessLevels = {level1r: true, level1: false, level2v: false, level2: false, level3r: false, level3: false, level4r: false, level4: false, level5: false};
            break;
        }

        commit('setAccessLevels', accessLevels);
        const viewerRoles = ['CollegeReportAdmin', 'OrgReportAdmin', 'OrgInventoryViewer', 'LabReportAdmin'];
        commit('setViewerMode', viewerRoles.includes(data.userrole));

        return data;
      } catch(error){
        if(error.response?.status === 401){
          commit('setCurlRole', 'anonymous');
          commit('setCurlName', '');
          commit('setAuthenticated', false);
          commit('setAuthText', 'not authenticated');
          return {
            authenticated: false,
            code: 401
          };
        }
        throw error;
      } finally {
        commit('setSessionLoaded', true);
      }
    },
    // ... other actions ...
  },
  getters: {
    // Add getters if needed
  }
});
