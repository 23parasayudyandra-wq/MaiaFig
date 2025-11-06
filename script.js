document.addEventListener('DOMContentLoaded', () => {
    // 1. Setup Canvas and Context
    const canvas = document.getElementById('drawing-canvas');
    const ctx = canvas.getContext('2d');
    const canvasOverlay = document.querySelector('.canvas-overlay');

    // History and State Management
    const history = [];
    let historyPointer = -1;
    let isDrawing = false;
    let currentColor = document.getElementById('color-picker').value;
    let currentSize = parseInt(document.getElementById('brush-size').value);
    let currentOpacity = parseInt(document.getElementById('opacity-slider').value) / 100;
    let currentBrushType = 'pen'; 
    let lastX = 0;
    let lastY = 0;

    // --- UI Element References ---
    const colorPicker = document.getElementById('color-picker');
    const brushSizeSlider = document.getElementById('brush-size');
    const brushSizeValue = document.getElementById('brush-size-val');
    const opacitySlider = document.getElementById('opacity-slider');
    const opacityValue = document.getElementById('opacity-val');
    const brushOptions = document.querySelectorAll('.brush-option');
    const filterSelect = document.getElementById('filter-select');

    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');
    const clearBtn = document.getElementById('clear-btn');
    const saveBtn = document.getElementById('save-btn');
    const promptBtn = document.getElementById('prompt-btn');

    const menuToggle = document.querySelector('.menu-toggle');
    const mainNav = document.querySelector('.main-nav');

    // --- Core Functions ---

    const resizeCanvas = () => {
        const canvasArea = document.querySelector('.canvas-area');
        
        // Save old state before resizing
        const oldImageData = historyPointer >= 0 ? history[historyPointer] : null;

        canvas.width = canvasArea.clientWidth - 10;
        canvas.height = canvasArea.clientHeight - 10;
        
        // Restore drawing after resize
        if (oldImageData) {
            const img = new Image();
            img.onload = () => {
                ctx.drawImage(img, 0, 0);
            };
            img.src = oldImageData;
        }

        // Reapply global context settings
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.globalAlpha = currentOpacity;
    };
    
    const saveState = () => {
        if (historyPointer < history.length - 1) {
            history.splice(historyPointer + 1);
        }
        history.push(canvas.toDataURL());
        historyPointer++;
        updateUndoRedoButtons();
    };

    const restoreState = () => {
        if (historyPointer >= 0) {
            const img = new Image();
            img.onload = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0);
            };
            img.src = history[historyPointer];
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        updateUndoRedoButtons();
    };

    const updateUndoRedoButtons = () => {
        undoBtn.disabled = historyPointer <= 0;
        redoBtn.disabled = historyPointer >= history.length - 1;
    };

    const setBrushSettings = () => {
        switch (currentBrushType) {
            case 'eraser':
                ctx.strokeStyle = 'white';
                ctx.globalAlpha = 1; 
                ctx.lineWidth = currentSize;
                ctx.lineCap = 'round';
                break;
            case 'pen':
                ctx.strokeStyle = currentColor;
                ctx.globalAlpha = currentOpacity;
                ctx.lineWidth = currentSize;
                ctx.lineCap = 'round';
                break;
            case 'marker':
                // Marker effect: semi-transparent, flat tip
                ctx.strokeStyle = currentColor;
                ctx.globalAlpha = currentOpacity * 0.7; 
                ctx.lineWidth = currentSize * 1.5; // Wider for marker
                ctx.lineCap = 'butt';
                break;
            case 'airbrush':
                // Airbrush effect: lower opacity, wider stroke handled in the draw function
                ctx.strokeStyle = currentColor;
                ctx.globalAlpha = currentOpacity * 0.1; // Very low base opacity
                ctx.lineWidth = currentSize * 3; // Wide base
                ctx.lineCap = 'round';
                break;
            default:
                ctx.strokeStyle = currentColor;
                ctx.globalAlpha = currentOpacity;
                ctx.lineWidth = currentSize;
                ctx.lineCap = 'round';
                break;
        }
    };

    // --- Drawing Handlers ---

    function getCoords(e) {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX || e.touches[0].clientX) - rect.left;
        const y = (e.clientY || e.touches[0].clientY) - rect.top;
        return { x, y };
    }

    function startDrawing(e) {
        isDrawing = true;
        canvasOverlay.classList.add('hidden');
        const { x, y } = getCoords(e);
        lastX = x;
        lastY = y;
        setBrushSettings();
    }

    function draw(e) {
        if (!isDrawing) return;
        e.preventDefault(); 
        
        const { x, y } = getCoords(e);
        
        setBrushSettings(); // Re-set settings in case opacity was changed during stroke

        if (currentBrushType === 'airbrush') {
            // Specialized airbrush logic
            for (let i = 0; i < 5; i++) {
                ctx.beginPath();
                const offsetX = (Math.random() - 0.5) * currentSize * 2;
                const offsetY = (Math.random() - 0.5) * currentSize * 2;
                ctx.arc(x + offsetX, y + offsetY, currentSize / 4, 0, Math.PI * 2);
                ctx.fillStyle = ctx.strokeStyle; // Use fill for airbrush dots
                ctx.fill(); 
            }
        } else {
            // Standard brush logic
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(x, y);
            ctx.stroke();
            [lastX, lastY] = [x, y];
        }
        
        [lastX, lastY] = [x, y];
    }

    function stopDrawing() {
        if (!isDrawing) return;
        isDrawing = false;
        ctx.closePath();
        saveState(); // Save state after each completed stroke
    }


    // --- Event Listeners ---
    
    // Canvas Listeners
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    
    canvas.addEventListener('touchstart', startDrawing);
    canvas.addEventListener('touchmove', draw);
    canvas.addEventListener('touchend', stopDrawing);
    
    // Tool Listeners
    colorPicker.addEventListener('input', (e) => currentColor = e.target.value);
    brushSizeSlider.addEventListener('input', (e) => {
        currentSize = parseInt(e.target.value);
        brushSizeValue.textContent = currentSize;
    });
    opacitySlider.addEventListener('input', (e) => {
        currentOpacity = parseInt(e.target.value) / 100;
        opacityValue.textContent = parseInt(e.target.value);
    });

    brushOptions.forEach(button => {
        button.addEventListener('click', (e) => {
            brushOptions.forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            currentBrushType = e.target.getAttribute('data-type');
        });
    });

    filterSelect.addEventListener('change', (e) => {
        const filter = e.target.value;
        if (filter !== 'none') {
            alert(`Filter "${filter}" selected. (Feature requires image processing library or complex pixel manipulation.)`);
        }
        // Placeholder for filter implementation
    });

    // Navigation and Action Listeners
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('active'));

    undoBtn.addEventListener('click', () => {
        if (historyPointer > 0) {
            historyPointer--;
            restoreState();
        }
    });

    redoBtn.addEventListener('click', () => {
        if (historyPointer < history.length - 1) {
            historyPointer++;
            restoreState();
        }
    });

    clearBtn.addEventListener('click', () => {
        if (confirm("Are you sure you want to clear the canvas?")) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            saveState(); 
        }
    });

    saveBtn.addEventListener('click', () => {
        const dataURL = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataURL;
        a.download = 'MaiaFig_Artwork.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });
    
    promptBtn.addEventListener('click', () => {
        const promptText = prompt("Enter your creative prompt for the AI (e.g., 'a serene mountain range painted in glowing colors'):");
        if (promptText) {
            alert(`AI Prompt submitted: "${promptText}". (Integration with an external AI API like DALL-E or Stable Diffusion is required here.)`);
        }
    });


    // --- Initialization ---
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Initialize the canvas with a background (necessary for proper erasing)
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    saveState(); // Save initial blank state
});