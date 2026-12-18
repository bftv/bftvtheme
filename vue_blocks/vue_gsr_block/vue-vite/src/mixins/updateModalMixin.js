export const updateModalMixin = {
  props: {
    selectedRecord: {
      type: Object,
      required: true
    },
    departments: {
      type: Array,
      default: () => []
    },
    accessLevels: {
      type: Object,
      default: () => ({})
    },
    selectedHistory: {
      type: Array,
      default: () => []
    },
    historyLoading: {
      type: Boolean,
      default: false
    },
    historyError: {
      type: [String, null],
      default: null
    },
    convertDateFormat: {
      type: Function,
      required: true
    },
    statusAnalyzer: {
      type: Function,
      required: true
    },
    statusAnalyzerOther: {
      type: Function,
      required: true
    },
    curlRole: {
      type: String,
      default: ''
    },
    curlTeam: {
      type: String,
      default: ''
    },
    viewerMode: {
      type: Boolean,
      default: false
    },
    baseurl: {
      type: String,
      default: ''
    }
  },

  emits: [
    'save',
    'close'
  ],

  data() {
    return {
      form: {},
      selectedFunding: [],
      otherAdditionalFunding: false,
      otherAdditionalFundingText: '',
      fundingError: '',
    };
  },

  watch: {
    selectedRecord: {
      immediate: true,
      deep: true,
      handler(record) {
        this.initializeForm(record);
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
      this.initializeAdditionalFunding();
    },
    cloneSelectedRecord(record) {
      return JSON.parse(JSON.stringify(record));
    },
    isEndDateAfterStartDate(startDate, endDate) {
      if (!startDate || !endDate) {
        return true;
      }
      return endDate > startDate;
    },
    resetSharedModalState() {
      this.selectedFunding = [];
      this.otherAdditionalFunding = false;
      this.otherAdditionalFundingText = '';
      this.fundingError = '';
      this.logsOpen = false;
      this.logType = '';
    },
    initializeAdditionalFunding() {
      this.selectedFunding = [];
      this.otherAdditionalFunding = false;
      this.otherAdditionalFundingText = '';
      if (!this.form?.additional_funding) {
        return;
      }
      const fundingItems = String(this.form.additional_funding).split(',').map(item => item.trim()).filter(Boolean);
      const knownFunding = ['None', 'External Fellowship', 'Internal Fellowship', 'TAship'];
      fundingItems.forEach(item => {
        if (knownFunding.includes(item)) {
          this.selectedFunding.push(item);
        } else {
          this.otherAdditionalFunding = true;
          this.otherAdditionalFundingText = item;
        }
      });
    },
    handleFundingChange(changedValue) {
      this.fundingError = '';
      if (changedValue === 'None' && this.selectedFunding.includes('None')) {
        this.selectedFunding = ['None'];
        this.otherAdditionalFunding = false;
        return;
      }
      if (changedValue !== 'None' && this.selectedFunding.includes(changedValue)) {
        this.selectedFunding = this.selectedFunding.filter(item => item !== 'None');
      }
    },
    handleOtherFundingChange() {
      this.fundingError = '';
      if (this.otherAdditionalFunding) {
        this.selectedFunding = this.selectedFunding.filter(item => item !== 'None');
      }
    },
    validateFunding() {
      this.fundingError = '';
      const hasKnownFunding = this.selectedFunding.length > 0;
      const hasOtherFunding = this.otherAdditionalFunding && this.otherAdditionalFundingText.trim() !== '';
      if (!hasKnownFunding && !this.otherAdditionalFunding) {
        this.fundingError = 'Please select at least one additional funding option.';
        return false;
      }
      if (this.otherAdditionalFunding && !hasOtherFunding) {
        this.fundingError = 'Please enter the other funding source.';
        return false;
      }
      return true;
    },
    buildAdditionalFunding() {
      const funding = [...this.selectedFunding];
      if (this.otherAdditionalFunding && this.otherAdditionalFundingText.trim()) {
        funding.push(this.otherAdditionalFundingText.trim());
      }
      return funding.join(', ');
    },
    hideModal() {
      if (!this.$refs.modal) {
        return;
      }
      const modal = bootstrap.Modal.getInstance(this.$refs.modal);
      if (modal) {
        modal.hide();
      }
    },
    getWorkflowStepClass(stepId) {
      if (this.workflowIsCompleted) {
        return 'completed';
      }
      if (stepId < this.workflowCurrentStep) {
        return 'completed';
      }
      if (stepId === this.workflowCurrentStep) {
        return 'current';
      }
      return 'pending';
    },
  },

  computed: {
    isDisabled() {
      const status = String(this.form?.status || '').trim().toLowerCase();
      return (status === 'completed' || status === 'rejected');
    },
    workflowIsCompleted() {
      return (String(this.form?.status || '').trim().toLowerCase() === 'completed');
    },
  }
};