const SKIP = 'script,style,noscript,textarea,select,svg,mark.wh-mark,[contenteditable]:not([contenteditable="false"])';
let words = [], regex = null, timer = null;

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');

function build(list) {
  // longest words first, so shorter ones don't override them
  words = list.map(w => ({ ...w, word: w.word.trim() }))
    .filter(w => w.word)
    .sort((a, b) => b.word.length - a.word.length);
  const edge = '[\\p{L}\\p{M}\\p{N}_]';
  const parts = words.map(w => w.exact
    ? `((?<!${edge})${escape(w.word)}(?!${edge}))`
    : `(${escape(w.word)})`);
  regex = parts.length ? new RegExp(parts.join('|'), 'giu') : null;
}

// black or white text depending on background brightness
function textColor(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114 > 128000 ? '#000' : '#fff';
}

function highlight() {
  if (!regex || !document.body || document.designMode === 'on') return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement && !node.parentElement.closest(SKIP)) nodes.push(node);
  }
  for (const node of nodes) {
    const text = node.nodeValue;
    const result = document.createDocumentFragment();
    let last = 0;
    for (const match of text.matchAll(regex)) {
      const item = words[match.slice(1).findIndex(g => g !== undefined)];
      const mark = document.createElement('mark');
      mark.className = 'wh-mark';
      mark.textContent = match[0];
      mark.dataset.wh = item.id;
      if (item.note) mark.title = item.note;
      mark.style.cssText = `background:${item.color}!important;color:${textColor(item.color)}!important;padding:0!important`;
      result.append(text.slice(last, match.index), mark);
      last = match.index + match[0].length;
    }
    if (last) {
      result.append(text.slice(last));
      node.replaceWith(result);
    }
  }
}

function clear() {
  for (const mark of document.querySelectorAll('mark.wh-mark')) {
    const parent = mark.parentNode;
    mark.replaceWith(mark.textContent);
    parent.normalize();
  }
}

// watch for content the page loads later
const observer = new MutationObserver(() => {
  if (!timer) timer = setTimeout(run, 600);
});

function run() {
  timer = null;
  observer.disconnect();
  highlight();
  report();
  if (regex && document.body) {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
}

async function load() {
  const data = await browser.storage.local.get(['words', 'enabled']);
  clearTimeout(timer);
  observer.disconnect();
  clear();
  build(data.enabled === false ? [] : data.words || []);
  run();
}

browser.storage.onChanged.addListener(changes => {
  if (changes.words || changes.enabled) load();
});
load();

// match counting and navigation (visible matches only)
function found(id) {
  return [...document.querySelectorAll('mark.wh-mark')].filter(m =>
    (!id || m.dataset.wh === id) && m.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }));
}

function report() {
  const counts = {};
  for (const m of found()) counts[m.dataset.wh] = (counts[m.dataset.wh] || 0) + 1;
  browser.runtime.sendMessage({ type: 'counts', counts }).catch(() => {});
}

function focusMatch(mark) {
  for (const old of document.querySelectorAll('.wh-current')) {
    old.classList.remove('wh-current');
    old.style.removeProperty('outline');
  }
  if (!mark) return;
  mark.classList.add('wh-current');
  mark.style.setProperty('outline', '3px solid #ff5c00', 'important');
  mark.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

browser.runtime.onMessage.addListener(msg => {
  if (msg.type === 'report') report();
  if (msg.type === 'goto') focusMatch(found(msg.id)[msg.index]);
  if (msg.type === 'blur') focusMatch();
});
