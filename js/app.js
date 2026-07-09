/* Main Application Logic for PDF & Image Toolbox */

// Global State
let currentTool = '';
let uploadedFiles = []; // Array of objects: { id, file, name, size, type, previewUrl, rotation: 0 }
let cropperInstance = null;
let fabricCanvas = null; // For photo editor

// DOM Elements
const dashboardView = document.getElementById('dashboard-view');
const workspaceView = document.getElementById('workspace-view');
const workspaceTitle = document.getElementById('workspace-title');
const workspaceDesc = document.getElementById('workspace-desc');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const previewContainer = document.getElementById('preview-container');
const previewGrid = document.getElementById('preview-grid');
const fileCountLabel = document.getElementById('file-count-label');
const singlePreviewWrapper = document.getElementById('single-preview-wrapper');
const cropperTarget = document.getElementById('cropper-target');
const editorCanvas = document.getElementById('editor-canvas');

const btnBackDashboard = document.getElementById('btn-back-dashboard');
const btnClearFiles = document.getElementById('btn-clear-files');
const btnProcess = document.getElementById('btn-process');
const themeToggle = document.getElementById('theme-toggle');

const processingOverlay = document.getElementById('processing-overlay');
const progressCircle = document.getElementById('progress-circle');
const progressPercentage = document.getElementById('progress-percentage');

const successModal = document.getElementById('success-modal');
const downloadLink = document.getElementById('download-link');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnAgain = document.getElementById('btn-again');

// Tool Configuration Map
const toolConfig = {
    'merge-pdf': { title: 'PDF 結合', desc: '複数のPDFファイルをドラッグ＆ドロップで任意の順序に並び替え、1つに結合します。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    'split-pdf': { title: 'PDF 分割', desc: '1つのPDFから指定ページ範囲を抽出するか、すべてのページを個々のPDFファイルに分割します。', accept: '.pdf', typeHint: '対応ファイル: PDF (単一ファイル)' },
    'compress-pdf': { title: 'PDF 圧縮', desc: 'ファイル品質を最適に保ちながら、PDFファイルのデータ容量を削減して軽量化します。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    'pdf-to-img': { title: 'PDFから画像', desc: 'PDFの各ページをJPEG/PNG画像に変換し、Zipファイルとして一括ダウンロードします。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    'img-to-pdf': { title: '画像からPDF', desc: '複数の画像ファイルを任意のページ順で1つのPDFファイルにまとめます。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (PNG, JPG, WEBP等)' },
    'rotate-pdf': { title: 'PDF 回転', desc: 'PDFの全ページまたは特定のページを選択して、90度単位で回転させます。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    'pagenumber-pdf': { title: 'ページ番号追加', desc: 'PDFのフッターまたはヘッダーに自動的にページ番号を印字します。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    'watermark-pdf': { title: '透かし追加 (PDF)', desc: 'PDFファイルの全ページに、半透明のテキストやロゴ透かし画像を追加します。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    'protect-pdf': { title: 'PDF パスワード保護', desc: 'PDFファイルに強力なパスワード暗号化を設定し、閲覧制限をかけます。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    'unlock-pdf': { title: 'PDF 保護解除', desc: 'パスワードで閲覧制限がかかったPDFファイルのセキュリティを解除します。', accept: '.pdf', typeHint: '対応ファイル: PDF' },
    
    'compress-img': { title: '画像圧縮', desc: '画質劣化を最小限に抑えながら、画像のデータサイズ（バイト数）を劇的に圧縮します。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (PNG, JPG, WEBP, GIF)' },
    'resize-img': { title: '画像サイズ変更', desc: '解像度（ピクセル幅・高さ）または比率を指定して、画像をリサイズします。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (PNG, JPG, WEBP, GIF)' },
    'crop-img': { title: '画像の切り抜き', desc: 'プレビュー上のクロップボックスを動かして、画像の必要な領域を切り抜きます。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (単一)' },
    'convert-img': { title: 'フォーマット変換', desc: 'PNG, WEBP, GIF, SVG, HEIC などの画像をJPGなどの任意の形式に変換します。複数画像の一括処理に対応。', accept: 'image/*,.heic', typeHint: '対応ファイル: 画像形式' },
    'photo-editor': { title: '写真エディター', desc: '画像上にフリーハンドで描画したり、テキストや図形を挿入し、フィルター効果を適用できます。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (単一)' },
    'watermark-img': { title: '透かし画像', desc: '画像の上に透かし用のコピーライト文字列、またはロゴ画像を重ねて配置します。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (単一)' },
    'meme-generator': { title: 'ミーム生成', desc: '画像の上下におなじみの太文字フォントで面白いテキストを重ねて、ネットミームを作成します。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (単一)' },
    'rotate-img': { title: '画像回転', desc: '画像を90度単位で回転、あるいは左右・上下に反転させます。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (単一)' },
    'remove-bg': { title: '簡易背景透過', desc: '指定した背景色に近い部分を透明に透過、または手動で消しゴムがけを行います。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (単一)' },
    'blur-face': { title: 'モザイク顔', desc: '画像上の人物の顔やプライバシーエリアを手動、あるいは顔検出によりモザイクやぼかし加工します。', accept: 'image/*', typeHint: '対応ファイル: 画像形式 (単一)' }
};

// Initialize Lucide Icons
lucide.createIcons();

// Theme Management
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    document.body.classList.toggle('dark-theme');
});

// Navigation & Dashboard click handlers
document.querySelectorAll('[data-tool]').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const toolId = item.getAttribute('data-tool');
        switchTool(toolId);
    });
});

