class WebSocketManager {
    constructor() {
        this.socket = null;
        this.userId = null;
        this.username = null;
        this.userColor = null;
        this.isConnected = false;
        
        this.lastCursorUpdate = 0;
        this.cursorUpdateInterval = 100; 
        
        this.drawBuffer = [];
        this.bufferInterval = null;
    }
    
    connect() {
        try {
            this.socket = io({
                transports: ['websocket', 'polling'],
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000
            });
            
            this.socket.on('connect', () => {
                console.log('Connected to server with ID:', this.socket.id);
                this.isConnected = true;
                this.userId = this.socket.id;
                this.updateStatus('Connected ✓', 'success');
                
                this.startBufferProcessing();
            });
            
            this.socket.on('init', (data) => {
                console.log('Initialization data received:', data);
                this.username = data.username;
                this.userId = data.userId;
                this.userColor = data.userColor;
                
                const usernameElement = document.getElementById('username');
                if (usernameElement) {
                    usernameElement.textContent = this.username;
                    usernameElement.style.color = this.userColor;
                }
                
                if (data.users) {
                    this.updateUsersList(data.users);
                }
                
                if (data.history && Array.isArray(data.history)) {
                    console.log('Drawing', data.history.length, 'history items');
                    setTimeout(() => {
                        data.history.forEach(drawing => {
                            if (drawing.userId !== this.userId) {
                                window.drawingCanvas.drawFromServer(drawing);
                            }
                        });
                    }, 100);
                }
            });
            
            this.socket.on('drawing', (data) => {
                if (data.userId !== this.userId) {
                    window.drawingCanvas.drawFromServer(data);
                }
            });
            
            this.socket.on('cursorUpdate', (data) => {
                if (data.userId !== this.userId) {
                    window.drawingCanvas.updateUserCursor(
                        data.userId,
                        data.x,
                        data.y,
                        data.color,
                        data.username || `User${data.userId.substring(0, 4)}`
                    );
                }
            });
            
            this.socket.on('undo', (data) => {
                console.log('Undo received from server');
                window.drawingCanvas.clear();
            });
            
            this.socket.on('redo', (data) => {
                if (data.action) {
                    window.drawingCanvas.drawFromServer(data.action);
                }
            });
            
            this.socket.on('userJoined', (user) => {
                console.log('User joined:', user);
                this.addUserToList(user);
            });
            
            this.socket.on('userLeft', (data) => {
                console.log('User left:', data.id);
                this.removeUserFromList(data.id);
                window.drawingCanvas.removeUserCursor(data.id);
            });
            
            this.socket.on('usersUpdate', (users) => {
                console.log('Users update:', users);
                this.updateUsersList(users);
            });
            
            this.socket.on('clearCanvas', () => {
                window.drawingCanvas.clear();
            });
            
            this.socket.on('disconnect', () => {
                console.log('Disconnected from server');
                this.isConnected = false;
                this.updateStatus('Disconnected', 'error');
                this.stopBufferProcessing();
            });
            
            this.socket.on('connect_error', (error) => {
                console.error('Connection error:', error);
                this.updateStatus('Connection failed. Retrying...', 'error');
            });
            
        } catch (error) {
            console.error('Failed to connect:', error);
            this.updateStatus('Connection failed', 'error');
        }
    }
    
    startBufferProcessing() {
        this.bufferInterval = setInterval(() => {
            if (this.drawBuffer.length > 0 && this.isConnected) {
                const data = this.drawBuffer.shift();
                this.socket.emit('draw', data);
            }
        }, 50);
    }
    
    stopBufferProcessing() {
        if (this.bufferInterval) {
            clearInterval(this.bufferInterval);
            this.bufferInterval = null;
        }
    }
    
    sendDrawing(data) {
        if (!this.isConnected) {
            console.warn('Not connected, cannot send drawing');
            return;
        }
        
        const drawingData = {
            ...data,
            userId: this.userId
        };
        
        this.drawBuffer.push(drawingData);
        
        if (this.drawBuffer.length > 100) {
            this.drawBuffer = this.drawBuffer.slice(-50);
        }
    }
    
    sendCursorPosition(x, y) {
        const now = Date.now();
        if (now - this.lastCursorUpdate > this.cursorUpdateInterval) {
            if (this.isConnected) {
                this.socket.emit('cursorMove', { 
                    x: Math.round(x), 
                    y: Math.round(y) 
                });
                this.lastCursorUpdate = now;
            }
        }
    }
    
    undo() {
        if (this.isConnected) {
            this.socket.emit('undo');
        }
    }
    
    redo() {
        if (this.isConnected) {
            this.socket.emit('redo');
        }
    }
    
    clearCanvas() {
        if (this.isConnected) {
            this.socket.emit('clearCanvas');
        }
    }
    
    updateUsersList(users) {
        const usersList = document.getElementById('usersList');
        if (!usersList) return;
        
        usersList.innerHTML = '';
        
        if (!users || users.length === 0) {
            usersList.innerHTML = '<div class="no-users">No other users online</div>';
            return;
        }
        
        users.forEach(user => {
            if (user.id !== this.userId) {
                this.addUserToList(user);
            }
        });
        
        if (this.username && this.userColor) {
            const currentUserItem = document.createElement('div');
            currentUserItem.className = 'user-item current-user';
            currentUserItem.style.borderLeftColor = this.userColor;
            currentUserItem.style.backgroundColor = '#f0f8ff';
            
            currentUserItem.innerHTML = `
                <div class="user-color" style="background-color: ${this.userColor}"></div>
                <span><strong>${this.username} (You)</strong></span>
            `;
            
            usersList.insertBefore(currentUserItem, usersList.firstChild);
        }
    }
    
    addUserToList(user) {
        const usersList = document.getElementById('usersList');
        if (!usersList) return;
        
        const existingUser = usersList.querySelector(`[data-user-id="${user.id}"]`);
        if (existingUser) return;
        
        const userItem = document.createElement('div');
        userItem.className = 'user-item';
        userItem.dataset.userId = user.id;
        userItem.style.borderLeftColor = user.color;
        
        userItem.innerHTML = `
            <div class="user-color" style="background-color: ${user.color}"></div>
            <span>${user.username}</span>
        `;
        
        usersList.appendChild(userItem);
    }
    
    removeUserFromList(userId) {
        const userItem = document.querySelector(`[data-user-id="${userId}"]`);
        if (userItem) {
            userItem.remove();
        }
    }
    
    updateStatus(message, type) {
        const status = document.getElementById('status');
        if (!status) return;
        
        status.textContent = message;
        status.className = 'status';
        
        if (type === 'success') {
            status.classList.add('status-success');
        } else if (type === 'error') {
            status.classList.add('status-error');
        }
    }
}