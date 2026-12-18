<template>
  <div>
    <the-navigation></the-navigation>

    <div v-if="loading" id="loading" class="mt-3">
      <div class="spinner-border text-secondary loader" role="status">
        <span class="sr-only">Loading...</span>
      </div>
    </div>

    <div v-if="screenmsg" class="mt-3">
      <div :class="'alert alert--' + screenmsgtype">
        <i :class="screenmsgicon"></i>

        {{ screenmsg }}

        <span v-if="screenmsgtype === 'error' && showAdminContact"><br/>
          Please contact one of the admins.
        </span>
      </div>
    </div>

    <div class="row mt-3">
      <div v-if="!authenticated" class="col-md-12 mb-3">
        <div class="alert alert--error">
          <i class="far fa-times-circle fa-2x alert--error-icon"></i>

          Your changes will not be saved as you are not authenticated to the server.

          <a href="#" @click.prevent="$emit('authenticate')">
            Click here
          </a>
          to authenticate.
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AppStatus',

  props: {
    loading: {
      type: Boolean,
      default: false
    },

    screenmsg: {
      type: String,
      default: ''
    },

    screenmsgtype: {
      type: String,
      default: ''
    },

    screenmsgicon: {
      type: String,
      default: ''
    },

    authenticated: {
      type: Boolean,
      default: true
    },

    showAdminContact: {
      type: Boolean,
      default: true
    }
  },

  emits: ['authenticate']
}
</script>