// Category filtering on Dashboard
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const filter = btn.getAttribute('data-filter');
        document.querySelectorAll('.tool-card').forEach(card => {
            const categories = card.getAttribute('data-category').split(' ');
            if (filter === 'all' || categories.includes(filter)) {
                card.style.display = 'flex';
            } else {
                card.style.display = 'none';
            }
        });
    });
});

// Back to Dashboard
btnBackDashboard.addEventListener('click', () => {
    resetState();
    workspaceView.classList.remove('active');
    setTimeout(() => {
        workspaceView.style.display = 'none';
        dashboardView.style.display = 'block';
        dashboardView.classList.add('active');
    }, 300);
});

// Switch tool workspace
function switchTool(toolId) {
    if (!toolConfig[toolId]) return;
    resetState();
    
    currentTool = toolId;
    const config = toolConfig[toolId];
    
    // Set text contents
    workspaceTitle.textContent = config.title;
    workspaceDesc.textContent = config.desc;
    document.getElementById('file-type-hint').textContent = config.typeHint;
    fileInput.setAttribute('accept', config.accept);
    
    // Handle single vs multiple input constraints
    const isSingleFileInput = ['split-pdf', 'crop-img', 'photo-editor', 'watermark-img', 'meme-generator', 'rotate-img', 'remove-bg', 'blur-face'].includes(toolId);
    if (isSingleFileInput) {
        fileInput.removeAttribute('multiple');
    } else {
        fileInput.setAttribute('multiple', 'multiple');
    }
    
    // Hide all tool options panels and display only the relevant one
    document.querySelectorAll('.tool-options').forEach(el => el.classList.add('hidden'));
    const optionsPanel = document.getElementById(`options-${toolId}`);
    if (optionsPanel) {
        optionsPanel.classList.remove('hidden');
    }
    
    // Navigation view transition
    dashboardView.classList.remove('active');
    setTimeout(() => {
        dashboardView.style.display = 'none';
        workspaceView.style.display = 'block';
        workspaceView.classList.add('active');
    }, 300);
}

// Reset uploaded files and instances
function resetState() {
    uploadedFiles = [];
    if (cropperInstance) {
        cropperInstance.destroy();
        cropperInstance = null;
    }
    if (fabricCanvas) {
        fabricCanvas.dispose();
        fabricCanvas = null;
    }
    
    // UI state reset
    dropZone.classList.remove('hidden');
    previewContainer.classList.add('hidden');
    singlePreviewWrapper.classList.add('hidden');
    cropperTarget.classList.add('hidden');
    cropperTarget.src = '';
    
    previewGrid.innerHTML = '';
    fileCountLabel.textContent = '0 個のファイル';
    btnProcess.disabled = true;
}

// File Inputs & Drag-Drop Event Handlers
document.querySelectorAll('.select-file-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });
});

fileInput.addEventListener('change', handleFileSelect);

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processUploadedFiles(files);
    }
});

btnClearFiles.addEventListener('click', resetState);

function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        processUploadedFiles(files);
    }
}

// Process loaded files and generate previews
async function processUploadedFiles(filesList) {
    // Single file tool check
    const isSingleFileInput = ['split-pdf', 'crop-img', 'photo-editor', 'watermark-img', 'meme-generator', 'rotate-img', 'remove-bg', 'blur-face'].includes(currentTool);
    let filesToProcess = Array.from(filesList);
    
    if (isSingleFileInput) {
        filesToProcess = [filesToProcess[0]];
        uploadedFiles = []; // Clear previous
    }
    
    // Show spinner on loading indicator
    dropZone.classList.add('hidden');
    previewContainer.classList.remove('hidden');
    
    for (let file of filesToProcess) {
        const fileId = 'file_' + Math.random().toString(36).substr(2, 9);
        let previewUrl = '';
        
        try {
            if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
                previewUrl = await generatePdfPreview(file);
            } else if (file.type.startsWith('image/')) {
                previewUrl = await generateImagePreview(file);
            } else if (file.name.toLowerCase().endsWith('.heic')) {
                // Simplified fallback for HEIC
                previewUrl = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="%23eee"/><text x="10" y="55" font-family="sans-serif" font-size="12">HEIC Image</text></svg>';
            }
        } catch (err) {
            console.error('サムネイル生成に失敗しました:', err);
            // Default icon preview
            previewUrl = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>';
        }
        
        uploadedFiles.push({
            id: fileId,
            file: file,
            name: file.name,
            size: file.size,
            type: file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
            previewUrl: previewUrl,
            rotation: 0
        });
    }
    
    renderPreviews();
    
    // If it's a tool with special single page views (Crop/Editor)
    if (isSingleFileInput) {
        setupSingleFileWorkspace();
    }
    
    btnProcess.disabled = false;
    fileInput.value = ''; // Reset file input
}

