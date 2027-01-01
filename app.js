const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const controls = document.getElementById('controls');
const fileNameEl = document.getElementById('fileName');
const formatSelect = document.getElementById('formatSelect');
const convertBtn = document.getElementById('convertBtn');
const statusEl = document.getElementById('status');

let currentFile = null;

// Карта поддерживаемых форматов
const formatMap = {
  image: ['png', 'jpeg', 'webp'],
  spreadsheet: ['xlsx', 'csv', 'json', 'html'],
  archive: ['zip']
};

dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

function handleFile(file) {
  if (!file) return;
  currentFile = file;
  fileNameEl.textContent = file.name;
  formatSelect.innerHTML = '';

  const ext = file.name.split('.').pop().toLowerCase();
  let availableFormats = [];

  if (['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif'].includes(ext)) {
    availableFormats = formatMap.image;
  } else if (['xlsx', 'xls', 'csv', 'json'].includes(ext)) {
    availableFormats = formatMap.spreadsheet;
  } else {
    availableFormats = formatMap.archive; // Любой файл можно упаковать в ZIP
  }

  availableFormats.forEach(fmt => {
    const opt = document.createElement('option');
    opt.value = fmt;
    opt.textContent = fmt.toUpperCase();
    formatSelect.appendChild(opt);
  });

  controls.style.display = 'block';
  statusEl.textContent = '';
}

convertBtn.addEventListener('click', async () => {
  if (!currentFile) return;
  const targetFormat = formatSelect.value;
  const baseName = currentFile.name.replace(/\.[^/.]+$/, "");
  statusEl.textContent = 'Конвертация...';

  try {
    // 1. Конвертация изображений через Canvas
    if (formatMap.image.includes(targetFormat)) {
      const img = new Image();
      img.src = URL.createObjectURL(currentFile);
      await img.decode();

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      canvas.toBlob((blob) => {
        downloadBlob(blob, `${baseName}.${targetFormat}`);
        statusEl.textContent = 'Готово!';
      }, `image/${targetFormat}`, 0.92);
    }

    // 2. Конвертация таблиц через SheetJS
    else if (formatMap.spreadsheet.includes(targetFormat)) {
      const data = await currentFile.arrayBuffer();
      const workbook = XLSX.read(data);
      const output = XLSX.write(workbook, { bookType: targetFormat, type: 'array' });
      const blob = new Blob([output], { type: 'application/octet-stream' });
      downloadBlob(blob, `${baseName}.${targetFormat}`);
      statusEl.textContent = 'Готово!';
    }

    // 3. Упаковка в ZIP
    else if (targetFormat === 'zip') {
      const zip = new JSZip();
      zip.file(currentFile.name, currentFile);
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, `${baseName}.zip`);
      statusEl.textContent = 'Готово!';
    }
  } catch (err) {
    statusEl.textContent = 'Ошибка: ' + err.message;
  }
});

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
