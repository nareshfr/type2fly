'use strict';

const experienceNames = Object.freeze({ afterlight: 'Afterlight' });
for (const label of document.querySelectorAll('[data-afterlight-name]')) {
  label.textContent = experienceNames.afterlight;
}
if (document.body.hasAttribute('data-afterlight-page')) {
  document.title = experienceNames.afterlight + ' · Type2Fly';
  document.querySelector('.scene').setAttribute('aria-label', experienceNames.afterlight + ' environment preview');
}
