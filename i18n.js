// switchable UI language on top of the standard _locales files
let messages = {};
const t = key => messages[key]?.message ?? key;

function translate(root) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-title]')) el.title = t(el.dataset.title);
  for (const el of root.querySelectorAll('[data-placeholder]')) {
    el.placeholder = t(el.dataset.placeholder);
    el.setAttribute('aria-label', el.placeholder);
  }
}

async function setLanguage() {
  const select = $('lang');
  const ui = browser.i18n.getUILanguage();
  const detected = [...select.options].find(o => ui.startsWith(o.value.slice(0, 2)));
  const code = select.value === 'auto' ? detected?.value || 'en' : select.value;
  messages = await (await fetch(`_locales/${code}/messages.json`)).json();
  document.documentElement.lang = code.replace('_', '-');
  translate(document);
  browser.sidebarAction.setTitle({ title: t('extName') });
  browser.browserAction.setTitle({ title: t('extName') });
  render();
}
