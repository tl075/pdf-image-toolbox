/* Image Tools Processing Logics */

window.imageTools = {
    async execute(toolId, files, progressCallback) {
        progressCallback(10);
        
        // Single file processing vs Multiple file processing
        const isSingleFileTool = ['crop-img', 'photo-editor', 'watermark-img', 'meme-generator', 'rotate-img', 'remove-bg', 'blur-face'].includes(toolId);
        
        if (isSingleFileTool) {
            return await this.processSingleFile(toolId, files[0], progressCallback);
        } else {
            return await this.processMultipleFiles(toolId, files, progressCallback);
        }
    },

    // Handle single-canvas-based image operations
    async processSingleFile(toolId, fileObj, progressCallback) {
        const canvas = document.getElementById('editor-canvas');
        let outputBlob = null;
        let ext = 'jpg';
        let mime = 'image/jpeg';
        
        progressCallback(30);
        
        if (toolId === 'crop-img') {
            if (!cropperInstance) throw new Error('切り抜きインスタンスが初期化されていません。');
            
            // Get cropped canvas
            const croppedCanvas = cropperInstance.getCroppedCanvas({
                imageSmoothingEnabled: true,
                imageSmoothingQuality: 'high'
            });
            
            outputBlob = await new Promise(resolve => croppedCanvas.toBlob(resolve, 'image/jpeg', 0.9));
        } else if (toolId === 'photo-editor') {
            if (!fabricCanvas) throw new Error('エディタキャンバスが初期化されていません。');
            
            // Clean selection borders before saving
            fabricCanvas.discardActiveObject().renderAll();
            
            const dataUrl = fabricCanvas.toDataURL({
                format: 'jpeg',
                quality: 0.9
            });
            outputBlob = await fetch(dataUrl).then(res => res.blob());
        } else if (toolId === 'watermark-img' || toolId === 'meme-generator' || toolId === 'blur-face' || toolId === 'remove-bg') {
            // Take the current canvas drawings state directly
            mime = toolId === 'remove-bg' ? 'image/png' : 'image/jpeg';
            ext = toolId === 'remove-bg' ? 'png' : 'jpg';
            outputBlob = await new Promise(resolve => canvas.toBlob(resolve, mime, 0.9));
        } else if (toolId === 'rotate-img') {
            // Apply rotation/flips from canvas context
            // Although UI provides rotate parameters, we can render the modifications
            outputBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
        }
        
        progressCallback(90);
        
        const originalName = fileObj.name.substring(0, fileObj.name.lastIndexOf('.'));
        return {
            blob: outputBlob,
            filename: `${originalName}_edited.${ext}`
        };
    },

    // Handle multiple file processes (e.g. Compress, Resize, Format Convert)
    async processMultipleFiles(toolId, files, progressCallback) {
        const total = files.length;
        const zip = new JSZip();
        
        let singleBlob = null;
        let singleFilename = '';
        
        for (let i = 0; i < total; i++) {
            const fileObj = files[i];
            const originalName = fileObj.name.substring(0, fileObj.name.lastIndexOf('.'));
            
            let processed = null;
            
            if (toolId === 'compress-img') {
                const quality = parseInt(document.getElementById('img-compress-quality').value) / 100;
                processed = await this.compressImageFile(fileObj.file, quality);
            } else if (toolId === 'resize-img') {
                processed = await this.resizeImageFile(fileObj.file);
            } else if (toolId === 'convert-img') {
                const format = document.getElementById('convert-img-format').value;
                processed = await this.convertImageFile(fileObj.file, format);
            }
            
            if (processed) {
                if (total === 1) {
                    singleBlob = processed.blob;
                    singleFilename = `${originalName}_processed.${processed.ext}`;
                } else {
                    zip.file(`${originalName}_processed.${processed.ext}`, processed.blob);
                }
            }
            
            progressCallback(10 + ((i + 1) / total) * 80);
        }
        
        if (total === 1) {
            return { blob: singleBlob, filename: singleFilename };
        } else {
            // Generate zip file for multiple files
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            return { blob: zipBlob, filename: 'processed_images.zip' };
        }
    },

    // Compression Core (uses Canvas quality factor)
    compressImageFile(file, quality) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    
                    // Force JPEG format for efficient size compression
                    canvas.toBlob((blob) => {
                        resolve({ blob, ext: 'jpg' });
                    }, 'image/jpeg', quality);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    },

    // Resizing Core
    resizeImageFile(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const mode = document.getElementById('resize-mode').value;
                    
                    let w = img.width;
                    let h = img.height;
                    
                    if (mode === 'percent') {
                        const percent = parseInt(document.getElementById('resize-percent').value) / 100;
                        w = img.width * percent;
                        h = img.height * percent;
                    } else {
                        const inputW = parseInt(document.getElementById('resize-width').value);
                        const inputH = parseInt(document.getElementById('resize-height').value);
                        const keepRatio = document.getElementById('resize-aspect-ratio').checked;
                        
                        if (keepRatio) {
                            if (inputW && !inputH) {
                                w = inputW;
                                h = img.height * (inputW / img.width);
                            } else if (!inputW && inputH) {
                                h = inputH;
                                w = img.width * (inputH / img.height);
                            } else if (inputW && inputH) {
                                const scale = Math.min(inputW / img.width, inputH / img.height);
                                w = img.width * scale;
                                h = img.height * scale;
                            }
                        } else {
                            w = inputW || img.width;
                            h = inputH || img.height;
                        }
                    }
                    
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    
                    // Match original mime or fallback jpeg
                    const mime = file.type || 'image/jpeg';
                    const ext = mime.split('/')[1] || 'jpg';
                    
                    canvas.toBlob((blob) => {
                        resolve({ blob, ext });
                    }, mime, 0.95);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    },

    // Format conversion Core
    convertImageFile(file, format) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    
                    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
                    
                    canvas.toBlob((blob) => {
                        resolve({ blob, ext });
                    }, format, 0.9);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }
};

