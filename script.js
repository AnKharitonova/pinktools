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
const pageTitle = document.getElementById('pageTitle');
const inputHint = document.getElementById('inputHint');
const textWorkspace = document.getElementById('textWorkspace');
const linksWorkspace = document.getElementById('linksWorkspace');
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
  const count = splitList(input.value).filter(item => item.trim() !== '').length;
  inputCount.textContent = `${count} ${pluralize(count)}`;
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

// Артикулы извлекаются из имени файла. Поддерживаем любую длину числового артикула.
function extractArticles(raw) {
  const found = [];
  const seen = new Set();
  const lines = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  for (const line of lines) {
    const cleanLine = line.replace(/^['"]|['"]$/g, '');
    const fileName = cleanLine.split(/[\\/]/).pop() || cleanLine;
    const nameWithoutExtension = fileName.replace(/\.[a-z0-9]{1,8}$/i, '');
    const matches = nameWithoutExtension.match(/(?<!\d)\d+(?!\d)/g) || [];
    for (const article of matches) {
      if (!seen.has(article)) { seen.add(article); found.push(article); }
    }
  }
  return found;
}
function extractArticleList() {
  let articles = extractArticles(input.value);
  if (document.getElementById('dedupe').checked) {
    const seen = new Set();
    articles = articles.filter(value => { if (seen.has(value)) return false; seen.add(value); return true; });
  }
  if (document.getElementById('sort').checked) articles.sort((a, b) => a.localeCompare(b, 'ru', { numeric: true }));
  if (document.getElementById('wrapItems').checked) {
    const prefix = document.getElementById('prefix').value;
    const suffix = document.getElementById('suffix').value;
    articles = articles.map(value => `${prefix}${value}${suffix}`);
  }
  const format = getSelectedFormat();
  const customDelimiter = delimiterField.value;
  const outputDelimiter = customDelimiter !== '' ? customDelimiter : (selectedDelimiter !== null ? selectedDelimiter : ',');
  output.value = format === 'column' ? articles.join('\n') : articles.join(outputDelimiter);
  outputCount.textContent = `${articles.length} ${pluralize(articles.length)}`;
  copyStatus.textContent = articles.length ? '' : 'Артикулы не найдены';
}
function runAction() {
  if (document.getElementById('extractArticles').checked) extractArticleList();
  else convertList();
}

function setMode(mode) {
  currentMode = mode;
  const isLinks = mode === 'links';
  document.querySelectorAll('.tool-tab').forEach(tab => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', String(active));
  });
  textWorkspace.hidden = isLinks;
  linksWorkspace.hidden = !isLinks;
  if (isLinks) {
    pageTitle.innerHTML = 'Генератор <span>файла привязок</span>';
    return;
  }
  listSettings.hidden = false;
  pageTitle.innerHTML = 'Преобразователь <span>списков</span>';
  input.placeholder = 'Вставь список строкой или столбиком…';
  inputHint.textContent = 'Формат определится автоматически';
  convertButton.innerHTML = 'Преобразовать <span aria-hidden="true">→</span>';
  output.placeholder = 'Здесь появится результат…';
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
    delimiterButtons.forEach(option => { option.classList.remove('active'); option.setAttribute('aria-pressed', 'false'); });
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
input.addEventListener('input', () => { updateInputCount(); copyStatus.textContent = ''; });
convertButton.addEventListener('click', runAction);
document.getElementById('clearInput').addEventListener('click', () => {
  input.value = ''; output.value = '';
  inputCount.textContent = `0 ${pluralize(0)}`;
  outputCount.textContent = '—'; copyStatus.textContent = '';
  input.focus();
});
document.getElementById('copyOutput').addEventListener('click', async () => {
  if (!output.value) { copyStatus.textContent = 'Сначала получи результат'; return; }
  try { await navigator.clipboard.writeText(output.value); copyStatus.textContent = 'Скопировано!'; }
  catch { output.focus(); output.select(); const ok = document.execCommand('copy'); copyStatus.textContent = ok ? 'Скопировано!' : 'Выдели результат и скопируй'; }
});

// Генератор привязок: исходный Excel читается в памяти браузера и никуда не отправляется.
const linksFileInput = document.getElementById('linksFile');
const fileDrop = document.getElementById('fileDrop');
const selectedFile = document.getElementById('selectedFile');
const selectedFileName = document.getElementById('selectedFileName');
const selectedFileMeta = document.getElementById('selectedFileMeta');
const openLinksSettings = document.getElementById('openLinksSettings');
const linksStatus = document.getElementById('linksStatus');
const linksModal = document.getElementById('linksModal');
let sourceWorkbookRows = null;
let sourceFileName = '';
let generatedRows = [];

function getCellText(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}
function setSelectedFile(file) {
  sourceWorkbookRows = null;
  generatedRows = [];
  linksStatus.textContent = '';
  if (!file) {
    sourceFileName = '';
    selectedFile.hidden = true;
    fileDrop.hidden = false;
    openLinksSettings.disabled = true;
    linksFileInput.value = '';
    return;
  }
  sourceFileName = file.name;
  selectedFileName.textContent = file.name;
  selectedFileMeta.textContent = `${(file.size / 1024).toFixed(1)} КБ · читаю файл…`;
  selectedFile.hidden = false;
  fileDrop.hidden = true;
  openLinksSettings.disabled = true;
  if (!window.XLSX) {
    selectedFileMeta.textContent = 'Не удалось загрузить библиотеку Excel. Проверь подключение к интернету и обнови страницу.';
    linksStatus.textContent = 'Файл не отправлялся; чтение недоступно без библиотеки Excel.';
    return;
  }
  const reader = new FileReader();
  reader.onload = event => {
    try {
      const bytes = new Uint8Array(event.target.result);
      const workbook = XLSX.read(bytes, { type: 'array', cellDates: false });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) throw new Error('В книге нет листов.');
      const sheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
      if (rows.length < 2 || !rows[0] || rows[0].length < 2) throw new Error('Не нашла таблицу: нужны заголовки в первой строке и минимум два столбца.');
      const dataRows = rows.slice(1).filter(row => row.some(cell => getCellText(cell) !== ''));
      if (!dataRows.length) throw new Error('В файле нет строк с товарами.');
      const prepared = [];
      for (let rowIndex = 0; rowIndex < dataRows.length; rowIndex++) {
        const row = dataRows[rowIndex];
        const mainArticle = getCellText(row[0]);
        if (!mainArticle) continue;
        for (let colIndex = 1; colIndex < row.length; colIndex++) {
          const relatedArticle = getCellText(row[colIndex]);
          if (!relatedArticle) continue;
          prepared.push([mainArticle, relatedArticle]);
        }
      }
      if (!prepared.length) throw new Error('Не нашла ни одной заполненной привязки. Проверь первый столбец и соседние столбцы.');
      sourceWorkbookRows = prepared;
      selectedFileMeta.textContent = `${dataRows.length} строк исходника · найдено ${prepared.length} привязок`;
      openLinksSettings.disabled = false;
      linksStatus.textContent = 'Файл готов к обработке.';
    } catch (error) {
      sourceWorkbookRows = null;
      selectedFileMeta.textContent = error.message || 'Не удалось прочитать файл.';
      linksStatus.textContent = 'Проверь структуру Excel и попробуй ещё раз.';
    }
  };
  reader.onerror = () => {
    selectedFileMeta.textContent = 'Не удалось прочитать файл.';
    linksStatus.textContent = 'Попробуй выбрать файл ещё раз.';
  };
  reader.readAsArrayBuffer(file);
}
linksFileInput.addEventListener('change', event => setSelectedFile(event.target.files?.[0] || null));
document.getElementById('removeLinksFile').addEventListener('click', () => setSelectedFile(null));
['dragenter', 'dragover'].forEach(name => fileDrop.addEventListener(name, event => { event.preventDefault(); fileDrop.classList.add('drag-over'); }));
['dragleave', 'drop'].forEach(name => fileDrop.addEventListener(name, event => { event.preventDefault(); fileDrop.classList.remove('drag-over'); }));
fileDrop.addEventListener('drop', event => {
  const file = event.dataTransfer?.files?.[0];
  if (!file) return;
  const transfer = new DataTransfer(); transfer.items.add(file); linksFileInput.files = transfer.files;
  setSelectedFile(file);
});

function openModal() {
  if (!sourceWorkbookRows?.length) return;
  linksModal.hidden = false;
  document.body.classList.add('modal-open');
  document.getElementById('closeLinksModal').focus();
}
function closeModal() {
  linksModal.hidden = true;
  document.body.classList.remove('modal-open');
  openLinksSettings.focus();
}
openLinksSettings.addEventListener('click', openModal);
document.getElementById('closeLinksModal').addEventListener('click', closeModal);
document.getElementById('cancelLinksModal').addEventListener('click', closeModal);
linksModal.addEventListener('click', event => { if (event.target === linksModal) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !linksModal.hidden) closeModal(); });