// Render previews based on tools
function renderPreviews() {
    fileCountLabel.textContent = `${uploadedFiles.length} 個のファイル`;
    
    // Special single-file editor/crop layout doesn't use the standard grid preview
    const isSingleCanvasWorkspace = ['crop-img', 'photo-editor', 'watermark-img', 'meme-generator', 'rotate-img', 'remove-bg', 'blur-face'].includes(currentTool);
    
    if (isSingleCanvasWorkspace) {
        previewGrid.classList.add('hidden');
        singlePreviewWrapper.classList.remove('hidden');
        return;
    }
    
    previewGrid.classList.remove('hidden');
    singlePreviewWrapper.classList.add('hidden');
    previewGrid.innerHTML = '';
    
    uploadedFiles.forEach((fileObj, index) => {
        const card = document.createElement('div');
        card.className = 'thumb-card';
        card.setAttribute('draggable', 'true');
        card.setAttribute('data-id', fileObj.id);
        
        // Remove button
        const removeBtn = document.createElement('button');
        removeBtn.className = 'btn-remove-thumb';
        removeBtn.innerHTML = '<i data-lucide="x"></i>';
        removeBtn.onclick = (e) => {
            e.stopPropagation();
            removeFile(fileObj.id);
        };
        card.appendChild(removeBtn);
        
        // Image thumbnail
        const previewEl = document.createElement('div');
        previewEl.className = 'thumb-preview';
        const img = document.createElement('img');
        img.src = fileObj.previewUrl;
        img.style.transform = `rotate(${fileObj.rotation}deg)`;
        previewEl.appendChild(img);
        card.appendChild(previewEl);
        
        // Rotation buttons for PDF Rotate Tool
        if (currentTool === 'rotate-pdf') {
            const rotateBtn = document.createElement('button');
            rotateBtn.className = 'rotate-btn-card';
            rotateBtn.innerHTML = '<i data-lucide="rotate-cw"></i>';
            rotateBtn.onclick = (e) => {
                e.stopPropagation();
                fileObj.rotation = (fileObj.rotation + 90) % 360;
                img.style.transform = `rotate(${fileObj.rotation}deg)`;
                
                const badge = card.querySelector('.rotation-badge');
                if (badge) badge.textContent = `${fileObj.rotation}°`;
            };
            card.appendChild(rotateBtn);
            
            const rotBadge = document.createElement('div');
            rotBadge.className = 'rotation-badge';
            rotBadge.textContent = `${fileObj.rotation}°`;
            card.appendChild(rotBadge);
        }
        
        // File information
        const infoEl = document.createElement('div');
        infoEl.className = 'thumb-info';
        
        const nameEl = document.createElement('div');
        nameEl.className = 'thumb-name';
        nameEl.textContent = fileObj.name;
        infoEl.appendChild(nameEl);
        
        const sizeEl = document.createElement('div');
        sizeEl.className = 'thumb-pages';
        sizeEl.textContent = formatBytes(fileObj.size);
        infoEl.appendChild(sizeEl);
        
        card.appendChild(infoEl);
        
        // Drag and Drop ordering events (for Merge PDF, Image to PDF)
        if (['merge-pdf', 'img-to-pdf'].includes(currentTool)) {
            card.addEventListener('dragstart', handleDragStart);
            card.addEventListener('dragover', handleDragOver);
            card.addEventListener('drop', handleDrop);
            card.addEventListener('dragend', handleDragEnd);
        }
        
        previewGrid.appendChild(card);
    });
    
    lucide.createIcons();
}

// Remove single file from preview
function removeFile(id) {
    uploadedFiles = uploadedFiles.filter(f => f.id !== id);
    if (uploadedFiles.length === 0) {
        resetState();
    } else {
        renderPreviews();
    }
}

// Drag & Drop Swapping Logic
let dragSrcElement = null;

function handleDragStart(e) {
    this.classList.add('dragging');
    dragSrcElement = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.getAttribute('data-id'));
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDrop(e) {
    e.stopPropagation();
    e.preventDefault();
    
    if (dragSrcElement !== this) {
        const srcId = e.dataTransfer.getData('text/plain');
        const targetId = this.getAttribute('data-id');
        
        const srcIndex = uploadedFiles.findIndex(f => f.id === srcId);
        const targetIndex = uploadedFiles.findIndex(f => f.id === targetId);
        
        // Swap in array
        const temp = uploadedFiles[srcIndex];
        uploadedFiles[srcIndex] = uploadedFiles[targetIndex];
        uploadedFiles[targetIndex] = temp;
        
        renderPreviews();
    }
    return false;
}

function handleDragEnd() {
    this.classList.remove('dragging');
}

