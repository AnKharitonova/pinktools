// Цветовая тема сохраняется между посещениями.
const themeToggle = document.getElementById('themeToggle');
const themeOptions = document.getElementById('themeOptions');
const themeChoices = [...document.querySelectorAll('.theme-option')];
const themeNames = ['pink', 'vanilla', 'pistachio', 'blue', 'lavender', 'peach'];

function applyTheme(theme) {
  const safeTheme = themeNames.includes(theme) ? theme : 'pink';
  document.documentElement.dataset.theme = safeTheme;
  themeChoices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === safeTheme)));
  const swatches = { pink:'#e9b4cc', vanilla:'#eadb9b', pistachio:'#c9d9a9', blue:'#b9d7e8', lavender:'#d0c1e5', peach:'#e8c4aa' };
  const themeColors = { pink:'#f8e8f0', vanilla:'#f8efc9', pistachio:'#e8f1d8', blue:'#e1eff7', lavender:'#eee7f7', peach:'#f8e9dc' };
  document.querySelector('.theme-dot').style.background = swatches[safeTheme];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[safeTheme]);
  try { localStorage.setItem('pink-tools-theme', safeTheme); } catch {}
}
try { applyTheme(localStorage.getItem('pink-tools-theme') || 'pink'); } catch { applyTheme('pink'); }

themeToggle.addEventListener('click', () => {
  const isOpen = !themeOptions.hidden;
  themeOptions.hidden = isOpen;
  themeToggle.setAttribute('aria-expanded', String(!isOpen));
});
themeChoices.forEach(button => button.addEventListener('click', () => {
  applyTheme(button.dataset.themeChoice);
  themeOptions.hidden = true;
  themeToggle.setAttribute('aria-expanded', 'false');
}));
document.addEventListener('click', event => {
  if (!event.target.closest('.theme-picker')) {
    themeOptions.hidden = true;
    themeToggle.setAttribute('aria-expanded', 'false');
  }
});

const input = document.getElementById('inputText');
const output = document.getElementById('outputText');
const inputCount = document.getElementById('inputCount');
const outputCount = document.getElementById('outputCount');
const delimiterField = document.getElementById('delimiter');
const delimiterSettings = document.getElementById('delimiterSettings');
const copyStatus = document.getElementById('copyStatus');
const convertButton = document.getElementById('convert');
const listSettings = document.getElementById('listSettings');
const articleSettings = document.getElementById('articleSettings');
const pageTitle = document.getElementById('pageTitle');
const inputHint = document.getElementById('inputHint');
let selectedDelimiter = null;
let currentMode = 'lists';
const delimiterButtons = [...document.querySelectorAll('.delimiter-btn')];

function getSelectedFormat() {
  return document.querySelector('input[name="format"]:checked')?.value || 'line';
}
function splitList(raw) {
  return raw.split(/[\n\r,:;|]+/);
}
function detectDelimiter(raw) {
  const match = raw.match(/[,;:|]/);
  return match ? match[0] : ',';
}
function pluralize(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'элемент';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'элемента';
  return 'элементов';
}
function updateInputCount() {
  if (currentMode === 'articles') {
    const count = input.value.split(/\r?\n/).filter(line => line.trim()).length;
    inputCount.textContent = `${count} ${pluralize(count)} в исходных данных`;
  } else {
    const count = splitList(input.value).filter(item => item.trim() !== '').length;
    inputCount.textContent = `${count} ${pluralize(count)}`;
  }
}