// Windows-1251 нужен для совместимости с форматом из образца. В CSV нет BOM.
function encodeWindows1251(text) {
  const special = { 'Ђ':0x80,'Ѓ':0x81,'‚':0x82,'ѓ':0x83,'„':0x84,'…':0x85,'†':0x86,'‡':0x87,'€‰':0x88,'Љ':0x89,'‹':0x8a,'Њ':0x8b,'Ќ':0x8c,'Ћ':0x8d,'Џ':0x8e,'ђ':0x90,'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97,'™':0x99,'љ':0x9a,'›':0x9b,'њ':0x9c,'ќ':0x9d,'ћ':0x9e,'џ':0x9f,'Ў':0xa1,'ў':0xa2,'Ј':0xa3,'¤':0xa4,'Ґ':0xa5,'¦':0xa6,'§':0xa7,'Ё':0xa8,'©':0xa9,'Є':0xaa,'«':0xab,'¬':0xac,'­':0xad,'®':0xae,'Ї':0xaf,'°':0xb0,'±':0xb1,'І':0xb2,'і':0xb3,'ґ':0xb4,'µ':0xb5,'¶':0xb6,'·':0xb7,'ё':0xb8,'№':0xb9,'є':0xba,'»':0xbb,'ј':0xbc,'Ѕ':0xbd,'ѕ':0xbe,'ї':0xbf,'А':0xc0,'Б':0xc1,'В':0xc2,'Г':0xc3,'Д':0xc4,'Е':0xc5,'Ж':0xc6,'З':0xc7,'И':0xc8,'Й':0xc9,'К':0xca,'Л':0xcb,'М':0xcc,'Н':0xcd,'О':0xce,'П':0xcf,'Р':0xd0,'С':0xd1,'Т':0xd2,'У':0xd3,'Ф':0xd4,'Х':0xd5,'Ц':0xd6,'Ч':0xd7,'Ш':0xd8,'Щ':0xd9,'Ъ':0xda,'Ы':0xdb,'Ь':0xdc,'Э':0xdd,'Ю':0xde,'Я':0xdf,'а':0xe0,'б':0xe1,'в':0xe2,'г':0xe3,'д':0xe4,'е':0xe5,'ж':0xe6,'з':0xe7,'и':0xe8,'й':0xe9,'к':0xea,'л':0xeb,'м':0xec,'н':0xed,'о':0xee,'п':0xef,'р':0xf0,'с':0xf1,'т':0xf2,'у':0xf3,'ф':0xf4,'х':0xf5,'ц':0xf6,'ч':0xf7,'ш':0xf8,'щ':0xf9,'ъ':0xfa,'ы':0xfb,'ь':0xfc,'э':0xfd,'ю':0xfe,'я':0xff };
  const bytes = [];
  for (const char of text) {
    const code = char.codePointAt(0);
    if (code <= 0x7f || (code >= 0xa0 && code <= 0xff)) bytes.push(code);
    else if (Object.prototype.hasOwnProperty.call(special, char)) bytes.push(special[char]);
    else bytes.push(0x3f);
  }
  return new Uint8Array(bytes);
}
function csvCell(value) {
  const text = String(value ?? '');
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
function buildLinksCsv() {
  const linkType = document.querySelector('input[name="linkType"]:checked').value;
  const popup = document.querySelector('input[name="popup"]:checked').value;
  const action = document.querySelector('input[name="linkAction"]:checked').value;
  const rows = sourceWorkbookRows.map(([mainArticle, relatedArticle]) => [mainArticle, 'ТП', linkType, relatedArticle, '', popup, action]);
  generatedRows = rows;
  return rows.map(row => row.map(csvCell).join(';')).join('\r\n');
}
function downloadCsv(csv) {
  const bytes = encodeWindows1251(csv);
  const blob = new Blob([bytes], { type: 'text/csv;charset=windows-1251' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const baseName = sourceFileName.replace(/\.(xlsx|xls|xlsm)$/i, '') || 'privyazki';
  anchor.href = url;
  anchor.download = `${baseName}_привязки.csv`;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.getElementById('downloadLinksCsv').addEventListener('click', () => {
  if (!sourceWorkbookRows?.length) return;
  try {
    const csv = buildLinksCsv();
    downloadCsv(csv);
    linksStatus.textContent = `Готово: ${generatedRows.length} строк. CSV скачан.`;
    closeModal();
  } catch (error) {
    linksStatus.textContent = `Не удалось сформировать CSV: ${error.message}`;
  }
});

updateInputCount();
