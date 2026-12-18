<template>
  <div class="container mt-4">
    <div class="row justify-content-center">
      <div class="col-lg-7 col-md-9">
        <div class="card">
          <div class="card-body">
            <h4 class="card-title">Select Your Department</h4>
            <p class="card-text">Before continuing, please select your primary department.</p>
            <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>
            <div v-if="loadingDepartments">
              <i class="fas fa-spinner fa-spin me-1"></i>
              Loading departments...
            </div>
            <template v-else>
              <label for="initial-department" class="form-label">Department</label>
              <select id="initial-department" v-model="selectedDepartment" :disabled="saving" required>
                <option value="">Select Department</option>
                <option v-for="department in departments" :key="department.id" :value="department.id">
                  {{ department.department }}<template v-if="department.college"> ({{ department.college }})</template>
                </option>
              </select>
              <button type="button" class="btn btn-primary mt-3" :disabled="!selectedDepartment || saving" @click="saveDepartment">
                <span v-if="saving">
                  <i class="fas fa-spinner fa-spin me-1"></i>
                  Saving...
                </span>
                <span v-else>Continue</span>
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';
export default {
  name: 'DepartmentSelection',
  data(){
    return {
      departments: [],
      selectedDepartment: '',
      loadingDepartments: true,
      saving: false,
      errorMessage: ''
    };
  },

  mounted(){
    this.loadDepartments();
  },

  methods: {
    async loadDepartments(){
      this.loadingDepartments = true;
      this.errorMessage = '';
      try {
        const response = await axios.post(this.$store.state.baseurl + '/department-selector.php', {
          readToken: this.$store.state.readToken
        },
        {
          withCredentials: true
        });

        if(response.data.success){
          this.departments = response.data.departments || [];
        } else {
          this.errorMessage = response.data.message || 'Unable to load departments.';
        }
      } catch(error){
        console.error(error);
        this.errorMessage = error.response?.data?.message || 'Unable to load departments.';
      } finally {
        this.loadingDepartments = false;
      }
    },

    async saveDepartment(){
      if(!this.selectedDepartment){
        return;
      }
      this.saving = true;
      this.errorMessage = '';
      try {
        const response = await axios.post(this.$store.state.baseurl + '/initial-department.php', {
          readToken: this.$store.state.readToken,
          depid: Number(this.selectedDepartment)
        },
        {
          withCredentials: true
        });

        if(!response.data.success){
          this.errorMessage = response.data.message || 'Unable to save department.';
          return;
        }

        await this.$store.dispatch(
          'fetchUserData'
        );
        this.$router.push('/');

      } catch(error){
        console.error(error);
        this.errorMessage = error.response?.data?.message || 'Unable to save department.';
      } finally{
        this.saving = false;
      }
    }
  }
};
</script>