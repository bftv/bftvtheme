<template>
  <div class="modal fade" id="modal-teaching-applicant" tabindex="-1" aria-labelledby="modal-teaching-applicant-label" aria-hidden="true" ref="modal" data-bs-backdrop="static">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-teaching-applicant-label">
            Edit {{ form.app_type }} Application for {{ form.gsr_fname }} {{ form.gsr_lname }}
          </h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="closeModal"></button>
        </div>
        <form @submit.prevent="submitForm">
          <div class="modal-body">
            <div class="row" v-if="form.status !== 'rejected'">
              <div class="col-md-12">
                <div class="workflow" aria-label="Application workflow">
                  <div v-for="step in workflowSteps" :key="step.id" class="workflow-step" :class="getWorkflowStepClass(step.id)" :aria-current=" workflowCurrentStep === step.id ? 'step' : null">
                    <span class="step-label">
                      <i v-if="step.id < workflowCurrentStep || workflowIsCompleted" class="fa-solid fa-check workflow-check"></i>
                      {{ step.label }}
                      <i v-if="step.id === 3 && docuSignTooltip" class="fa-solid fa-circle-info ms-1" :title="docuSignTooltip"></i>
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <fieldset class="form-group mt-2">
              <legend class="w-auto">PI and Course Information</legend>
              <div class="row">
                <div class="col-md-6">
                  <label for="pi_fname" class="input-label required">PI First Name</label>
                  <input type="text" id="pi_fname" v-model.trim="form.pi_fname" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label for="pi_lname" class="input-label required">PI Last Name</label>
                  <input type="text" id="pi_lname" v-model.trim="form.pi_lname" :disabled="isDisabled" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="pi_email" class="input-label required">PI E-mail</label>
                  <input type="email" id="pi_email" v-model.trim="form.pi_email" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label for="pi_dept" class="input-label required">Department</label>
                  <select id="pi_dept" v-model="form.depid" :disabled="isDisabled" required>
                    <option value="">-- select an option --</option>
                    <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="course_name" class="input-label required">Course Name</label>
                  <input type="text" id="course_name" v-model.trim="form.course_name" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label for="course_number" class="input-label required">Course Number</label>
                  <input type="text" id="course_number" v-model.trim="form.course_number" :disabled="isDisabled" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <input type="checkbox" id="has_second_ins" v-model="hasSecondInstructor" :disabled="isDisabled">
                  <label class="radio-check-label" for="has_second_ins">Course has a Secondary Instructor</label>
                </div>
              </div>
              <div v-if="hasSecondInstructor" class="row mt-3">
                <div class="col-md-6">
                  <label for="second_ins_name" class="input-label required">Secondary Instructor Name</label>
                  <input type="text" id="second_ins_name" v-model.trim="form.second_ins_name" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label for="second_ins_email" class="input-label required">Secondary Instructor E-mail</label>
                  <input type="email" id="second_ins_email" v-model.trim="form.second_ins_email" :disabled="isDisabled" required>
                </div>
              </div>
            </fieldset>
            <fieldset class="form-group mt-2">
              <legend class="w-auto">Applicant Information</legend>
              <div class="row">
                <div class="col-md-6">
                  <label for="gsr_fname" class="input-label required">First Name</label>
                  <input type="text" id="gsr_fname" v-model.trim="form.gsr_fname" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label for="gsr_lname" class="input-label required">Last Name</label>
                  <input type="text" id="gsr_lname" v-model.trim="form.gsr_lname" :disabled="isDisabled" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="gsr_email" class="input-label required">E-mail</label>
                  <input type="email" id="gsr_email" v-model.trim="form.gsr_email" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label for="worksite" class="input-label required">Course Location</label>
                  <input type="text" id="worksite" v-model.trim="form.worksite" :disabled="isDisabled" required>
                </div>
              </div>
              <div v-if="isReader" class="row mt-3">
                <div class="col-md-12">
                  <label class="radio-check-main-label required">
                    Student Status
                  </label>
                  <div>
                    <input type="radio" id="student_status_undergrad" value="Undergrad" v-model="form.student_status" :disabled="isDisabled" required>
                    <label class="radio-check-label" for="student_status_undergrad">Undergrad</label>
                    <input type="radio" id="student_status_graduate" value="Graduate" v-model="form.student_status" :disabled="isDisabled" required>
                    <label class="radio-check-label" for="student_status_graduate">Graduate</label>
                  </div>
                </div>
              </div>
            </fieldset>
            <fieldset class="form-group mt-2">
              <legend class="w-auto">Recruitment Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="fte_percentage" class="input-label required">FTE%</label>
                  <input type="text" id="fte_percentage" v-model.trim="form.fte_percentage" :disabled="isDisabled" required>
                </div>
                <div class="col-md-4">
                  <label for="step" class="input-label required">Salary Point</label>
                  <input type="text" id="step" v-model.trim="form.step" :disabled="isDisabled" required>
                </div>
                <div class="col-md-4">
                  <label for="salary" class="input-label required">{{ salaryLabel }}</label>
                  <input type="text" id="salary" v-model.trim="form.salary" :disabled="isDisabled" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="account" class="input-label required">Account/Chart String</label>
                  <input type="text" id="account" v-model.trim="form.account" :disabled="isDisabled" required>
                </div>
                <div class="col-md-3">
                  <label for="hpw" class="input-label">Hrs/Week</label>
                  <input type="text" id="hpw" v-model.trim="form.hpw" :disabled="isDisabled">
                </div>
                <div class="col-md-3">
                  <label for="pto" class="input-label">Personal Time Off Hours</label>
                  <input type="text" id="pto" v-model.trim="form.pto" :disabled="isDisabled">
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <label for="hiring_quarter" class="input-label required">Hiring Quarter</label>
                  <select id="hiring_quarter" v-model="form.hiring_quarter" :disabled="isDisabled" required>
                    <option value="">-- select an option --</option>
                    <option v-for="quarter in quarter_dates" :key="quarter.id" :value="quarter.quarter">{{ quarter.quarter }}</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label for="start_date" class="input-label required">Start Date</label>
                  <input type="date" id="start_date" v-model="form.start_date" disabled required>
                </div>
                <div class="col-md-4">
                  <label for="end_date" class="input-label required">End Date</label>
                  <input type="date" id="end_date" v-model="form.end_date" disabled required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <label for="pp_start_date" class="input-label required">Pay Period Start Date</label>
                  <input type="date" id="pp_start_date" v-model="form.pp_start_date" disabled required>
                </div>
                <div class="col-md-4">
                  <label for="pp_end_date" class="input-label required">Pay Period End Date</label>
                  <input type="date" id="pp_end_date" v-model="form.pp_end_date" disabled required>
                </div>
                <div class="col-md-4">
                  <label for="grad_group" class="input-label required">Student's Grad Group</label>
                  <input type="text" id="grad_group" v-model.trim="form.grad_group" :disabled="isDisabled" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-8">
                  <div>
                    <label class="radio-check-main-label required">Is the student receiving any additional funding?</label>
                  </div>
                  <div>
                    <input type="checkbox" id="additional_funding_none" value="None" v-model="selectedFunding" :disabled="isDisabled" @change="handleFundingChange('None')">
                    <label class="radio-check-label" for="additional_funding_none">None</label>
                    <input type="checkbox" id="additional_funding_ext_fel" value="External Fellowship" v-model="selectedFunding" :disabled="isDisabled" @change="handleFundingChange('External Fellowship')">
                    <label class="radio-check-label" for="additional_funding_ext_fel">External Fellowship</label>
                    <input type="checkbox" id="additional_funding_int_fel" value="Internal Fellowship" v-model="selectedFunding" :disabled="isDisabled" @change="handleFundingChange('Internal Fellowship')">
                    <label class="radio-check-label" for="additional_funding_int_fel">Internal Fellowship</label>
                    <input type="checkbox" id="additional_funding_taship" value="TAship" v-model="selectedFunding" :disabled="isDisabled" @change="handleFundingChange('TAship')">
                    <label class="radio-check-label" for="additional_funding_taship">TAship</label>
                    <input type="checkbox" id="additional_funding_other" v-model="otherAdditionalFunding" :disabled="isDisabled" @change="handleOtherFundingChange">
                    <label class="radio-check-label" for="additional_funding_other">Other</label>
                  </div>
                  <div v-if="otherAdditionalFunding" class="mt-2">
                    <input type="text" id="additional_funding_other_text" v-model.trim="otherAdditionalFundingText" :disabled="isDisabled" placeholder="Other funding">
                  </div>
                  <div v-if="fundingError" class="text-danger small mt-1">{{ fundingError }}</div>
                </div>
                <div v-if="selectedFunding.includes('TAship')" class="col-md-4">
                  <label for="ta_percentage" class="input-label">TAShip Percentage</label>
                  <input type="text" id="ta_percentage" v-model.trim="form.ta_percentage" :disabled="isDisabled">
                </div>
              </div>
            </fieldset>
            <fieldset class="form-group mt-2">
              <legend class="w-auto">Hiring Contact Information</legend>
              <div class="row">
                <div class="col-md-6">
                  <label for="hiring_contact_name" class="input-label required">Hiring Contact Name</label>
                  <input type="text" id="hiring_contact_name" v-model.trim="form.hiring_contact_name" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label for="hiring_contact_email" class="input-label required">Hiring Contact Email</label>
                  <input type="email" id="hiring_contact_email" v-model.trim="form.hiring_contact_email" :disabled="isDisabled" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <label for="hiring_contact_phone" class="input-label required">Hiring Contact Phone</label>
                  <input type="text" id="hiring_contact_phone" v-model.trim="form.hiring_contact_phone" :disabled="isDisabled" required>
                </div>
                <div class="col-md-4">
                  <label for="hiring_contact_title" class="input-label required">Hiring Contact Title</label>
                  <input type="text" id="hiring_contact_title" v-model.trim="form.hiring_contact_title" :disabled="isDisabled" required>
                </div>
                <div class="col-md-4">
                  <label for="hiring_contact_depid" class="input-label required">Hiring Contact Department</label>
                  <select id="hiring_contact_depid" v-model="form.hiring_contact_depid" :disabled="isDisabled" required>
                    <option value="">-- select an option --</option>
                    <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
              </div>
            </fieldset>
            <ApplicationHistory
              :access-levels="accessLevels"
              :applicant-history="form.applicant_history || []"
              :selected-history="selectedHistory"
              :history-loading="historyLoading"
              :history-error="historyError"
              :convert-date-format="convertDateFormat"
              :status-analyzer="statusAnalyzer"
              :status-analyzer-other="statusAnalyzerOther"
            />
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="closeModal">Close</button>
            <button v-if="showWorkflowSaveButton" type="submit" class="btn btn-primary btn-sm" :name="workflowSaveButtonName">{{ workflowSaveButtonText }}</button>
            <button v-if="showDocuSignButton" type="submit" class="btn btn-primary btn-sm" name="docusign-app">Save &amp; Initiate DocuSign</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>