// Setup Workspace for Single File (Crop, Photo Editor, Meme, etc)
function setupSingleFileWorkspace() {
    const fileObj = uploadedFiles[0];
    if (!fileObj) return;
    
    const wrapper = singlePreviewWrapper;
    
    // Destroy previous cropper if exists
    if (cropperInstance) {
        cropperInstance.destroy();
        cropperInstance = null;
    }
    if (fabricCanvas) {
        fabricCanvas.dispose();
        fabricCanvas = null;
    }
    
    if (currentTool === 'crop-img') {
        cropperTarget.classList.remove('hidden');
        editorCanvas.classList.add('hidden');
        cropperTarget.src = fileObj.previewUrl;
        
        // Initialize CropperJS after loading image
        cropperTarget.onload = () => {
            cropperInstance = new Cropper(cropperTarget, {
                aspectRatio: NaN,
                viewMode: 1,
                autoCropArea: 0.8
            });
        };
    } else if (currentTool === 'photo-editor') {
        cropperTarget.classList.add('hidden');
        editorCanvas.classList.remove('hidden');
        
        // Initialize Fabric.js
        const img = new Image();
        img.src = fileObj.previewUrl;
        img.onload = () => {
            // Set canvas size matching image constraints
            const containerWidth = wrapper.clientWidth - 40;
            const containerHeight = 450;
            
            let width = img.width;
            let height = img.height;
            
            // Scaled fit
            const scale = Math.min(containerWidth / width, containerHeight / height, 1);
            width = width * scale;
            height = height * scale;
            
            editorCanvas.width = width;
            editorCanvas.height = height;
            
            fabricCanvas = new fabric.Canvas('editor-canvas', {
                width: width,
                height: height,
                isDrawingMode: true
            });
            
            // Set drawing brush settings
            fabricCanvas.freeDrawingBrush.color = document.getElementById('editor-brush-color').value;
            fabricCanvas.freeDrawingBrush.width = parseInt(document.getElementById('editor-brush-width').value);
            
            // Load background image
            fabric.Image.fromURL(fileObj.previewUrl, (fImg) => {
                fImg.set({
                    scaleX: width / img.width,
                    scaleY: height / img.height,
                    selectable: false,
                    evented: false
                });
                fabricCanvas.setBackgroundImage(fImg, fabricCanvas.renderAll.bind(fabricCanvas));
            });
            
            setupEditorActions();
        };
    } else {
        // Fallback or generic drawing canvas (Watermark, Meme, Blur face, Rotate)
        cropperTarget.classList.add('hidden');
        editorCanvas.classList.remove('hidden');
        
        const canvas = editorCanvas;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.src = fileObj.previewUrl;
        img.onload = () => {
            // Set canvas dimension based on image size and parent container
            const maxW = wrapper.clientWidth - 40;
            const maxH = 450;
            const scale = Math.min(maxW / img.width, maxH / img.height, 1);
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            
            // Trigger initial parameters apply for Meme/Watermark
            if (currentTool === 'meme-generator') {
                applyMemeSettings();
            } else if (currentTool === 'watermark-img') {
                applyWatermarkImgSettings();
            } else if (currentTool === 'blur-face') {
                setupBlurFaceEvents();
            } else if (currentTool === 'remove-bg') {
                setupRemoveBgEvents();
            }
        };
    }
}

// Process execute action
btnProcess.addEventListener('click', async () => {
    if (uploadedFiles.length === 0) return;
    
    // Disable button, show loading
    btnProcess.disabled = true;
    showLoader();
    
    try {
        let resultBlob = null;
        let outputFilename = '';
        
        // Execute tool logic
        if (currentTool.endsWith('-pdf') || currentTool === 'pdf-to-img' || currentTool === 'img-to-pdf') {
            const res = await window.pdfTools.execute(currentTool, uploadedFiles, updateProgress);
            resultBlob = res.blob;
            outputFilename = res.filename;
        } else {
            const res = await window.imageTools.execute(currentTool, uploadedFiles, updateProgress);
            resultBlob = res.blob;
            outputFilename = res.filename;
        }
        
        if (resultBlob) {
            triggerDownload(resultBlob, outputFilename);
            showSuccessModal(resultBlob, outputFilename);
        }
    } catch (error) {
        console.error('処理エラー:', error);
        alert(`処理の実行中にエラーが発生しました: ${error.message || error}`);
    } finally {
        hideLoader();
        btnProcess.disabled = false;
    }
});

// Helper: Show/Hide Processing overlay
function showLoader() {
    processingOverlay.classList.remove('hidden');
    updateProgress(0);
}

function hideLoader() {
    processingOverlay.classList.add('hidden');
}

function updateProgress(percent) {
    progressPercentage.textContent = `${Math.round(percent)}%`;
    // Circle dash offset animations
    const circle = progressCircle;
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percent / 100) * circumference;
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    circle.style.strokeDashoffset = offset;
}

// Trigger browser download
function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    downloadLink.href = url;
    downloadLink.download = filename;
    downloadLink.click();
    
    // Auto revoke after some time
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Success Modal behavior
function showSuccessModal(blob, filename) {
    successModal.classList.remove('hidden');
}

