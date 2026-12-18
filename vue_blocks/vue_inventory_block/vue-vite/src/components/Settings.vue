<template>
  <div class="container-fluid">
    <app-status
      :loading="loading"
      :screenmsg="screenmsg"
      :screenmsgtype="screenmsgtype"
      :screenmsgicon="screenmsgicon"
      :authenticated="authenticated"
      :showAdminContact="showAdminContact"
      @authenticate="authenticate"
    />
    <div v-if="accessLevels.level5">
      <div class="row">
        <div class="col-md-12">
          <fieldset  class="form-group">
            <legend>Global Settings</legend>
            <form method="post" @submit.prevent="updateSettings">
              <div class="row m-2">
                <div v-if="curlDev == 1" class="col-md-4">
                  <label for="baseurl" class="input-label required">Base URL <span class="fs-6">(Back-End)</span></label>
                  <input type="text" id="baseurl" name="baseurl" :value="listData.base_url" required>
                </div>
                <div v-else class="col-md-4">
                  <label class="input-label">Base URL <span class="fs-6">(Back-End)</span></label>
                  <span>{{ listData.base_url }}</span>
                </div>
                <div class="col-md-4">
                  <label for="superadminad" class="input-label required">SuperAdmin AD Group</label>
                  <input type="text" id="superadminad" name="superadminad" :value="listData.superadmin_adgrp" required>
                </div>
                <div class="col-md-4">
                  <label for="loopnum" class="input-label required">Recursive Loop Protection</label>
                  <input type="number" id="loopnum" name="loopnum" :value="listData.ad_recursive_loop" required>
                </div>
              </div>
              <div class="row m-2">
                <div v-if="curlDev == 1" class="col-md-6">
                  <label for="mgmtlink" class="input-label required">Management Link <span class="fs-6">(Front-End)</span></label>
                  <input type="text" id="mgmtlink" name="mgmtlink" :value="listData.mgmt_link" required>
                </div>
                <div v-else class="col-md-6">
                   <label class="input-label required">Management Link <span class="fs-6">(Front-End)</span></label>
                  <span>{{ listData.mgmt_link }}</span>
                </div>
                <div class="col-md-6">
                  <label for="genericemail" class="input-label required">Generic E-mail</label>
                  <input type="email" id="genericemail" name="genericemail" :value="listData.generic_email" required>
                </div>
              </div>
              <div class="row m-2">
                <div class="col-md-12"><small>Only the <strong>developer</strong> can change the base URL and the management link. The SuperAdmin AD Group should exactly match the name of the group on AD. It is case-sensitive.</small></div>
                <div class="col-md-12 text-end">
                  <button type="submit" class="btn btn-primary btn-sm">Update</button>
                </div>
              </div>
            </form>
          </fieldset>
        </div>
      </div>
    </div>
    <div v-else>
      <div class="alert alert--error">
        <i class="far fa-times-circle fa-2x alert--error-icon"></i> You are not authorized to view this page.
      </div>
    </div>
  </div>
</template>

<script>
  import axios from 'axios';
  import { globalMixin } from '../mixins/globalMixin.js';
  import AppStatus from './parts/AppStatus.vue';
  export default {
    components: {
      AppStatus
    },
    mixins: [globalMixin],
    name: 'Settings',

    mounted: function(){
      const url = this.baseurl+'/settings-get.php'
      this.getDataList(url, 'settings')
    },
    methods: {
      updateSettings(e) {
        e.preventDefault();
        this.loading = true;
        var burl = '';
        var mlink = '';
        if(document.getElementById('baseurl')){
          burl = document.getElementById('baseurl').value;
        }
        if(document.getElementById('mgmtlink')){
          mlink = document.getElementById('mgmtlink').value;
        }
        var gemail = document.getElementById('genericemail').value;
        var sad = document.getElementById('superadminad').value;
        var lp = document.getElementById('loopnum').value;
        axios.post(this.baseurl+'/settings-update.php', {
          baseurl: burl, mgmt_link: mlink, genericemail: gemail, superadminad: sad, loopnum: lp
        },{
          headers: { 'Content-Type': 'application/json' }
        }).then(response => { console.log(response);
          this.screenmsg = response.data.message,
          this.screenmsgtype = "success",
          this.screenmsgicon = this.successicon,
          this.listData = response.data.dataList
        }).catch(error => { console.log(error);
          this.showAdminContact = error.response?.status !== 409;
        if(error.response?.data?.message){
          this.screenmsg = error.response.data.message
        } else {
          this.screenmsg = error.message
        }
        this.screenmsgtype = "error",
        this.screenmsgicon = this.erroricon,
        this.code = error.response?.status
        }).finally(() => {
          this.loading = false;
        });
        window.scrollTo(0, 400);
      }
    }
  };
</script>

<style scoped>


</style>