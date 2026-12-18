<template>
  <div class="modal fade" id="modal-gsr-applicant" ref="modal" tabindex="-1" data-bs-backdrop="static" aria-labelledby="modal-gsr-applicant-label" aria-hidden="true">
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="modal-header">
            <h3 class="modal-title fs-5" id="modal-applicant-label">Edit {{ form.app_type }} Application for {{ form.gsr_fname }} {{ form.gsr_lname }}</h3>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" @click="closeModal"></button>
        </div>
        <form method="post" @submit.prevent="submitForm">
          <div class="modal-body">
            <div class="row" v-if="form.status !== 'rejected'">
              <div class="col-md-12">
                <div class="workflow" aria-label="Application workflow">
                  <div v-for="step in workflowSteps" :key="step.id" class="workflow-step" :class="getWorkflowStepClass(step.id)" :aria-current="workflowCurrentStep === step.id ? 'step' : null">
                    <span class="step-label">
                      <i v-if="step.id < workflowCurrentStep || workflowIsCompleted" class="fa-solid fa-check workflow-check"></i>
                      {{ step.label }}
                      <i v-if="step.id === 4 && showPiInfo" class="fa-solid fa-circle-info ms-1" :title="piTooltip"></i>
                      <i v-if="step.id === 5 && docuSignTooltip" class="fa-solid fa-circle-info ms-1" :title="docuSignTooltip"></i>
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <fieldset class="form-group mt-2">
              <legend  class="w-auto">PI Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <label for="pi_fname" class="input-label required">PI First Name</label>
                  <input type="text" id="pi_fname" v-model.trim="form.pi_fname" :disabled="isDisabled" required>
                </div>
                <div class="col-md-4">
                  <label for="pi_lname" class="input-label required">PI Last Name</label>
                  <input type="text" id="pi_lname" v-model.trim="form.pi_lname" :disabled="isDisabled" required>
                </div>
                <div class="col-md-4">
                  <label for="pi_title" class="input-label required">PI Title</label>
                  <input type="text" id="pi_title" v-model.trim="form.pi_title" :disabled="isDisabled" required>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="pi_email" class="input-label required">PI E-mail</label>
                  <input type="email" id="pi_email" v-model.trim="form.pi_email" :disabled="isDisabled" required>
                </div>
                <div class="col-md-6">
                  <label class="input-label required">Department</label>
                  <select id="pi_dept" v-model="form.depid" :disabled="isDisabled" required>
                    <option>-- select an option --</option>
                    <option v-for="department in departments" :key="department.id" :value="department.id">{{ department.department }}</option>
                  </select>
                </div>
              </div>
            </fieldset>
            <fieldset class="form-group mt-2">
              <legend  class="w-auto">Applicant Information</legend>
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
                  <label for="worksite" class="input-label required">Worksite</label>
                  <input type="text" id="worksite" v-model.trim="form.worksite" :disabled="isDisabled" required>
                </div>
              </div>
            </fieldset>
            <fieldset class="form-group mt-2">
              <legend  class="w-auto">Recruitment Information</legend>
              <div class="row">
                <div class="col-md-4">
                  <div>
                    <label class="radio-check-main-label" :class="{'required': isRequiredForADV}">Appointment Type</label>
                  </div>
                  <div>
                    <input type="radio" id="appt_type_new" value="New" v-model="form.appt_type" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="appt_type_new">New</label>
                    <input type="radio" id="appt_type_extension" value="Extension" v-model="form.appt_type" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="appt_type_extension">Extension</label>
                  </div>
                </div>
                <div class="col-md-3">
                  <label for="fte_percentage" class="input-label required">FTE Percentage</label>
                  <input type="text" id="fte_percentage" v-model.trim="form.fte_percentage" :disabled="isDisabled" required>
                </div>
                <div class="col-md-3">
                  <label for="step" class="input-label" :class="{'required': isRequiredForADV}">Salary Point</label>
                  <input type="text" id="step" v-model.trim="form.step" :disabled="isDisabled" :required="isRequiredForADV">
                </div>
                <div class="col-md-2">
                  <label for="hpw" class="input-label" :class="{'required': isRequiredForADV}">Hrs/Week</label>
                  <input type="text" id="hpw" v-model.trim="form.hpw" :disabled="isDisabled" :required="isRequiredForADV">
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <div>
                    <label class="radio-check-main-label" :class="{'required': isRequiredForAM}">Account Type</label>
                  </div>
                  <div>
                    <input type="radio" id="acct_type_single" value="single" v-model="form.account_type" :disabled="isDisabled" :required="isRequiredForAM">
                    <label class="radio-check-label" for="acct_type_single">Single Account</label>
                    <input type="radio" id="acct_type_split" value="split" v-model="form.account_type" :disabled="isDisabled" :required="isRequiredForAM">
                    <label class="radio-check-label" for="acct_type_split">Split Account</label>
                  </div>
                </div>
                <div class="col-md-8">
                  <div class="row">
                    <div class="col-md-8">
                      <label for="account" class="input-label" :class="{'required': isRequiredForAM}">Account</label>
                      <input v-if="form.account_type === 'single'" type="text" id="account" v-model.trim="form.account" :disabled="isDisabled" :required="isRequiredForAM">
                      <div v-else>
                        <div v-for="(account, index) in splitAccounts" :key="index">
                          <input type="text" :id="`account-${index}`" style="margin-bottom: 0.25rem !important;" :value="account" @input="updateSplitAccount(index, $event.target.value)" :disabled="isDisabled" :required="isRequiredForAM">
                        </div>
                        <div>
                          <a href="" @click.prevent="addAccount">Add another account</a>
                        </div>
                      </div>
                    </div>
                    <div class="col-md-4">
                      <label class="input-label" :class="{'required': isRequiredForAM}">Percentage</label>
                      <input v-if="form.account_type === 'single'" type="number" id="split_percentage" v-model="form.split_percentage" :disabled="isDisabled" :required="isRequiredForAM">
                      <div v-else>
                        <div v-for="(percentage, index) in splitPercentages" :key="index" class="row">
                          <div class="col-md-10">
                            <input type="number" :id="`split_percentage-${index}`" style="margin-bottom: 0.25rem !important;" :value="percentage" @input="updateSplitPercentage(index, $event.target.value)" :disabled="isDisabled" :required="isRequiredForAM">
                          </div>
                          <div class="col-md-2">
                            <a href="" @click.prevent="removeAccount(index)"><i class="fa-solid fa-circle-minus align-middle"></i></a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <div>
                    <label class="radio-check-main-label" :class="{'required': isRequiredForADV}">Appointment Term</label>
                  </div>
                  <div>
                    <input type="radio" id="appt_term_academic" value="Academic Year" v-model="form.appt_term" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="appt_term_academic">Academic Year</label>
                    <input type="radio" id="appt_term_summer" value="Summer" v-model="form.appt_term" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="appt_term_summer">Summer</label>
                  </div>
                </div>
                <div class="col-md-4">
                  <label for="start_date" class="input-label required">Start Date</label>
                  <input type="date" id="start_date" v-model="form.start_date" :disabled="isDisabled" @change="validateDates" required>
                  <div v-if="startDateError" class="text-danger small mt-1">{{ startDateError }}</div>
                </div>
                <div class="col-md-4">
                  <label for="end_date" class="input-label required">End Date</label>
                  <input type="date" id="end_date" v-model="form.end_date" :disabled="isDisabled" @change="validateDates" required>
                  <div v-if="endDateError" class="text-danger small mt-1">{{ endDateError }}</div>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-4">
                  <label for="pto" class="input-label" :class="{'required': form.appt_term === 'Summer' && isRequiredForADV}">Personal Time Off Hours</label>
                  <input type="text" id="pto" v-model="form.pto" :readonly="form.appt_term === 'Academic Year'" :required="form.appt_term === 'Summer' && isRequiredForADV">
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-12">
                  <label for="job_description" class="input-label required">Job Description</label>
                  <textarea id="job_description" rows="10" maxlength="4000" v-model="form.job_description" :disabled="isDisabled" required></textarea>
                  <small>Job description is limited to 4000 characters.</small>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <div>
                    <label class="radio-check-main-label" :class="{'required': isRequiredForADV}">Is this a training grant?</label>
                  </div>
                  <div>
                    <input type="radio" id="training_grant_yes" value="Yes" v-model="form.training_grant" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="training_grant_yes">Yes</label>
                    <input type="radio" id="training_grant_no" value="No" v-model="form.training_grant" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="training_grant_no">No</label>
                  </div>
                </div>
                <div class="col-md-6">
                  <div>
                    <label :class="{'required': isRequiredForADV}">Student Grad Group</label>
                  </div>
                  <div>
                    <input type="text" id="grad_group" v-model.trim="form.grad_group" :disabled="isDisabled" :required="isRequiredForADV">
                  </div>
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
              <legend  class="w-auto">Advising Use Only</legend>
              <div class="row">
                <div class="col-md-6">
                  <label for="salary" class="input-label" :class="{'required': isRequiredForADV}">Proposed Salary</label>
                  <input type="text" id="salary" v-model.trim="form.salary" :disabled="form.status === 'completed' || form.status === 'rejected' || form.status === 'pi_approved'" :required="isRequiredForADV">
                </div>
                <div class="col-md-6">
                  <div>
                    <label class="radio-check-main-label" :class="{'required': isRequiredForADV}">PEP Status</label>
                  </div>
                  <div>
                    <input type="radio" id="pep_required" value="Required" v-model="form.pep_status" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="pep_required">Required</label>
                    <input type="radio" id="pep_notrequired" value="Not Required" v-model="form.pep_status" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="pep_notrequired">Not Required</label>
                    <input type="radio" id="pep_pending" value="Pending" v-model="form.pep_status" :disabled="isDisabled" :required="isRequiredForADV">
                    <label class="radio-check-label" for="pep_pending">Pending</label>
                  </div>
                </div>
              </div>
              <div class="row mt-3">
                <div class="col-md-6">
                  <label for="gsr_address" class="input-label">GSR Address</label>
                  <textarea id="gsr_address" rows="3" v-model="form.gsr_address" :disabled="form.status === 'completed' || form.status === 'rejected' || form.status === 'pi_approved'"></textarea>
                </div>
                <div class="col-md-6">
                  <label for="pep_comment" class="input-label">Additional Comment for PEP</label>
                  <textarea id="pep_comment" rows="3" v-model="form.pep_comment" :disabled="isDisabled"></textarea>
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
            <fieldset v-if="!accessLevels.level0s && showPiApprovalCheckbox" class="form-group mt-2">
              <legend  class="w-auto">PI Approval</legend>
              <div class="row">
                <div class="col-md-12">
                  <input type="checkbox" id="approved_pi" value="1" v-model="approvedPI" :disabled="(curlRole === 'editor' && curlTeam !== 'adv')">
                  <label class='radio-check-label' for='approved_pi'>PI Approved</label>
                  <div class="form-text">Check this box when the PI has verbally approved the application.</div>
                </div>
              </div>
            </fieldset>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" @click="closeModal">Close</button>
            <button v-if="showWorkflowSaveButton" type="submit" class="btn btn-primary btn-sm" :name="workflowSaveButtonName">{{ workflowSaveButtonText }}</button>
            <a v-if="showOfferLetterPreview" class="btn btn-primary btn-sm" :href="baseurl+'/app-preview.php?sn='+form.sn+'&pi=false'" target="_blank">Preview Offer Letter</a>
            <button v-if="showSendPiPreviewButton" type="submit" class="btn btn-primary btn-sm" name="send-pi-app" >Send Offer Letter Preview to PI</button>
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
  name: 'GsrUpdateModal',
  components: {
    ApplicationHistory
  },
  mixins: [updateModalMixin],

  data() {
    return {
      workflowSteps: [
        { id: 1, label: 'New' },
        { id: 2, label: 'Account Manager Reviewed' },
        { id: 3, label: 'Advisor Reviewed' },
        { id: 4, label: 'PI Reviewed' },
        { id: 5, label: 'DocuSign Initiated' },
        { id: 6, label: 'Signatures Completed' }
      ],
      approvedPI: false,
      startDateError: '',
      endDateError: ''
    };
  },

  watch: {
    'form.start_date'() {
      this.updateCalculatedPTO();
    },
    'form.end_date'() {
      this.updateCalculatedPTO();
    },
    'form.appt_term'() {
      this.updateCalculatedPTO();
      this.startDateError = '';
      this.endDateError = '';
      if (this.form.start_date || this.form.end_date) {
        this.validateDates();
      }
    }
  },

  methods: {
    initializeForm(record) {
      this.resetSharedModalState();
      this.startDateError = '';
      this.endDateError = '';
      if (!record || !Object.keys(record).length) {
        this.form = {};
        this.approvedPI = false;
        return;
      }
      this.form = this.cloneSelectedRecord(record);
      this.approvedPI = Number(record.approved_pi) === 1;
      this.initializeAdditionalFunding();
      if (!this.form.pto && this.form.appt_term === 'Academic Year') {
        this.$nextTick(() => {
          this.form.pto = this.calculatedPTO;
        });
      }
    },
    resetLocalState() {
      this.selectedFunding = [];
      this.otherAdditionalFunding = false;
      this.otherAdditionalFundingText = '';
      this.approvedPI = false;
      this.startDateError = '';
      this.endDateError = '';
    },
    addAccount() {
      this.splitAccounts = [...this.splitAccounts, ''];
      this.splitPercentages = [...this.splitPercentages, ''];
    },
    removeAccount(index) {
      this.splitAccounts = this.splitAccounts.filter((_, i) => i !== index);
      this.splitPercentages = this.splitPercentages.filter((_, i) => i !== index);
    },
    updateSplitAccount(index, value) {
      const accounts = [...this.splitAccounts];
      accounts[index] = value;
      this.splitAccounts = accounts;
    },
    updateSplitPercentage(index, value) {
      const percentages = [...this.splitPercentages];
      percentages[index] = value;
      this.splitPercentages = percentages;
    },
    submitForm(e) {
      if (!this.validateFunding()) {
        return;
      }
      if (!this.validateDates()) {
        this.$nextTick(() => {
          const firstError = this.startDateError ? document.getElementById('start_date') : document.getElementById('end_date');
          if (firstError) {
            firstError.focus();
          }
        });
        return;
      }
      const submitterName = e.submitter?.name || 'save-app';
      let approvedAM = Number(this.form?.approved_am) === 1 ? 1 : 0;
      let approvedAdvising = Number(this.form?.approved_advising) === 1 ? 1 : 0;
      let approvedPI = null;
      let action = 'save';
      switch (submitterName) {
        case 'approve-am':
          approvedAM = 1;
          approvedAdvising = 0;
          approvedPI = null;
          action = 'save';
          break;
        case 'approve-advisor':
          approvedAM = Number(this.form?.approved_am) === 1 ? 1 : 0;
          approvedAdvising = 1;
          approvedPI = this.approvedPI ? 1 : null;
          action = 'save';
          break;
        case 'approve-pi':
          approvedAM = Number(this.form?.approved_am) === 1 ? 1 : 0;
          approvedAdvising = Number(this.form?.approved_advising) === 1 ? 1 : 0;
          approvedPI = this.approvedPI ? 1 : 0;
          action = 'save';
          break;
        case 'send-pi-app':
          approvedAM = Number(this.form?.approved_am) === 1 ? 1 : 0;
          approvedAdvising = Number(this.form?.approved_advising) === 1 ? 1 : 0;
          approvedPI = null;
          action = 'send_preview';
          break;
        case 'docusign-app':
          approvedAM = 1;
          approvedAdvising = 1;
          approvedPI = 1;
          action = 'docusign';
          break;
      }
      const additionalFunding = this.buildAdditionalFunding();
      const taPercentage = this.selectedFunding.includes('TAship') ? this.form.ta_percentage || '' : '';
      const payload = {
        mode: action,
        sn: this.form.sn,
        sid: this.form.sid,
        pi_fname: this.form.pi_fname,
        pi_lname: this.form.pi_lname,
        pi_title: this.form.pi_title,
        pi_email: this.form.pi_email,
        pi_dept: this.form.depid,
        gsr_fname: this.form.gsr_fname,
        gsr_lname: this.form.gsr_lname,
        gsr_fullname: `${this.form.gsr_fname || ''} ${this.form.gsr_lname || ''}`.trim(),
        gsr_email: this.form.gsr_email,
        worksite: this.form.worksite,
        appt_type: this.form.appt_type,
        fte_percentage: this.form.fte_percentage,
        hpw: this.form.hpw,
        step: this.form.step,
        appt_term: this.form.appt_term,
        account_type: this.form.account_type,
        account: this.form.account,
        split_percentage: this.form.split_percentage,
        start_date: this.form.start_date,
        end_date: this.form.end_date,
        pto: this.form.pto,
        job_description: this.form.job_description,
        training_grant: this.form.training_grant,
        grad_group: this.form.grad_group,
        additional_funding: additionalFunding,
        ta_percentage: taPercentage,
        approved_am: approvedAM,
        approved_ad: approvedAdvising,
        approved_pi: approvedPI,
        salary: this.form.salary,
        gsr_address: this.form.gsr_address,
        pep_status: this.form.pep_status,
        pep_comment: this.form.pep_comment
      };
      this.hideModal();
      this.$emit('save', payload);
    },
    closeModal() {
      this.resetLocalState();
      this.resetSharedModalState();
      this.$emit('close');
    },
    updateCalculatedPTO() {
      if (this.form.appt_term === 'Academic Year') {
        this.form.pto = this.calculatedPTO;
      }
    },
    validateDates() {
      this.startDateError = '';
      this.endDateError = '';
      const term = this.form.appt_term;
      const startValue = this.form.start_date;
      const endValue = this.form.end_date;
      if (!term) {
        return true;
      }
      let valid = true;
      const getDateParts = (value) => {
        if (!value) {
          return null;
        }
        const [year, month, day] = value.split('-').map(Number);
        return {year, month, day, monthDay: `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`};
      };
      const start = getDateParts(startValue);
      const end = getDateParts(endValue);
      if (term === 'Academic Year') {
        const validStartDates = ['01-01', '04-01', '07-01', '10-01'];
        const validEndDates = ['03-31', '06-30', '09-30', '12-31'];
        if (start && !validStartDates.includes(start.monthDay)) {
          this.startDateError = 'For Academic Year appointments, the start date must be January 1, April 1, July 1, or October 1.';
          valid = false;
        }
        if (end && !validEndDates.includes(end.monthDay)) {
          this.endDateError = 'For Academic Year appointments, the end date must be March 31, June 30, September 30, or December 31.';
          valid = false;
        }
      }
      if (term === 'Summer') {
        if (start) {
          const summerStart = `${start.year}-06-01`;
          const summerEnd = `${start.year}-09-30`;
          if (startValue < summerStart || startValue > summerEnd) {
            this.startDateError = 'For Summer appointments, the start date must be between June 1 and September 30.';
            valid = false;
          }
        }
        if (end) {
          const summerStart = `${end.year}-06-01`;
          const summerEnd = `${end.year}-09-30`;
          if (endValue < summerStart || endValue > summerEnd) {
            this.endDateError = 'For Summer appointments, the end date must be between June 1 and September 30.';
            valid = false;
          }
        }
        if (start && end && start.year !== end.year) {
          this.endDateError = 'For Summer appointments, the start and end dates must be within the same summer.';
          valid = false;
        }
      }
      if (!this.isEndDateAfterStartDate(startValue, endValue)) {
        this.endDateError = 'End date must be later than the start date.';
        valid = false;
      }
      return valid;
    },
  },

  computed: {
    splitAccounts: {
      get() {
        return this.form.account ? String(this.form.account).split(';') : [];
      },
      set(value) {
        this.form.account = value.join(';');
      }
    },
    splitPercentages: {
      get() {
        return this.form.split_percentage ? String(this.form.split_percentage).split(';') : [];
      },
      set(value) {
        this.form.split_percentage = value.join(';');
      }
    },
    validationStage() {
      const status = String(this.form?.status || '').trim().toLowerCase();
      if (!status || status === 'rejected') {
        return null;
      }
      if (this.workflowCurrentStep >= 3) {
        return 'adv';
      }
      if (this.workflowCurrentStep === 2) {
        return 'am';
      }
      return null;
    },
    isRequiredForAM() {
      return (this.validationStage === 'am' || this.validationStage === 'adv');
    },
    isRequiredForADV() {
      return this.validationStage === 'adv';
    },
    calculatedPTO() {
      if (this.form.appt_term === 'Academic Year' && this.form.start_date && this.form.end_date) {
        const startDate = new Date(this.form.start_date);
        const endDate = new Date(this.form.end_date);
        const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
        return months > 0 ? months : 0;
      }
      return '';
    },
    workflowCurrentStep() {
      const record = this.form || {};
      const status = String(record.status || '').trim().toLowerCase();
      const approvedAm = Number(record.approved_am) === 1;
      const approvedAdvising = Number(record.approved_advising) === 1;
      const sentPreview = Number(record.sent_preview) === 1;
      const changeRequest = Number(record.change_request) === 1;
      const hasSentPreviewDate = record.sent_pdate !== null && record.sent_pdate !== undefined && String(record.sent_pdate).trim() !== '';
      if (status === 'new') {
        return 2;
      }
      if (status === 'reviewed' && approvedAm && !approvedAdvising) {
        return 3;
      }
      if (status === 'reviewed' && approvedAm && approvedAdvising && ((!sentPreview && !changeRequest && !hasSentPreviewDate) || changeRequest)) {
        return 3;
      }
      if (status === 'reviewed' && sentPreview && !changeRequest) {
        return 4;
      }
      if (status === 'pi_approved' || status === 'pending'
      ) {
        return 5;
      }
      if (status === 'completed') {
        return 6;
      }
      return 2;
    },
    showPiInfo() {
      return (this.workflowCurrentStep === 4 && (Number(this.form?.sent_preview) === 1 || Number(this.form?.change_request) === 1));
    },
    piTooltip() {
      const sentPreview = Number(this.form?.sent_preview) === 1;
      const changeRequest = Number(this.form?.change_request) === 1;
      if (changeRequest) {
        return 'The PI requested a change for the application.';
      }
      if (sentPreview) {
        return 'A preview of the offer letter was sent to the PI.';
      }
      return '';
    },
    docuSignTooltip() {
      if (this.form.status === 'pi_approved') {
        return 'DocuSign not initiated yet.';
      }
      if (this.form?.signers?.signers === 'NA' && this.form.status === 'pending') {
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
    isAccountManagerStage() {
      return this.form?.status === 'new';
    },
    isAdvisorStage() {
      const record = this.form || {};
      const status = String(record.status || '').trim().toLowerCase();
      const approvedAm = Number(record.approved_am) === 1;
      const sentPreview = Number(record.sent_preview) === 1;
      const changeRequest = Number(record.change_request) === 1;
      const hasSentPreviewDate = record.sent_pdate !== null && record.sent_pdate !== undefined && String(record.sent_pdate).trim() !== '';
      return (status === 'reviewed' && approvedAm && ((!sentPreview && !changeRequest && !hasSentPreviewDate) || changeRequest));
    },
    isAwaitingPiPreviewStage() {
      const record = this.form || {};
      const status = String(record.status || '').trim().toLowerCase();
      const approvedAm = Number(record.approved_am) === 1;
      const approvedAdvising = Number(record.approved_advising) === 1;
      const sentPreview = Number(record.sent_preview) === 1;
      const changeRequest = Number(record.change_request) === 1;
      const hasSentPreviewDate = record.sent_pdate !== null && record.sent_pdate !== undefined && String(record.sent_pdate).trim() !== '';
      return (status === 'reviewed' && approvedAm && approvedAdvising && ((!sentPreview && !changeRequest && !hasSentPreviewDate) || changeRequest));
    },
    isPiReviewStage() {
      return (this.workflowCurrentStep === 4 && this.form?.status === 'reviewed');
    },
    hasOrgSalary() {
      return (this.form?.orgsalary !== null && this.form?.orgsalary !== '');
    },
    showPiApprovalCheckbox() {
      return (!this.viewerMode && String(this.form?.status || '').trim().toLowerCase() === 'reviewed' && Number(this.form?.approved_am) === 1 && Number(this.form?.approved_pi) !== 1);//this.isAdvisorStage
    },
    showWorkflowSaveButton() {
      const status = String(this.form?.status || '').trim().toLowerCase();
      if(this.viewerMode || status === 'pending' || status === 'completed' || status === 'rejected' || status === 'pi_approved'){
        return false;
      }
      if(this.isAccountManagerStage){
        return true;
      }
      if(this.isAdvisorStage){
        return true;
      }
      if(this.isPiReviewStage){
        return (Number(this.form?.approved_pi) !== 1 && Boolean(this.approvedPI));
      }
      return false;
    },
    workflowSaveButtonText() {
      if (this.isAccountManagerStage) {
        return 'Save Account Manager Approval';
      }
      if (this.isAdvisorStage) {
        return 'Save Advisor Approval';
      }
      if (this.isPiReviewStage) {
        return 'Save PI Approval';
      }
      return 'Save';
    },
    workflowSaveButtonName() {
      if (this.isAccountManagerStage) {
        return 'approve-am';
      }
      if (this.isAdvisorStage) {
        return 'approve-advisor';
      }
      if (this.isPiReviewStage) {
        return 'approve-pi';
      }
      return 'save-app';
    },
    showOfferLetterPreview() {
      return (!this.viewerMode && this.isAwaitingPiPreviewStage && this.hasOrgSalary);
    },
    showSendPiPreviewButton() {
      return (!this.viewerMode && this.isAwaitingPiPreviewStage && this.hasOrgSalary);
    },
    showDocuSignButton() {
      const status = String(this.form?.status || '').trim().toLowerCase();
      return (!this.viewerMode && status !== 'pending' && status !== 'completed' && status !== 'rejected' && (status === 'pi_approved' || (status === 'reviewed' && Number(this.form?.approved_am) === 1 && Boolean(this.approvedPI))));
    }
  },
};
</script>