btnCloseModal.addEventListener('click', () => {
    successModal.classList.add('hidden');
});

btnAgain.addEventListener('click', () => {
    successModal.classList.add('hidden');
    resetState();
    switchTool(currentTool);
});

// PDF Rendering Thumbnail Helper (Uses PDFJS)
async function generatePdfPreview(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const page = await pdf.getPage(1);
    
    const scale = 0.25;
    const viewport = page.getViewport({ scale: scale });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    const renderContext = {
        canvasContext: context,
        viewport: viewport
    };
    
    await page.render(renderContext).promise;
    return canvas.toDataURL('image/jpeg', 0.8);
}

// Image Thumbnail Helper (FileReader)
function generateImagePreview(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
    });
}

// Format bytes to readable unit
function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// Extra Settings Listeners: Slider labels updating
const sliders = [
    { id: 'watermark-pdf-opacity', valId: 'watermark-pdf-opacity-val', suffix: '%' },
    { id: 'img-compress-quality', valId: 'img-compress-quality-val', suffix: '%' },
    { id: 'resize-percent', valId: 'resize-percent-val', suffix: '%' },
    { id: 'watermark-img-opacity', valId: 'watermark-img-opacity-val', suffix: '%' },
    { id: 'meme-font-size', valId: 'meme-font-size-val', suffix: 'px' },
    { id: 'remove-bg-tolerance', valId: 'remove-bg-tolerance-val', suffix: '' },
    { id: 'blur-face-strength', valId: 'blur-face-strength-val', suffix: '' }
];

sliders.forEach(slider => {
    const el = document.getElementById(slider.id);
    const valEl = document.getElementById(slider.valId);
    if (el && valEl) {
        el.addEventListener('input', () => {
            valEl.textContent = el.value + slider.suffix;
            // Realtime updates for meme generator and watermark image
            if (currentTool === 'meme-generator') {
                applyMemeSettings();
            } else if (currentTool === 'watermark-img') {
                applyWatermarkImgSettings();
            }
        });
    }
});

// Image Options Tab Toggle resize mode
const resizeModeSelect = document.getElementById('resize-mode');
if (resizeModeSelect) {
    resizeModeSelect.addEventListener('change', (e) => {
        const mode = e.target.value;
        if (mode === 'pixel') {
            document.getElementById('resize-pixel-inputs').classList.remove('hidden');
            document.getElementById('resize-percent-input').classList.add('hidden');
        } else {
            document.getElementById('resize-pixel-inputs').classList.add('hidden');
            document.getElementById('resize-percent-input').classList.remove('hidden');
        }
    });
}

// Image Options Tab Format selector
const convertFormatSelect = document.getElementById('convert-img-format');
if (convertFormatSelect) {
    convertFormatSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'gif') {
            document.getElementById('gif-duration-group').classList.remove('hidden');
        } else {
            document.getElementById('gif-duration-group').classList.add('hidden');
        }
    });
}

// Cropper Aspect Ratio update
const cropRatioSelect = document.getElementById('crop-aspect-ratio');
if (cropRatioSelect) {
    cropRatioSelect.addEventListener('change', (e) => {
        if (cropperInstance) {
            const ratio = parseFloat(e.target.value);
            cropperInstance.setAspectRatio(isNaN(ratio) ? NaN : ratio);
        }
    });
}