<script>
import ApplicationHistory from './ApplicationHistory.vue';
import { updateModalMixin } from '../../mixins/updateModalMixin.js';
export default {
  name: 'TeachingUpdateModal',
  components: {
    ApplicationHistory
  },
  mixins: [updateModalMixin],

  props: {
    quarter_dates: {
      type: Array,
      default: () => []
    }
  },

  data() {
    return {
      workflowSteps: [
        { id: 1, label: 'New' },
        { id: 2, label: 'Advisor Reviewed' },
        { id: 3, label: 'DocuSign Initiated' },
        { id: 4, label: 'Signatures Completed' }
      ]
    };
  },

  watch: {
    hasSecondInstructor(newValue) {
      if (!newValue) {
        this.form.second_ins_name = '';
        this.form.second_ins_email = '';
      }
    },
    'form.hiring_quarter'(newQuarter) {
      const quarter = this.quarter_dates.find(
        q => q.quarter === newQuarter
      );
      if (quarter) {
        this.form.start_date = quarter.start_date;
        this.form.end_date = quarter.end_date;
        this.form.pp_start_date = quarter.pp_start_date;
        this.form.pp_end_date = quarter.pp_end_date;
      } else {
        this.form.start_date = '';
        this.form.end_date = '';
        this.form.pp_start_date = '';
        this.form.pp_end_date = '';
      }
    }
  },

  methods: {
    initializeForm(record) {
      this.resetSharedModalState();
      if (!record || !Object.keys(record).length) {
        this.form = {};
        return;
      }
      this.form = this.cloneSelectedRecord(record);
      this.form.has_second_ins = Number(this.form.has_second_ins) === 1 ? 1 : 0;
      this.initializeAdditionalFunding();
    },
    submitForm(e) {
      if (!this.validateFunding()) {
        return;
      }
      const submitterName = e.submitter?.name || 'save-app';
      let approvedAdvising = Number(this.form?.approved_advising) === 1 ? 1 : 0;
      let action = 'save';
      switch (submitterName) {
        case 'approve-advisor':
          approvedAdvising = 1;
          action = 'save';
          break;
        case 'docusign-app':
          approvedAdvising = Number(this.form?.approved_advising) === 1 ? 1 : 0;
          action = 'docusign';
          break;
        default:
          action = 'save';
          break;
      }
      const studentStatus = this.isReader ? this.form.student_status : '';
      const hasSecondInstructor = Number(this.form.has_second_ins) === 1;
      const payload = {
        mode: action,
        sn: this.form.sn,
        sid: this.form.sid,
        app_type: this.form.app_type,
        student_status: studentStatus,
        pi_fname: this.form.pi_fname,
        pi_lname: this.form.pi_lname,
        pi_email: this.form.pi_email,
        pi_dept: this.form.depid,
        course_name: this.form.course_name,
        course_number: this.form.course_number,
        has_second_ins: hasSecondInstructor ? 1 : 0,
        second_ins_name: hasSecondInstructor ? this.form.second_ins_name : '',
        second_ins_email: hasSecondInstructor ? this.form.second_ins_email : '',
        gsr_fname: this.form.gsr_fname,
        gsr_lname: this.form.gsr_lname,
        gsr_fullname: `${this.form.gsr_fname || ''} ${this.form.gsr_lname || ''}`.trim(),
        gsr_email: this.form.gsr_email,
        worksite: this.form.worksite,
        fte_percentage: this.form.fte_percentage,
        step: this.form.step,
        salary: this.form.salary,
        hpw: this.form.hpw,
        account: this.form.account,
        hiring_quarter: this.form.hiring_quarter,
        start_date: this.form.start_date,
        end_date: this.form.end_date,
        pp_start_date: this.form.pp_start_date,
        pp_end_date: this.form.pp_end_date,
        pto: this.form.pto,
        grad_group: this.form.grad_group,
        additional_funding: this.buildAdditionalFunding(),
        ta_percentage: this.selectedFunding.includes('TAship') ? this.form.ta_percentage || '' : '',
        hiring_contact_name: this.form.hiring_contact_name,
        hiring_contact_title: this.form.hiring_contact_title,
        hiring_contact_email: this.form.hiring_contact_email,
        hiring_contact_phone: this.form.hiring_contact_phone,
        hiring_contact_depid: this.form.hiring_contact_depid,
        approved_ad: approvedAdvising
      };
      this.hideModal();
      this.$emit('save', payload);
    },
    closeModal() {
      this.resetSharedModalState();
      this.$emit('close');
    }
  },

  computed: {
    normalizedAppType() {
      return String(this.form?.app_type || '').trim().toLowerCase();
    },

    isReader() {
      return (this.normalizedAppType === 'reader');
    },
    salaryLabel() {
      return this.isReader ? 'Hourly Rate' : 'Monthly Gross Salary';
    },
    hasSecondInstructor: {
      get() {
        return (Number(this.form?.has_second_ins) === 1);
      },
      set(value) {
        this.form.has_second_ins = value ? 1 : 0;
      }
    },
    workflowCurrentStep() {
      const record = this.form || {};
      const status = String(record.status || '').trim().toLowerCase();
      const approvedAdvising = Number(record.approved_advising) === 1;
      if (status === 'new') {
        return 2;
      }
      if (status === 'reviewed' && approvedAdvising) {
        return 3;
      }
      if (status === 'pending') {
        return 3;
      }
      if (status === 'completed') {
        return 4;
      }
      return 2;
    },
    isAdvisorReviewStage() {
      //return (String(this.form?.status || '').trim().toLowerCase() === 'new');
      return ['new', 'reviewed'].includes(String(this.form?.status || '').trim().toLowerCase());
    },
    isAwaitingDocuSignStage() {
      const status = String(this.form?.status || '').trim().toLowerCase();
      const approvedAdvising = Number(this.form?.approved_advising) === 1;
      return (status === 'reviewed' && approvedAdvising);
    },
    showWorkflowSaveButton() {
      if (this.viewerMode) {
        return false;
      }
      return (this.isAdvisorReviewStage || this.isAwaitingDocuSignStage);
    },
    workflowSaveButtonText() {
      if (this.isAdvisorReviewStage || this.isAwaitingDocuSignStage) {
        return 'Save Advisor Approval';
      }
      return 'Save';
    },
    workflowSaveButtonName() {
      if (this.isAdvisorReviewStage || this.isAwaitingDocuSignStage) {
        return 'approve-advisor';
      }
      return 'save-app';
    },
    showDocuSignButton() {
      if (this.viewerMode) {
        return false;
      }
      return (this.isAdvisorReviewStage || this.isAwaitingDocuSignStage);
    },
    docuSignTooltip() {
      if (this.isAwaitingDocuSignStage) {
        return 'DocuSign not initiated yet.';
      }
      if (this.form?.signers?.signers === 'NA' && this.form?.status === 'pending') {
        return "DocuSign status hasn't been updated yet.";
      }
      if (!Array.isArray(this.form?.signers)) {
        return '';
      }
      const waiting = this.form.signers.filter(signer => signer.status === 'sent' || signer.status === 'delivered');
      if (!waiting.length) {
        return '';
      }
      return waiting.map(signer => `Waiting for ${signer.name}'s signature since ${signer.date}.`).join('\n');
    },
  }
};
</script>