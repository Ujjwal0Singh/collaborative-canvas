class DrawingApplication {
    constructor() {
        console.log('Initializing Drawing Application...');
        
        this.canvas = new DrawingCanvas();
        this.websocket = new WebSocketManager();
        
        window.drawingCanvas = this.canvas;
        window.drawingApp = this;
        window.wsManager = this.websocket;

        this.initialize();
    }
    
    initialize() {
        this.websocket.connect();
        
        console.log('Drawing application initialized and connecting...');
    }
    
    undo() {
        console.log('Undo requested');
        this.websocket.undo();
    }
    
    redo() {
        console.log('Redo requested');
        this.websocket.redo();
    }
    
    sendDrawing(data) {
        this.websocket.sendDrawing(data);
    }
    
    sendCursorPosition(x, y) {
        this.websocket.sendCursorPosition(x, y);
    }
    
    clearCanvas() {
        this.websocket.clearCanvas();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, starting application...');
    new DrawingApplication();
});