// Photo Editor specific action settings
function setupEditorActions() {
    if (!fabricCanvas) return;
    
    // Toggle active tool styling
    document.querySelectorAll('.editor-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.editor-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const action = btn.getAttribute('data-action');
            
            // Hide subpanels
            document.getElementById('editor-draw-settings').classList.add('hidden');
            document.getElementById('editor-text-settings').classList.add('hidden');
            
            fabricCanvas.isDrawingMode = false;
            fabricCanvas.selection = true;
            
            if (action === 'draw') {
                fabricCanvas.isDrawingMode = true;
                document.getElementById('editor-draw-settings').classList.remove('hidden');
            } else if (action === 'text') {
                document.getElementById('editor-text-settings').classList.remove('hidden');
                
                // Add textbox
                const textbox = new fabric.Textbox(document.getElementById('editor-text-content').value, {
                    left: 50,
                    top: 50,
                    width: 200,
                    fontSize: 24,
                    fill: document.getElementById('editor-text-color').value
                });
                fabricCanvas.add(textbox);
                fabricCanvas.setActiveObject(textbox);
            } else if (action === 'shape-rect') {
                const rect = new fabric.Rect({
                    left: 50,
                    top: 50,
                    fill: 'transparent',
                    stroke: '#ee6c4d',
                    strokeWidth: 4,
                    width: 100,
                    height: 100
                });
                fabricCanvas.add(rect);
                fabricCanvas.setActiveObject(rect);
            } else if (action === 'shape-circle') {
                const circle = new fabric.Circle({
                    left: 50,
                    top: 50,
                    fill: 'transparent',
                    stroke: '#3cb6e2',
                    strokeWidth: 4,
                    radius: 50
                });
                fabricCanvas.add(circle);
                fabricCanvas.setActiveObject(circle);
            }
        });
    });
    
    // Brush style settings
    document.getElementById('editor-brush-color').addEventListener('input', (e) => {
        fabricCanvas.freeDrawingBrush.color = e.target.value;
    });
    document.getElementById('editor-brush-width').addEventListener('input', (e) => {
        fabricCanvas.freeDrawingBrush.width = parseInt(e.target.value);
    });
    
    // Text style settings
    document.getElementById('editor-text-content').addEventListener('input', (e) => {
        const activeObj = fabricCanvas.getActiveObject();
        if (activeObj && activeObj.type === 'textbox') {
            activeObj.set('text', e.target.value);
            fabricCanvas.renderAll();
        }
    });
    document.getElementById('editor-text-color').addEventListener('input', (e) => {
        const activeObj = fabricCanvas.getActiveObject();
        if (activeObj && activeObj.type === 'textbox') {
            activeObj.set('fill', e.target.value);
            fabricCanvas.renderAll();
        }
    });
    
    // Filter settings
    document.getElementById('editor-filter').addEventListener('change', (e) => {
        const val = e.target.value;
        const bgImg = fabricCanvas.backgroundImage;
        if (!bgImg) return;
        
        bgImg.filters = [];
        
        if (val === 'grayscale') {
            bgImg.filters.push(new fabric.Image.filters.Grayscale());
        } else if (val === 'sepia') {
            bgImg.filters.push(new fabric.Image.filters.Sepia());
        } else if (val === 'invert') {
            bgImg.filters.push(new fabric.Image.filters.Invert());
        } else if (val === 'blur') {
            bgImg.filters.push(new fabric.Image.filters.Blur({ blur: 0.5 }));
        }
        
        bgImg.applyFilters();
        fabricCanvas.renderAll();
    });
}

// Live update for Meme text Overlay
const memeTop = document.getElementById('meme-top-text');
const memeBottom = document.getElementById('meme-bottom-text');
if (memeTop && memeBottom) {
    memeTop.addEventListener('input', applyMemeSettings);
    memeBottom.addEventListener('input', applyMemeSettings);
}

function applyMemeSettings() {
    if (currentTool !== 'meme-generator' || uploadedFiles.length === 0) return;
    const fileObj = uploadedFiles[0];
    
    const canvas = editorCanvas;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = fileObj.previewUrl;
    img.onload = () => {
        // Redraw base scaled image
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Font setup
        const fSize = parseInt(document.getElementById('meme-font-size').value);
        ctx.font = `bold ${fSize}px Impact, Arial, sans-serif`;
        ctx.fillStyle = 'white';
        ctx.strokeStyle = 'black';
        ctx.lineWidth = fSize / 8;
        ctx.textAlign = 'center';
        
        // Top text
        const topText = memeTop.value.toUpperCase();
        if (topText) {
            ctx.textBaseline = 'top';
            ctx.strokeText(topText, canvas.width / 2, 15);
            ctx.fillText(topText, canvas.width / 2, 15);
        }
        
        // Bottom text
        const bottomText = memeBottom.value.toUpperCase();
        if (bottomText) {
            ctx.textBaseline = 'bottom';
            ctx.strokeText(bottomText, canvas.width / 2, canvas.height - 15);
            ctx.fillText(bottomText, canvas.width / 2, canvas.height - 15);
        }
    };
}

// Live update for Watermark image
const watermarkImgText = document.getElementById('watermark-img-text');
const watermarkImgType = document.getElementById('watermark-img-type');
if (watermarkImgText && watermarkImgType) {
    watermarkImgText.addEventListener('input', applyWatermarkImgSettings);
    watermarkImgType.addEventListener('change', () => {
        const type = watermarkImgType.value;
        if (type === 'text') {
            document.getElementById('watermark-img-text-group').classList.remove('hidden');
            document.getElementById('watermark-img-image-group').classList.add('hidden');
        } else {
            document.getElementById('watermark-img-text-group').classList.add('hidden');
            document.getElementById('watermark-img-image-group').classList.remove('hidden');
        }
        applyWatermarkImgSettings();
    });
}
const watermarkImgFile = document.getElementById('watermark-img-file');
if (watermarkImgFile) {
    watermarkImgFile.addEventListener('change', applyWatermarkImgSettings);
}
const watermarkImgPos = document.getElementById('watermark-img-position');
if (watermarkImgPos) {
    watermarkImgPos.addEventListener('change', applyWatermarkImgSettings);
}

