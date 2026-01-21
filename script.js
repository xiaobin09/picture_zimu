document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const imageInput = document.getElementById('imageInput');
    const subtitleText = document.getElementById('subtitleText');
    const canvas = document.getElementById('mainCanvas');
    const ctx = canvas.getContext('2d');
    const previewContainer = document.getElementById('previewContainer');
    const emptyState = document.getElementById('emptyState');
    const warningMsg = document.getElementById('warningMsg');
    const downloadBtn = document.getElementById('downloadBtn');

    // Input Elements map
    const inputs = {
        subtitleHeight: document.getElementById('subtitleHeight'),
        fontSize: document.getElementById('fontSize'),
        fontFamily: document.getElementById('fontFamily'),
        fontColor: document.getElementById('fontColor'),
        bgColor: document.getElementById('bgColor'),
        strokeColor: document.getElementById('strokeColor'),
        strokeWidth: document.getElementById('strokeWidth'),
        lineGap: document.getElementById('lineGap'),
        bgAlpha: document.getElementById('bgAlpha'),
        textAlign: document.getElementById('textAlign'),
        paddingX: document.getElementById('paddingX'),
        textOffsetY: document.getElementById('textOffsetY'),
        fontWeight: document.getElementById('fontWeight'),
        useDividerLine: document.getElementById('useDividerLine')
    };

    // Color Hex Display Update
    ['fontColor', 'bgColor', 'strokeColor'].forEach(id => {
        const el = document.getElementById(id);
        const hexDisplay = document.getElementById(id + 'Hex');
        el.addEventListener('input', () => {
            hexDisplay.textContent = el.value.toUpperCase();
            render();
        });
    });

    // State
    let originalImage = null;
    let imageLoaded = false;

    // Initialize
    function init() {
        // Add event listeners to all inputs
        Object.values(inputs).forEach(input => {
            input.addEventListener('input', render);
        });
        subtitleText.addEventListener('input', render);

        // File upload handling
        imageInput.addEventListener('change', handleImageUpload);
        
        // Handle drag and drop on preview container
        previewContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
            previewContainer.classList.add('border-blue-500');
        });
        previewContainer.addEventListener('dragleave', () => {
            previewContainer.classList.remove('border-blue-500');
        });
        previewContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            previewContainer.classList.remove('border-blue-500');
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFile(e.dataTransfer.files[0]);
            }
        });

        // Download
        downloadBtn.addEventListener('click', downloadImage);

        // Initial Load from LocalStorage (Optional, good UX)
        loadSettings();
    }

    function handleImageUpload(e) {
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    }

    function handleFile(file) {
        if (!file.type.match('image.*')) {
            alert('请上传图片文件 (JPG, PNG, WEBP)');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                originalImage = img;
                imageLoaded = true;
                emptyState.style.display = 'none';
                render();
            };
            img.onerror = () => {
                alert('图片加载失败');
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    function render() {
        if (!imageLoaded || !originalImage) return;

        // Get parameters
        const params = {
            subtitleHeight: parseInt(inputs.subtitleHeight.value) || 25,
            fontSize: parseInt(inputs.fontSize.value) || 15,
            fontFamily: inputs.fontFamily.value,
            fontColor: inputs.fontColor.value,
            bgColor: inputs.bgColor.value,
            strokeColor: inputs.strokeColor.value,
            strokeWidth: parseInt(inputs.strokeWidth.value) || 0,
            lineGap: parseInt(inputs.lineGap.value) || 0,
            bgAlpha: parseFloat(inputs.bgAlpha.value),
            textAlign: inputs.textAlign.value,
            paddingX: parseInt(inputs.paddingX.value) || 24,
            textOffsetY: parseInt(inputs.textOffsetY.value) || 0, // Used as Text Offset Y now
            fontWeight: inputs.fontWeight.value,
            useDividerLine: inputs.useDividerLine.checked,
            text: subtitleText.value
        };

        // Validate alpha
        if (isNaN(params.bgAlpha)) params.bgAlpha = 0.6;
        if (params.bgAlpha < 0) params.bgAlpha = 0;
        if (params.bgAlpha > 1) params.bgAlpha = 1;

        // Filter empty lines? No, allow manual spacing control, but trim whitespace
        // Splitting by newline
        const activeLines = params.text.split('\n'); 
        const numLines = activeLines.length;

        // Calculate Canvas Size
        // Height = Original Height + (Lines - 1) * (Subtitle Height + Gap)
        // If lines <= 1, height = Original Height
        let totalHeight = originalImage.height;
        if (numLines > 1) {
            totalHeight += (numLines - 1) * (params.subtitleHeight + params.lineGap);
        }

        canvas.width = originalImage.width;
        canvas.height = totalHeight;

        // 1. Draw Original Image (Top)
        ctx.drawImage(originalImage, 0, 0);

        // Configure Context for Text & Mask
        const hexToRgb = (hex) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : { r: 0, g: 0, b: 0 };
        };
        const rgb = hexToRgb(params.bgColor);
        const bgFillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${params.bgAlpha})`;

        ctx.font = `${params.fontWeight} ${params.fontSize}px ${params.fontFamily}`;
        ctx.textBaseline = 'middle';
        ctx.lineWidth = params.strokeWidth;

        // Helper to draw mask and text at a specific Y position (top of the slice)
        const drawSliceContent = (yPos, text) => {
            // Draw Mask
            ctx.fillStyle = bgFillStyle;
            ctx.fillRect(0, yPos, canvas.width, params.subtitleHeight);

            // Draw Text
            if (text.trim()) {
                let textX;
                if (params.textAlign === 'left') {
                    textX = params.paddingX;
                    ctx.textAlign = 'left';
                } else if (params.textAlign === 'right') {
                    textX = canvas.width - params.paddingX;
                    ctx.textAlign = 'right';
                } else {
                    textX = canvas.width / 2;
                    ctx.textAlign = 'center';
                }

                // Text Y is middle of the slice + optional offset
                const textY = yPos + (params.subtitleHeight / 2) + params.textOffsetY; 

                ctx.fillStyle = params.fontColor;
                ctx.strokeStyle = params.strokeColor;

                if (params.strokeWidth > 0) {
                    ctx.strokeText(text, textX, textY);
                }
                ctx.fillText(text, textX, textY);
            }
        };

        // 2. Process First Line (on Original Image)
        if (numLines > 0) {
            // Position: Bottom of original image
            const firstSliceY = originalImage.height - params.subtitleHeight;
            drawSliceContent(firstSliceY, activeLines[0]);
        }

        // 3. Process Subsequent Lines (Appended Slices)
        for (let i = 1; i < numLines; i++) {
            // Calculate Y position for this slice
            // Start after original image
            // Previous slices: (i-1)
            // Height of previous stuff = Original Height + (i-1)*(SubtitleHeight + Gap)
            // But we need to add the gap before this slice
            const currentY = originalImage.height + (i - 1) * (params.subtitleHeight + params.lineGap) + params.lineGap;

            // Fill Gap with Image content (Extended slice) or keep transparent/white?
            // User request: "Remove white bars", "Seamless shadow".
            // If Gap > 0, it creates a space. 
            // If we want "Seamless", Gap should be 0 OR we should fill the gap with image content too?
            // "Cutting effect" usually means a physical gap.
            // If user sees white bars, it's because the canvas background is white (default).
            // Let's assume user wants params.lineGap = 0 by default, OR if there is a gap, it should be transparent?
            // But canvas is exported as PNG. Transparent gap = transparent in PNG.
            // If user screenshot shows white bars disrupting the shadow, it implies the gap is breaking the immersion.
            
            // To fix "White bars", we ensure:
            // 1. Default lineGap is 0 (already done in UI default).
            // 2. If lineGap > 0, maybe we should NOT draw a white line?
            // 3. The user said "All text rows have shadow mask".
            
            // The issue in the screenshot might be that the "Gap" area is not covered by the shadow mask of the row above or below.
            // In "Movie Join" mode:
            // Row 1 (Top)
            // [Gap] -> White/Transparent
            // Row 2 (Slice) -> Has Image + Shadow Mask
            
            // If the user wants NO white bar, they should set Gap to 0.
            // BUT, if they want "Cutting effect" (visual separation) but NOT white bars... maybe they want a thin dark line?
            // Or maybe they just experienced Gap=10 default and didn't want it.
            // The screenshot shows HUGE white gaps.
            
            // Action:
            // 1. Ensure UI default for gap is 0 (Done).
            // 2. Logic: The gap is just empty space on canvas. 
            // We should just ensure we copy the image correctly.
            
            // Draw Image Slice (Copy from bottom of original image)
            // Source Y: originalImage.height - params.subtitleHeight
            const sx = 0;
            const sy = originalImage.height - params.subtitleHeight;
            const sw = originalImage.width;
            const sh = params.subtitleHeight;

            ctx.drawImage(originalImage, sx, sy, sw, sh, 0, currentY, sw, sh);

            // Draw Divider Line if enabled (In the gap above this slice)
            if (params.useDividerLine && params.lineGap > 0) {
                 const gapY = currentY - params.lineGap;
                 // Draw in the middle of the gap
                 const lineY = gapY + params.lineGap / 2;
                 ctx.beginPath();
                 ctx.moveTo(0, lineY);
                 ctx.lineTo(canvas.width, lineY);
                 ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'; 
                 ctx.lineWidth = 1;
                 ctx.stroke();
            }

            // Draw Mask and Text
            drawSliceContent(currentY, activeLines[i]);
        }

        // Warning if height is crazy large? (Optional)
        if (canvas.height > 10000) {
             warningMsg.textContent = "⚠️ 图片高度过大，可能导致导出失败";
             warningMsg.classList.remove('hidden');
        } else {
             warningMsg.classList.add('hidden');
        }

        saveSettings(params);
    }

    function downloadImage() {
        if (!imageLoaded) return;
        
        // Convert canvas to blob/url
        const link = document.createElement('a');
        link.download = `subtitle_${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }

    function saveSettings(params) {
        // Exclude text from settings persistence? Or keep it?
        // PRD: "Preserve last parameters and text (localStorage)"
        const settings = { ...params };
        localStorage.setItem('subtitleGenSettings', JSON.stringify(settings));
    }

    function loadSettings() {
        const saved = localStorage.getItem('subtitleGenSettings');
        if (saved) {
            try {
                const settings = JSON.parse(saved);
                
                // Apply to inputs
                if (settings.subtitleHeight) inputs.subtitleHeight.value = settings.subtitleHeight;
                if (settings.fontSize) inputs.fontSize.value = settings.fontSize;
                if (settings.fontFamily) inputs.fontFamily.value = settings.fontFamily;
                if (settings.fontColor) {
                    inputs.fontColor.value = settings.fontColor;
                    document.getElementById('fontColorHex').textContent = settings.fontColor.toUpperCase();
                }
                if (settings.bgColor) {
                    inputs.bgColor.value = settings.bgColor;
                    document.getElementById('bgColorHex').textContent = settings.bgColor.toUpperCase();
                }
                if (settings.strokeColor) {
                    inputs.strokeColor.value = settings.strokeColor;
                    document.getElementById('strokeColorHex').textContent = settings.strokeColor.toUpperCase();
                }
                if (settings.strokeWidth !== undefined) inputs.strokeWidth.value = settings.strokeWidth;
                if (settings.lineGap !== undefined) inputs.lineGap.value = settings.lineGap;
                if (settings.bgAlpha !== undefined) inputs.bgAlpha.value = settings.bgAlpha;
                if (settings.textAlign) inputs.textAlign.value = settings.textAlign;
                if (settings.paddingX !== undefined) inputs.paddingX.value = settings.paddingX;
                if (settings.textOffsetY !== undefined) inputs.textOffsetY.value = settings.textOffsetY;
                if (settings.fontWeight) inputs.fontWeight.value = settings.fontWeight;
                if (settings.useDividerLine !== undefined) inputs.useDividerLine.checked = settings.useDividerLine;
                if (settings.text) subtitleText.value = settings.text;

            } catch (e) {
                console.error('Failed to load settings', e);
            }
        }
    }

    init();
});