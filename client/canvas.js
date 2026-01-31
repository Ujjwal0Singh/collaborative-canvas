class DrawingCanvas {
    constructor() {
        this.canvas = document.getElementById('drawingCanvas');
        this.cursorCanvas = document.getElementById('cursorLayer');
        this.ctx = this.canvas.getContext('2d');
        this.cursorCtx = this.cursorCanvas.getContext('2d');
        
        this.canvas.width = 800;
        this.canvas.height = 600;
        this.cursorCanvas.width = 800;
        this.cursorCanvas.height = 600;
        
        this.isDrawing = false;
        this.currentTool = 'brush';
        this.currentColor = '#000000';
        this.currentWidth = 5;
        this.lastX = 0;
        this.lastY = 0;

        this.userCursors = {};
        
        this.drawingStack = [];
        this.redoStack = [];
        
        this.setupCanvas();
        this.setupEventListeners();
        this.setupTools();
    }
    
    setupCanvas() {
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.cursorCtx.font = '12px Arial';
        this.cursorCtx.textBaseline = 'top';
    }
    
    setupEventListeners() {
        this.canvas.addEventListener('mousedown', this.startDrawing.bind(this));
        this.canvas.addEventListener('mousemove', this.draw.bind(this));
        this.canvas.addEventListener('mouseup', this.stopDrawing.bind(this));
        this.canvas.addEventListener('mouseout', this.stopDrawing.bind(this));
        
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        this.canvas.addEventListener('touchstart', (e) => {
            if (e.cancelable) e.preventDefault();
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;
            
            this.startDrawing({ clientX: x + rect.left, clientY: y + rect.top });
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            if (e.cancelable) e.preventDefault();
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;
            
            this.draw({ clientX: x + rect.left, clientY: y + rect.top });
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            if (e.cancelable) e.preventDefault();
            this.stopDrawing();
        });
    }
    
    setupTools() {
        document.querySelectorAll('[data-tool]').forEach(button => {
            button.addEventListener('click', () => {
                document.querySelectorAll('[data-tool]').forEach(btn => {
                    btn.classList.remove('active');
                });
                button.classList.add('active');
                this.currentTool = button.dataset.tool;
            });
        });
        
        const colors = [
            '#000000', '#FF0000', '#00FF00', '#0000FF',
            '#FFFF00', '#FF00FF', '#00FFFF', '#FF8800',
            '#8800FF', '#FFFFFF'
        ];
        
        const colorPicker = document.getElementById('colorPicker');
        colors.forEach(color => {
            const colorOption = document.createElement('div');
            colorOption.className = 'color-option';
            colorOption.style.backgroundColor = color;
            colorOption.dataset.color = color;
            colorOption.title = color;
            
            if (color === '#000000') {
                colorOption.classList.add('active');
            }
            
            colorOption.addEventListener('click', () => {
                document.querySelectorAll('.color-option').forEach(opt => {
                    opt.classList.remove('active');
                });
                colorOption.classList.add('active');
                this.currentColor = color;
            });
            
            colorPicker.appendChild(colorOption);
        });
        
        const brushSize = document.getElementById('brushSize');
        const brushSizeValue = document.getElementById('brushSizeValue');
        
        brushSize.addEventListener('input', () => {
            this.currentWidth = parseInt(brushSize.value);
            brushSizeValue.textContent = this.currentWidth + 'px';
        });
        
        document.getElementById('undoBtn').addEventListener('click', () => {
            window.drawingApp.undo();
        });
        
        document.getElementById('redoBtn').addEventListener('click', () => {
            window.drawingApp.redo();
        });

        document.getElementById('clearBtn').addEventListener('click', () => {
            if (confirm('Clear the entire canvas for all users?')) {
                window.drawingApp.clearCanvas();
            }
        });
    }
    
    getCanvasCoordinates(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: x * scaleX,
            y: y * scaleY
        };
    }
    
    startDrawing(e) {
        this.isDrawing = true;
        const { x, y } = this.getCanvasCoordinates(e);
        [this.lastX, this.lastY] = [x, y];
        
        this.drawPoint(x, y);
        
        window.drawingApp.sendCursorPosition(x, y);
    }
    
    draw(e) {
        const { x, y } = this.getCanvasCoordinates(e);
        
        if (this.isDrawing) {
            this.drawLine(this.lastX, this.lastY, x, y);
            
            const drawingData = {
                type: this.currentTool,
                x: x,
                y: y,
                lastX: this.lastX,
                lastY: this.lastY,
                color: this.currentColor,
                width: this.currentWidth
            };
            
            window.drawingApp.sendDrawing(drawingData);
            
            [this.lastX, this.lastY] = [x, y];
        }
        
        window.drawingApp.sendCursorPosition(x, y);
    }
    
    stopDrawing() {
        this.isDrawing = false;
    }
    
    drawPoint(x, y) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, this.currentWidth / 2, 0, Math.PI * 2);
        this.ctx.fillStyle = this.currentTool === 'eraser' ? 'white' : this.currentColor;
        this.ctx.fill();
    }
    
    drawLine(x1, y1, x2, y2) {
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.strokeStyle = this.currentTool === 'eraser' ? 'white' : this.currentColor;
        this.ctx.lineWidth = this.currentWidth;
        this.ctx.stroke();
    }

    drawFromServer(data) {
        const originalColor = this.ctx.strokeStyle;
        const originalWidth = this.ctx.lineWidth;
        const originalFill = this.ctx.fillStyle;
        
        if (data.isPoint) {
            this.ctx.beginPath();
            this.ctx.arc(data.x, data.y, data.width / 2, 0, Math.PI * 2);
            this.ctx.fillStyle = data.type === 'eraser' ? 'white' : data.color;
            this.ctx.fill();
        } else {
            this.ctx.beginPath();
            this.ctx.moveTo(data.lastX, data.lastY);
            this.ctx.lineTo(data.x, data.y);
            this.ctx.strokeStyle = data.type === 'eraser' ? 'white' : data.color;
            this.ctx.lineWidth = data.width;
            this.ctx.stroke();
        }
        
        this.ctx.strokeStyle = originalColor;
        this.ctx.lineWidth = originalWidth;
        this.ctx.fillStyle = originalFill;
    }
    
    updateUserCursor(userId, x, y, color, username) {
        this.userCursors[userId] = { x, y, color, username, timestamp: Date.now() };
        this.renderCursors();
    }
    
    removeUserCursor(userId) {
        delete this.userCursors[userId];
        this.renderCursors();
    }
    
    renderCursors() {
        this.cursorCtx.clearRect(0, 0, this.cursorCanvas.width, this.cursorCanvas.height);
        
        const now = Date.now();
        
        for (const userId in this.userCursors) {
            const cursor = this.userCursors[userId];
            
            if (now - cursor.timestamp > 2000) {
                delete this.userCursors[userId];
                continue;
            }
            
            this.cursorCtx.beginPath();
            this.cursorCtx.moveTo(cursor.x, cursor.y - 10);
            this.cursorCtx.lineTo(cursor.x, cursor.y + 10);
            this.cursorCtx.moveTo(cursor.x - 10, cursor.y);
            this.cursorCtx.lineTo(cursor.x + 10, cursor.y);
            this.cursorCtx.strokeStyle = cursor.color;
            this.cursorCtx.lineWidth = 2;
            this.cursorCtx.stroke();
            
            this.cursorCtx.fillStyle = cursor.color;
            this.cursorCtx.fillText(cursor.username, cursor.x + 15, cursor.y - 15);
        }
    }
    
    clear() {
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.cursorCtx.clearRect(0, 0, this.cursorCanvas.width, this.cursorCanvas.height);
    }
    
    saveState() {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        this.drawingStack.push(imageData);
        
        if (this.drawingStack.length > 50) {
            this.drawingStack.shift();
        }
    }
    
    restoreState() {
        if (this.drawingStack.length > 0) {
            const lastState = this.drawingStack.pop();
            this.redoStack.push(this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height));
            this.ctx.putImageData(lastState, 0, 0);
            return true;
        }
        return false;
    }
    
    redoAction() {
        if (this.redoStack.length > 0) {
            const nextState = this.redoStack.pop();
            this.drawingStack.push(this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height));
            this.ctx.putImageData(nextState, 0, 0);
            return true;
        }
        return false;
    }
}