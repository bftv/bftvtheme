import axios from 'axios';
export var navmixin = {
  data: function() {
    return {
      username: drupalSettings.assignments.username,
      email: drupalSettings.assignments.useremail,
      role: drupalSettings.assignments.role,
      //token: drupalSettings.assignments.token,
      curlCode: '',
      curlRole: '',
      curlName: '',
      curlDep: '',
      curlTeam: '',
      authenticated: '',
      authText: '',
      accesslevel0s: false,
      accesslevel0r: false,
      accesslevel0: false,
      accesslevel1: false,
      accesslevel2: false,
      viewermode: false,
    }
  },
  beforeMount: function(){
    axios.post('https://web.bftv.ucdavis.edu/gsr/session.php', {
      crossDomain: true,
      //loginid: this.username,
      //token: this.token,
      readToken: this.readToken,
      email: this.email,
      headers: {
        'Content-Type': 'application/json'
      }
    }).then(response => {
        this.curlCode = response.data.response
        if(this.curlCode == 1 || this.curlCode == 3){
          this.curlRole = response.data.userrole,
          this.curlName = response.data.username,
          this.curlDep = response.data.userdep,
          this.curlTeam = response.data.userteam,
          this.authenticated = response.data.authenticated,
          this.check_auth()
          if(this.curlRole == 'superadmin'){
            this.accesslevel0s = false;
            this.accesslevel0r = true;
            this.accesslevel0 = true;
            this.accesslevel1 = true;
            this.accesslevel2 = true;
          } else if(this.curlRole == 'orgadmin'){
            this.accesslevel0s = false;
            this.accesslevel0r = true;
            this.accesslevel0 = true;
            this.accesslevel1 = true;
            this.accesslevel2 = false;
          } else if(this.curlRole == 'editor'){
            this.accesslevel0s = false;
            this.accesslevel0r = false;
            this.accesslevel0 = true;
            this.accesslevel1 = false;
            this.accesslevel2 = false;
          } else if(this.curlRole == 'viewer'){
            this.accesslevel0s = false;
            this.accesslevel0r = true;
            this.accesslevel0 = false;
            this.accesslevel1 = false;
            this.accesslevel2 = false;
          } else if(this.curlRole == 'submitter'){
            this.accesslevel0s = true;
            this.accesslevel0r = false;
            this.accesslevel0 = false;
            this.accesslevel1 = false;
            this.accesslevel2 = false;
          }
          if(this.curlRole == 'orgreportadmin' || this.curlRole == 'labadmin' || this.curlRole == 'labreportadmin' || this.curlRole == 'submitter'){
            this.viewermode = true;
          }
        } else {
          this.curlRole = 'anonymous'
        }
    }).catch(error => {
      console.log(error)
    });
  },
  methods: {
    returnRole(){
      return this.curlRole;
    },
    check_auth(){
      if(this.authenticated){
        this.authText = 'Authenticated'
      } else {
        this.authText = 'not authenticated'
      }
    },
    roleAnalyser(role){
      var crole;
      if(role == 'superadmin'){
        crole = 'SuperAdmin'
      } else if(role == 'orgadmin'){
        crole = 'OrgAdmin'
      } else if(role == 'editor'){
        crole = 'Editor'
      } else if(role == 'viewer'){
        crole = 'Viewer'
      } else if(role == 'submitter'){
        crole = 'Submitter'
      } else {
        crole = 'none'
      }
      return crole;
    },
    authenticate(){
      const w = 600;
      const h = 800;
      const frontendOrigin = window.location.origin;
      const url = this.baseurl + '/auth.php?origin=' + encodeURIComponent(frontendOrigin);
      const LeftPosition = screen.width ? (screen.width - w) / 2 : 0;
      const TopPosition = screen.height ? (screen.height - h) / 2 : 0;
      const settings = 'height=' + h + ',width=' + w + ',top=' + TopPosition + ',left=' + LeftPosition + ',scrollbars=yes,resizable';
      const popupWindow = window.open(url, 'CAS - Central Authentication Service', settings);

      const messageHandler = async (event) => {
        const backendOrigin = new URL(this.baseurl).origin;
        if(event.origin !== backendOrigin){
          return;
        }
        if(event.source !== popupWindow){
          return;
        }
        if(event.data === 'Authenticated.'){
          window.removeEventListener('message', messageHandler);
          if(popupWindow){
            popupWindow.close();
          }
          await this.$store.dispatch(
            'fetchUserData'
          );
          window.location.reload();
        } else if(event.data === 'Authentication failed.'){
          window.removeEventListener('message', messageHandler);
          if(popupWindow){
            popupWindow.close();
          }
        }
      };
      window.addEventListener('message', messageHandler);
    }
  }
}