function applyWatermarkImgSettings() {
    if (currentTool !== 'watermark-img' || uploadedFiles.length === 0) return;
    const fileObj = uploadedFiles[0];
    
    const canvas = editorCanvas;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = fileObj.previewUrl;
    
    img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const type = watermarkImgType.value;
        const opacity = parseInt(document.getElementById('watermark-img-opacity').value) / 100;
        const pos = watermarkImgPos.value;
        
        ctx.globalAlpha = opacity;
        
        if (type === 'text') {
            const text = watermarkImgText.value;
            if (!text) return;
            
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.font = 'bold 24px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            if (pos === 'center') {
                ctx.fillText(text, canvas.width / 2, canvas.height / 2);
            } else if (pos === 'bottom-right') {
                ctx.textAlign = 'right';
                ctx.fillText(text, canvas.width - 20, canvas.height - 20);
            } else if (pos === 'bottom-left') {
                ctx.textAlign = 'left';
                ctx.fillText(text, 20, canvas.height - 20);
            } else if (pos === 'top-right') {
                ctx.textAlign = 'right';
                ctx.fillText(text, canvas.width - 20, 30);
            } else if (pos === 'top-left') {
                ctx.textAlign = 'left';
                ctx.fillText(text, 20, 30);
            } else if (pos === 'tile') {
                // Tiled drawing
                ctx.textAlign = 'center';
                for (let x = 50; x < canvas.width; x += 150) {
                    for (let y = 50; y < canvas.height; y += 100) {
                        ctx.fillText(text, x, y);
                    }
                }
            }
        } else {
            // Draw image watermark
            const file = watermarkImgFile.files[0];
            if (!file) return;
            
            const wImg = new Image();
            wImg.src = URL.createObjectURL(file);
            wImg.onload = () => {
                const w = Math.min(canvas.width * 0.3, wImg.width);
                const h = wImg.height * (w / wImg.width);
                
                let x = 0;
                let y = 0;
                
                if (pos === 'center') {
                    x = (canvas.width - w) / 2;
                    y = (canvas.height - h) / 2;
                } else if (pos === 'bottom-right') {
                    x = canvas.width - w - 20;
                    y = canvas.height - h - 20;
                } else if (pos === 'bottom-left') {
                    x = 20;
                    y = canvas.height - h - 20;
                } else if (pos === 'top-right') {
                    x = canvas.width - w - 20;
                    y = 20;
                } else if (pos === 'top-left') {
                    x = 20;
                    y = 20;
                } else if (pos === 'tile') {
                    for (let px = 20; px < canvas.width; px += w + 80) {
                        for (let py = 20; py < canvas.height; py += h + 80) {
                            ctx.drawImage(wImg, px, py, w, h);
                        }
                    }
                    ctx.globalAlpha = 1.0;
                    return; // Avoid final single draw
                }
                
                ctx.drawImage(wImg, x, y, w, h);
                ctx.globalAlpha = 1.0;
            };
        }
        ctx.globalAlpha = 1.0;
    };
}

// Manual events setup for face blurs / pixelates
let isDrawingBlur = false;
let blurStartPos = { x: 0, y: 0 };
let blurRects = [];

function setupBlurFaceEvents() {
    const canvas = editorCanvas;
    blurRects = []; // Reset on new image load
    
    canvas.onmousedown = (e) => {
        isDrawingBlur = true;
        const rect = canvas.getBoundingClientRect();
        blurStartPos.x = e.clientX - rect.left;
        blurStartPos.y = e.clientY - rect.top;
    };
    
    canvas.onmousemove = (e) => {
        if (!isDrawingBlur) return;
        const rect = canvas.getBoundingClientRect();
        const currentX = e.clientX - rect.left;
        const currentY = e.clientY - rect.top;
        
        const width = currentX - blurStartPos.x;
        const height = currentY - blurStartPos.y;
        
        // Redraw base image + existing blurs + current drag border
        redrawBlurCanvas();
        
        const ctx = canvas.getContext('2d');
        ctx.strokeStyle = '#ee6c4d';
        ctx.lineWidth = 2;
        ctx.strokeRect(blurStartPos.x, blurStartPos.y, width, height);
    };
    
    canvas.onmouseup = (e) => {
        if (!isDrawingBlur) return;
        isDrawingBlur = false;
        
        const rect = canvas.getBoundingClientRect();
        const endX = e.clientX - rect.left;
        const endY = e.clientY - rect.top;
        
        const x = Math.min(blurStartPos.x, endX);
        const y = Math.min(blurStartPos.y, endY);
        const w = Math.abs(endX - blurStartPos.x);
        const h = Math.abs(endY - blurStartPos.y);
        
        if (w > 5 && h > 5) {
            blurRects.push({ x, y, w, h });
        }
        
        redrawBlurCanvas();
    };
}

function redrawBlurCanvas() {
    const canvas = editorCanvas;
    const ctx = canvas.getContext('2d');
    const fileObj = uploadedFiles[0];
    
    const img = new Image();
    img.src = fileObj.previewUrl;
    img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const type = document.getElementById('blur-face-type').value;
        const strength = parseInt(document.getElementById('blur-face-strength').value);
        
        blurRects.forEach(r => {
            if (type === 'pixel') {
                pixelateRegion(ctx, r.x, r.y, r.w, r.h, strength);
            } else if (type === 'blur') {
                blurRegion(ctx, r.x, r.y, r.w, r.h, strength);
            } else if (type === 'black-bar') {
                ctx.fillStyle = 'black';
                ctx.fillRect(r.x, r.y, r.w, r.h);
            }
        });
    };
}