function convertList() {
  let items = splitList(input.value);
  if (document.getElementById('trim').checked) items = items.map(value => value.trim());
  items = items.filter(value => value.trim() !== '');
  if (document.getElementById('dedupe').checked) {
    const seen = new Set();
    items = items.filter(value => {
      const key = value.toLocaleLowerCase('ru');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  if (document.getElementById('sort').checked) items.sort((a, b) => a.localeCompare(b, 'ru', { sensitivity: 'base' }));
  if (document.getElementById('wrapItems').checked) {
    const prefix = document.getElementById('prefix').value;
    const suffix = document.getElementById('suffix').value;
    items = items.map(value => `${prefix}${value}${suffix}`);
  }
  const format = getSelectedFormat();
  const customDelimiter = delimiterField.value;
  const outputDelimiter = customDelimiter !== '' ? customDelimiter : (selectedDelimiter !== null ? selectedDelimiter : detectDelimiter(input.value));
  output.value = format === 'column' ? items.join('\n') : items.join(outputDelimiter);
  outputCount.textContent = `${items.length} ${pluralize(items.length)}`;
  copyStatus.textContent = '';
}

// Артикулы берём только из имени файла, не из пути к папке.
// Длина и первая цифра артикула не фиксированы. В имени может быть несколько
// артикулов через запятую; суффиксы после артикула (например, _2, (3), дата)
// не учитываются, потому что из каждого фрагмента берётся первое число.
function extractArticles(raw) {
  const found = [];
  const seen = new Set();
  const lines = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean);

  for (const line of lines) {
    // Убираем кавычки вокруг скопированного Windows-пути.
    const cleanLine = line.replace(/^['"]|['"]$/g, '');
    const fileName = cleanLine.split(/[\\/]/).pop() || cleanLine;
    // Убираем расширение, затем обрабатываем части имени, разделённые запятыми.
    const nameWithoutExtension = fileName.replace(/\.[a-z0-9]{1,8}$/i, '');
    const fragments = nameWithoutExtension.split(',');

    for (const fragment of fragments) {
      // Берём первое непрерывное число в каждом фрагменте.
      // Так поддерживаются артикулы разной длины и любые начальные цифры.
      const match = fragment.match(/\d+/);
      if (!match) continue;

      const article = match[0];
      if (!seen.has(article)) {
        seen.add(article);
        found.push(article);
      }
    }
  }
  return found;
}

function extractArticleList() {
  const articles = extractArticles(input.value);
  output.value = articles.join('\n');
  outputCount.textContent = `${articles.length} ${pluralize(articles.length)}`;
  copyStatus.textContent = articles.length ? '' : 'Артикулы не найдены';
}

function runAction() {
  if (currentMode === 'articles') extractArticleList();
  else convertList();
}

function setMode(mode) {
  currentMode = mode;
  const isArticles = mode === 'articles';
  document.querySelectorAll('.tool-tab').forEach(tab => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', String(active));
  });
  listSettings.hidden = isArticles;
  articleSettings.hidden = !isArticles;
  pageTitle.innerHTML = isArticles ? 'Извлечение <span>артикулов</span>' : 'Преобразователь <span>списков</span>';
  input.placeholder = isArticles
    ? 'Вставь сюда пути к файлам или список имён…'
    : 'Вставь список строкой или столбиком…';
  inputHint.textContent = isArticles ? 'Можно вставить сразу много путей' : 'Формат определится автоматически';
  convertButton.innerHTML = isArticles ? 'Извлечь артикулы <span aria-hidden="true">→</span>' : 'Преобразовать <span aria-hidden="true">→</span>';
  output.placeholder = isArticles ? 'Здесь появятся только артикулы…' : 'Здесь появится результат…';
  output.value = '';
  outputCount.textContent = '—';
  copyStatus.textContent = '';
  updateInputCount();
}

document.querySelectorAll('.tool-tab').forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.mode)));
delimiterButtons.forEach(button => button.addEventListener('click', () => {
  const value = button.dataset.delimiter;
  selectedDelimiter = selectedDelimiter === value ? null : value;
  delimiterButtons.forEach(option => {
    const active = option.dataset.delimiter === selectedDelimiter;
    option.classList.toggle('active', active);
    option.setAttribute('aria-pressed', String(active));
  });
  delimiterField.value = '';
  copyStatus.textContent = '';
}));
delimiterField.addEventListener('input', () => {
  if (delimiterField.value !== '') {
    selectedDelimiter = null;
    delimiterButtons.forEach(option => {
      option.classList.remove('active');
      option.setAttribute('aria-pressed', 'false');
    });
  }
  copyStatus.textContent = '';
});
document.getElementById('wrapItems').addEventListener('change', event => {
  document.getElementById('wrapFields').classList.toggle('visible', event.target.checked);
});
document.querySelectorAll('input[name="format"]').forEach(radio => radio.addEventListener('change', () => {
  const enabled = getSelectedFormat() === 'line';
  delimiterSettings.style.opacity = enabled ? '1' : '.45';
  delimiterSettings.style.pointerEvents = enabled ? 'auto' : 'none';
}));
input.addEventListener('input', () => {
  updateInputCount();
  copyStatus.textContent = '';
});
convertButton.addEventListener('click', runAction);
document.getElementById('clearInput').addEventListener('click', () => {
  input.value = '';
  output.value = '';
  inputCount.textContent = `0 ${pluralize(0)}`;
  outputCount.textContent = '—';
  copyStatus.textContent = '';
  input.focus();
});
document.getElementById('copyOutput').addEventListener('click', async () => {
  if (!output.value) { copyStatus.textContent = 'Сначала получи результат'; return; }
  try {
    await navigator.clipboard.writeText(output.value);
    copyStatus.textContent = 'Скопировано!';
  } catch {
    output.focus(); output.select();
    const ok = document.execCommand('copy');
    copyStatus.textContent = ok ? 'Скопировано!' : 'Выдели результат и скопируй';
  }
});

updateInputCount();
