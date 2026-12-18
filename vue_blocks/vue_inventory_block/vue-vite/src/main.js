import { createRouter, createWebHashHistory } from 'vue-router';
import vSelect from 'vue-select';
//import components
import InventoryCycleManagement from './components/InventoryCycleManagement.vue';
import InventoryCycleDetails from './components/InventoryCycleDetails.vue';
import InventoryLabVerification from './components/InventoryLabVerification.vue';
import EquipmentManagement from './components/EquipmentManagement.vue';
import CollegeManagement from './components/CollegeManagement.vue';
import DepartmentManagement from './components/DepartmentManagement.vue';
import LabManagement from './components/LabManagement.vue';
import BuildingManagement from './components/BuildingManagement.vue';
import UserManagement from './components/UserManagement.vue';
import Settings from './components/Settings.vue';
import LocalSettings from './components/LocalSettings.vue';

import DepartmentSelection from './components/DepartmentSelection.vue';

//import mixins
import store from './store';

/* Components */
const TheNavigation = {
  template: '#nav-template',

  methods: {
    loader() {
      this.loading = true;
    },
    async stopMasquerade() {
      try {
        await axios.post(this.$store.state.baseurl+'/masquerade-stop.php',
          {}
        );
        await this.$store.dispatch('fetchUserData');
        this.$router.push('/');
      } catch(error) {
        console.error(error);
      }
    }
  },
  computed: {
    curlRole() {
      return this.$store.state.curlRole;
    },
    curlName() {
      return this.$store.state.curlName;
    },
    curlDep() {
      return this.$store.state.curlDep;
    },
    authText() {
      return this.$store.state.authText;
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
    }
  },
};
/* End Components */

/* Router */
const router = createRouter({
  history: createWebHashHistory(),
  linkExactActiveClass: "active",
  linkActiveClass: "active",

  routes: [
    { path: '/', name: 'inventory', component: InventoryCycleManagement },
    { path: '/inventory', name: 'inventoryMain', component: InventoryCycleManagement },
    { path: '/inventory/cycle/:id', name: 'inventoryCycleDetails', component: InventoryCycleDetails, props: true },
    { path: '/cycle/:id/lab/:cycleLabid', name: 'inventoryLabVerification', component: InventoryLabVerification, props: true },
    { path: '/equipment', name: 'equipment', component: EquipmentManagement },
    { path: '/colleges', name: 'colleges', component: CollegeManagement },
    { path: '/departments', name: 'departments', component: DepartmentManagement },
    { path: '/labs', name: 'labs', component: LabManagement },
    { path: '/buildings', name: 'buildings', component: BuildingManagement },
    { path: '/users', name: 'users', component: UserManagement },
    { path: '/settings', name: 'settings', component: Settings },
    { path: '/local-settings', name: 'localSettings', component: LocalSettings },
    { path: '/:pathMatch(.*)*', name: 'inventory-any', component: InventoryCycleManagement, props: true }
  ]
});

/* End Router */

/* Initialize */
import axios from 'axios';
axios.defaults.withCredentials = true;
const app = Vue.createApp({
  async created() {
    try {
      await this.$store.dispatch('updateBaseUrl');
      await this.$store.dispatch('fetchUserData');
    } catch(error){
      console.error('Unable to initialize application:', error);
      this.$store.commit('setSessionLoaded', true);
    }
  }
});

app.component('the-navigation', TheNavigation);
app.component('department-selection', DepartmentSelection);
app.component('v-select', vSelect);
app.use(router);
app.use(store);
app.mount('#inventory-block');
/* End Initialize */