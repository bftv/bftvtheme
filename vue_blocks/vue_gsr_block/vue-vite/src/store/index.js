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
    curlTeam: '',
    curlDev: '',
    authenticated: '',
    authText: '',
    accesslevel0s: false,
    accesslevel0r: false,
    accesslevel0: false,
    accesslevel1: false,
    accesslevel2: false,
    viewermode: false,
    baseurl: 'https://web.bftv.ucdavis.edu/gsr',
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
    setCurlTeam(state, team) {
      state.curlTeam = team;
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
    setAccessLevels(state, { level0s, level0r, level0, level1, level2 }) {
      state.accesslevel0s = level0s;
      state.accesslevel0r = level0r;
      state.accesslevel0 = level0;
      state.accesslevel1 = level1;
      state.accesslevel2 = level2;
    },
    setViewerMode(state, mode) {
      state.viewermode = mode;
    },
  },
  actions: {
    updateBaseUrl({ commit }) {
      const url = window.location.href;
      if (url.includes('gsr.sf.ucdavis.edu') || url.includes('gsr.caes.ucdavis.edu') || url.includes('169.237.124.76')) {
        commit('SET_BASEURL', 'https://caes-gsrtool.caes.ucdavis.edu');
      } else if (url.includes('bftv.local') || url.includes('bftv.ucdavis.edu')) {
        commit('SET_BASEURL', 'https://web.bftv.ucdavis.edu/gsr');
      }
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
        commit('setCurlTeam', data.userteam);
        commit('setCurlDev', data.userdev);
        commit('setAuthenticated', data.authenticated === true);
        commit('setCsrfToken', data.csrfToken || '');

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

        let accessLevels = {level0s: false, level0r: false, level0: false, level1: false, level2: false};
        switch(data.userrole){
          case 'superadmin':
            accessLevels = {level0s: false, level0r: true, level0: true, level1: true, level2: true};
            break;
          case 'orgadmin':
            accessLevels = {level0s: false, level0r: true, level0: true, level1: true, level2: false};
            break;
          case 'editor':
            accessLevels = {level0s: false, level0r: false, level0: true, level1: false, level2: false};
            break;
          case 'viewer':
            accessLevels = {level0s: false, level0r: true, level0: false, level1: false, level2: false};
            break;
          case 'submitter':
            accessLevels = {level0s: true, level0r: false, level0: false, level1: false, level2: false};
            break;
        }

        commit('setAccessLevels', accessLevels);
        const viewerRoles = ['viewer', 'submitter'];
        commit('setViewerMode', viewerRoles.includes(data.userrole));

        return data;
      } catch(error){
        if(error.response?.status === 401){
          commit('setCurlRole', 'anonymous');
          commit('setCurlName', '');
          commit('setAuthenticated', false);
          commit('setAuthText', 'not authenticated');
          return {authenticated: false, code: 401};
        }
        throw error;
      }
  },
    // ... other actions ...
  },
  getters: {
    // Add getters if needed
  }
});