// Canvas manual Rotations / Flips (Applies dynamically to active canvas viewport)
document.addEventListener('DOMContentLoaded', () => {
    const btnRotateL = document.getElementById('btn-img-rotate-left');
    const btnRotateR = document.getElementById('btn-img-rotate-right');
    const btnFlipH = document.getElementById('btn-img-flip-h');
    const btnFlipV = document.getElementById('btn-img-flip-v');
    
    if (btnRotateL) {
        btnRotateL.addEventListener('click', () => rotateCanvas(-90));
    }
    if (btnRotateR) {
        btnRotateR.addEventListener('click', () => rotateCanvas(90));
    }
    if (btnFlipH) {
        btnFlipH.addEventListener('click', () => flipCanvas(true, false));
    }
    if (btnFlipV) {
        btnFlipV.addEventListener('click', () => flipCanvas(false, true));
    }
});

function rotateCanvas(angle) {
    const canvas = document.getElementById('editor-canvas');
    const ctx = canvas.getContext('2d');
    
    // Copy current state
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(canvas, 0, 0);
    
    // Setup new dimensions for 90 degree shifts
    if (Math.abs(angle) === 90) {
        canvas.width = tempCanvas.height;
        canvas.height = tempCanvas.width;
    }
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.drawImage(tempCanvas, -tempCanvas.width / 2, -tempCanvas.height / 2);
    ctx.restore();
}

function flipCanvas(horizontal, vertical) {
    const canvas = document.getElementById('editor-canvas');
    const ctx = canvas.getContext('2d');
    
    // Copy current state
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(canvas, 0, 0);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(horizontal ? canvas.width : 0, vertical ? canvas.height : 0);
    ctx.scale(horizontal ? -1 : 1, vertical ? -1 : 1);
    ctx.drawImage(tempCanvas, 0, 0);
    ctx.restore();
}