// Canvas blur & pixelate helper operations
function pixelateRegion(ctx, x, y, w, h, size) {
    const imgData = ctx.getImageData(x, y, w, h);
    const data = imgData.data;
    
    for (let r = 0; r < h; r += size) {
        for (let c = 0; c < w; c += size) {
            // Find average color of block
            let red = 0, green = 0, blue = 0, alpha = 0, count = 0;
            for (let pr = 0; pr < size && r + pr < h; pr++) {
                for (let pc = 0; pc < size && c + pc < w; pc++) {
                    const idx = ((r + pr) * w + (c + pc)) * 4;
                    red += data[idx];
                    green += data[idx + 1];
                    blue += data[idx + 2];
                    alpha += data[idx + 3];
                    count++;
                }
            }
            
            const avgR = red / count;
            const avgG = green / count;
            const avgB = blue / count;
            const avgA = alpha / count;
            
            // Paint block
            for (let pr = 0; pr < size && r + pr < h; pr++) {
                for (let pc = 0; pc < size && c + pc < w; pc++) {
                    const idx = ((r + pr) * w + (c + pc)) * 4;
                    data[idx] = avgR;
                    data[idx + 1] = avgG;
                    data[idx + 2] = avgB;
                    data[idx + 3] = avgA;
                }
            }
        }
    }
    
    ctx.putImageData(imgData, x, y);
}

function blurRegion(ctx, x, y, w, h, strength) {
    // Quick box blur for performance in Canvas
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = w;
    tempCanvas.height = h;
    
    // Draw section into temp
    tempCtx.drawImage(ctx.canvas, x, y, w, h, 0, 0, w, h);
    
    ctx.save();
    ctx.filter = `blur(${strength / 2}px)`;
    ctx.drawImage(tempCanvas, x, y, w, h);
    ctx.restore();
}

// Background Removal manual events
let isErasingBg = false;
let lastEraserPos = { x: 0, y: 0 };

function setupRemoveBgEvents() {
    const canvas = editorCanvas;
    const ctx = canvas.getContext('2d');
    
    // Chroma key coloring handler
    canvas.onclick = (e) => {
        // Toggle on chroma key if not erasing
        if (isErasingBg) return;
        
        const rect = canvas.getBoundingClientRect();
        const clickX = Math.round((e.clientX - rect.left) * (canvas.width / rect.width));
        const clickY = Math.round((e.clientY - rect.top) * (canvas.height / rect.height));
        
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        const targetIdx = (clickY * canvas.width + clickX) * 4;
        
        const targetR = data[targetIdx];
        const targetG = data[targetIdx + 1];
        const targetB = data[targetIdx + 2];
        
        // Update input picker
        const hex = "#" + ((1 << 24) + (targetR << 16) + (targetG << 8) + targetB).toString(16).slice(1);
        document.getElementById('remove-bg-color').value = hex;
        
        applyChromaKey(targetR, targetG, targetB);
    };
    
    // Manual Eraser drawing support
    canvas.onmousedown = (e) => {
        isErasingBg = true;
        const rect = canvas.getBoundingClientRect();
        lastEraserPos.x = (e.clientX - rect.left) * (canvas.width / rect.width);
        lastEraserPos.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    };
    
    canvas.onmousemove = (e) => {
        if (!isErasingBg) return;
        const rect = canvas.getBoundingClientRect();
        const curX = (e.clientX - rect.left) * (canvas.width / rect.width);
        const curY = (e.clientY - rect.top) * (canvas.height / rect.height);
        
        const size = parseInt(document.getElementById('remove-bg-eraser-size').value);
        
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out'; // Erase drawing
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lastEraserPos.x, lastEraserPos.y);
        ctx.lineTo(curX, curY);
        ctx.stroke();
        ctx.restore();
        
        lastEraserPos.x = curX;
        lastEraserPos.y = curY;
    };
    
    canvas.onmouseup = () => {
        isErasingBg = false;
    };
    
    // Picker updates trigger keying
    document.getElementById('remove-bg-color').addEventListener('input', (e) => {
        const hex = e.target.value;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        applyChromaKey(r, g, b);
    });
}

function applyChromaKey(tr, tg, tb) {
    const canvas = editorCanvas;
    const ctx = canvas.getContext('2d');
    const fileObj = uploadedFiles[0];
    
    const img = new Image();
    img.src = fileObj.previewUrl;
    img.onload = () => {
        // Redraw original to canvas
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const tolerance = parseInt(document.getElementById('remove-bg-tolerance').value);
        
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            // Distance calculation
            const dist = Math.sqrt(
                Math.pow(r - tr, 2) +
                Math.pow(g - tg, 2) +
                Math.pow(b - tb, 2)
            );
            
            if (dist < tolerance) {
                data[i + 3] = 0; // Transparent
            }
        }
        
        ctx.putImageData(imgData, 0, 0);
    };
}
