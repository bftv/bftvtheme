
(function (Drupal, once) {

  Drupal.behaviors.postdocDocusign = {

    attach: function (context) {

      once(
        'postdoc-docusign',
        '.postdoc-generate-docusign',
        context
      ).forEach(function (link) {

        link.addEventListener('click', function (event) {

          event.preventDefault();

          if (link.dataset.processing === 'true') {
            return;
          }

          const sid = link.dataset.sid;

          const form = document.getElementById(
            'postdoc-docusign-generate-form'
          );

          const sidInput = document.getElementById(
            'postdoc-docusign-sid'
          );

          const submitButton = document.getElementById(
            'postdoc-docusign-submit'
          );

          if (!form || !sidInput || !submitButton) {
            alert('DocuSign generation form is unavailable.');
            return;
          }

          const confirmed = confirm(
            'Are you sure you want to generate DocuSign ' +
            'for application #' + sid + '?'
          );

          if (!confirmed) {
            return;
          }

          link.dataset.processing = 'true';
          link.textContent = 'Generating DocuSign...';
          link.style.pointerEvents = 'none';

          sidInput.value = sid;

          form.requestSubmit(submitButton);

        });

      });

    }

  };

})(Drupal, once);
