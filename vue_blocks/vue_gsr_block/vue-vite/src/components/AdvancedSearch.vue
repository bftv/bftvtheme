<template>
  <div>
    <div class="col-md-12 text-end">
      <button class="btn btn-primary btn-sm" style="padding-top: 0.4rem !important" type="button" data-bs-toggle="collapse" data-bs-target="#collapseSearch" aria-expanded="false" aria-controls="collapseSearch"><i class="fa-solid fa-magnifying-glass"></i></button>
    </div>
    <div class="col-md-12 collapse mt-2" id="collapseSearch">
      <div class="row">
        <div class="col-md-3">
          <input type="text" class="search-input" placeholder="App ID" v-model.trim="localSearch.sn" />
          <select class="search-input" id="advanced_app_type_search" v-model="localSearch.appType">
            <option value="">-- Application Type --</option>
            <option value="GSR">Graduate Student Researcher (GSR)</option>
            <option value="TA">Teaching Assistant (TA)</option>
            <option value="Reader">Reader</option>
            <option value="AI">Associate Instructor</option>
          </select>
          <select class="search-input" id="advanced_student_status_search" v-model="localSearch.studentStatus">
            <option value="">-- Student Status --</option>
            <option value="Undergrad">Undergraduate</option>
            <option value="Graduate">Graduate</option>
          </select>
          <select class="search-input" id="advanced_status_search" v-model="localSearch.status">
            <option value="">-- Application Status --</option>
            <option value="1">New/Pending AM Review</option>
            <option value="2">Pending Advising Review</option>
            <option value="3">Pending PI Review</option>
            <option value="4">PI Requested Change</option>
            <option value="5">Waiting DocuSign Initiation</option>
            <option value="6">Pending Signatures</option>
            <option value="7">Completed</option>
            <option value="8">Rejected</option>
          </select>
          <input type="text" class="search-input" id="advanced_pi_name_search" placeholder="Supervisor/PI Name" v-model.trim="localSearch.piName" />
          <input type="text" class="search-input" id="advanced_pi_email_search" placeholder="Supervisor/PI E-mail" v-model.trim="localSearch.piEmail" />
        </div>
        <div class="col-md-3">
          <input type="text" class="search-input" id="advanced_gsr_name_search" placeholder="Applicant Name" v-model.trim="localSearch.gsrName" />
          <input type="text" class="search-input" id="advanced_gsr_email_search" placeholder="Applicant E-mail" v-model.trim="localSearch.gsrEmail" />
          <select class="search-input" id="advanced_department_search" v-model="localSearch.department">
            <option value="">-- Department --</option>
            <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
          </select>
          <select class="search-input" id="advanced_quarter_search" v-model="localSearch.hiringQuarter">
            <option value="">-- Hiring Quarter --</option>
            <option v-for="quarter in quarter_dates" :key="quarter.id" :value="quarter.quarter">{{ quarter.quarter }}</option>
          </select>
          <div class="input-group input-group-sm input-group-custom">
            <span class="input-group-text input-group-text-custom" id="sd-label">Start</span>
            <select class="form-select select-wrap" id="advanced_sd_equalizer" v-model="localSearch.startDateOperator">
              <option value="on">on</option>
              <option value="before">before</option>
              <option value="after">after</option>
              <option value="not">not</option>
            </select>
            <input type="date" class="form-control input-wrap" id="advanced_start_date_search" v-model="localSearch.startDate" aria-label="Start Date" aria-describedby="sd-label" />
          </div>
          <div class="input-group input-group-sm input-group-custom">
            <span class="input-group-text input-group-text-custom" id="ed-label">End&nbsp;</span>
            <select class="form-select select-wrap" id="advanced_ed_equalizer" v-model="localSearch.endDateOperator">
              <option value="on">on</option>
              <option value="before">before</option>
              <option value="after">after</option>
              <option value="not">not</option>
            </select>
            <input type="date" class="form-control input-wrap" id="advanced_end_date_search" v-model="localSearch.endDate" aria-label="End Date" aria-describedby="ed-label" />
          </div>
        </div>
        <div class="col-md-3">
          <select class="search-input" id="advanced_appt_type_search" v-model="localSearch.appointmentType">
            <option value="">-- Appointment Type --</option>
            <option value="New">New</option>
            <option value="Extension">Extension</option>
          </select>
          <select class="search-input" id="advanced_appt_term_search" v-model="localSearch.appointmentTerm">
            <option value="">-- Appointment Term --</option>
            <option value="Academic Year">Academic Year</option>
            <option value="Summer">Summer</option>
          </select>
          <input type="text" class="search-input" name="fte_search" id="fte_search" placeholder="FTE Percentage - don't add %" v-model.trim="localSearch.fte" />
          <input type="text" class="search-input" name="step_search" id="step_search" placeholder="Salary Point" v-model.trim="localSearch.step" />
          <input type="text" class="search-input" name="account_search" id="account_search" placeholder="Account Number" v-model.trim="localSearch.account" />
          <input type="text" class="search-input" name="grad_group_search" id="grad_group_search" placeholder="Grad Group" v-model.trim="localSearch.gradGroup" />
        </div>
        <div class="col-md-3">
          <input type="text" class="search-input" id="advanced_course_name_search" placeholder="Course Name" v-model.trim="localSearch.courseName" />
          <input type="text" class="search-input" id="advanced_course_number_search" placeholder="Course Number" v-model.trim="localSearch.courseNumber" />
          <select class="search-input" name="training_grant_search" id="training_grant_search" v-model="localSearch.trainingGrant">
            <option value="">-- Training Grant --</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
          <input type="text" class="search-input" name="additional_funding_search" id="additional_funding_search" placeholder="Additional Funding" v-model.trim="localSearch.additionalFunding" />
          <input type="text" class="search-input" name="salary_search" id="salary_search" placeholder="Proposed Salary" v-model.trim="localSearch.salary" />
          <select class="search-input" name="pep_search" id="pep_search" v-model="localSearch.pepStatus">
            <option value="">-- PEP Status --</option>
            <option value="Required">Required</option>
            <option value="Not Required">Not Required</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
      </div>
      <div class="row">
        <div class="col-md-12 text-end">
          <button type="button" class="btn btn-primary btn-sm" @click="resetSearch" :disabled="!hasFilters">Reset</button>
          <button type="button" class="btn btn-primary btn-sm" style="margin-left: 0.25rem;" @click="submitSearch">Search</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AdvancedSearch',

  props: {
    modelValue: {
      type: Object,
      required: true
    },
    quarter_dates: {
      type: Array,
      default: () => []
    },
    departments: {
      type: Array,
      default: () => []
    }
  },

  emits: [
    'search',
    'reset'
  ],

  data() {
    return {
      localSearch: {
        ...this.modelValue
      }
    };
  },

  computed: {
    hasFilters() {
      return Object.entries(this.localSearch).some(([key, value]) => {
        if (key === 'startDateOperator' || key === 'endDateOperator') {
          return false;
        }
        return String(value ?? '').trim() !== '';
      });
    }
  },

  watch: {
    modelValue: {
      deep: true,
      handler(newValue) {
        this.localSearch = {
          ...newValue
        };
      }
    },
  },

  methods: {
    submitSearch() {
      this.$emit('search', {
        ...this.localSearch
      });
    },
    resetSearch() {
      this.$emit('reset');
    }
  }
};
</script>