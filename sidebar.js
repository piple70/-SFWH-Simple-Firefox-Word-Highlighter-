const COLORS = ['#ffe066', '#8ce99a', '#74c0fc', '#ffa8a8', '#d0a9f5', '#ffc078'];
const $ = id => document.getElementById(id);
let words = [], timer;
let tabId, frames = {}, current = null;

function save() {
  current = null;
  clearTimeout(timer);
  timer = setTimeout(() => browser.storage.local.set({ words, enabled: $('enabled').checked }), 350);
}

const send = (msg, frameId) =>
  browser.tabs.sendMessage(tabId, msg, frameId === undefined ? {} : { frameId }).catch(() => {});

// matches in one frame; an empty id means all words
const amount = (counts, id) => id ? counts[id] || 0 : Object.values(counts).reduce((a, b) => a + b, 0);
const total = id => Object.values(frames).reduce((sum, counts) => sum + amount(counts, id), 0);

function show(nav, id, label) {
  const count = total(id);
  nav.querySelector('span').textContent =
    current?.id === id && current.index < count ? `${current.index + 1} / ${count}` : label + count;
  for (const button of nav.querySelectorAll('button')) button.disabled = !count;
}

function render() {
  show($('total'), '', t('found'));
  for (const row of $('rows').children) show(row.querySelector('.nav'), row.dataset.id, '');
}

function step(id, dir) {
  const count = total(id);
  if (!count) return;
  const index = current?.id === id ? (current.index + dir + count) % count : dir > 0 ? 0 : count - 1;
  let rest = index;
  for (const [key, counts] of Object.entries(frames)) {
    const n = amount(counts, id);
    if (rest < n) {
      const frame = Number(key);
      if (current && current.frame !== frame) send({ type: 'blur' }, current.frame);
      send({ type: 'goto', id, index: rest }, frame);
      current = { id, index, frame };
      break;
    }
    rest -= n;
  }
  render();
}

function addRow(item) {
  const row = $('row').content.firstElementChild.cloneNode(true);
  translate(row);
  const [color, word, note] = row.querySelectorAll('input');
  const [partial, exact] = row.querySelectorAll('.seg button');
  const [prev, next] = row.querySelectorAll('.nav button');
  row.dataset.id = item.id;
  color.value = item.color;
  word.value = item.word;
  note.value = item.note;
  const press = () => {
    partial.setAttribute('aria-pressed', !item.exact);
    exact.setAttribute('aria-pressed', item.exact);
  };
  press();
  row.oninput = () => {
    Object.assign(item, { color: color.value, word: word.value, note: note.value });
    save();
  };
  partial.onclick = exact.onclick = e => {
    item.exact = e.currentTarget === exact;
    press();
    save();
  };
  row.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing && e.target.type === 'text') add();
  };
  row.querySelector('.del').onclick = () => {
    words.splice(words.indexOf(item), 1);
    row.remove();
    save();
  };
  prev.onclick = () => step(item.id, -1);
  next.onclick = () => step(item.id, 1);
  $('rows').append(row);
  render();
  return word;
}

function add() {
  const item = { id: crypto.randomUUID(), word: '', note: '', color: COLORS[words.length % COLORS.length], exact: false };
  words.push(item);
  addRow(item).focus();
}

async function refresh() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  tabId = tab.id;
  frames = {};
  current = null;
  render();
  send({ type: 'report' });
}

browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type !== 'counts' || sender.tab?.id !== tabId) return;
  frames[sender.frameId] = msg.counts;
  render();
});
browser.tabs.onActivated.addListener(refresh);
browser.tabs.onUpdated.addListener((id, info) => {
  if (id === tabId && info.status) refresh();
});

const [totalPrev, totalNext] = $('total').querySelectorAll('button');
totalPrev.onclick = () => step('', -1);
totalNext.onclick = () => step('', 1);
$('add').onclick = add;
$('enabled').onchange = save;
$('lang').onchange = () => {
  browser.storage.local.set({ lang: $('lang').value });
  setLanguage();
};
browser.storage.local.get(['words', 'enabled', 'lang']).then(async data => {
  words = data.words || [];
  $('enabled').checked = data.enabled !== false;
  $('lang').value = data.lang || 'auto';
  await setLanguage();
  for (const item of words) {
    item.id ||= crypto.randomUUID(); // words saved by older versions have no id
    addRow(item);
  }
  if (!words.length) add();
  save();
  refresh();
});
