const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(express.static(path.join(__dirname, '../client')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/index.html'));
});

const users = new Map();
const drawingHistory = [];
let historyPointer = -1;
const userColors = {};

function getUserColor(userId) {
    if (!userColors[userId]) {
        const colors = [
            '#FF0000', '#00FF00', '#0000FF', '#FFFF00',
            '#FF00FF', '#00FFFF', '#FF8800', '#8800FF',
            '#FF4444', '#44FF44', '#4444FF', '#FFFF44'
        ];
        const randomIndex = Math.floor(Math.random() * colors.length);
        userColors[userId] = colors[randomIndex];
    }
    return userColors[userId];
}

io.on('connection', (socket) => {
    console.log('New user connected:', socket.id);
    
    const username = `User${Math.floor(Math.random() * 1000)}`;
    const userColor = getUserColor(socket.id);
    
    users.set(socket.id, {
        id: socket.id,
        username,
        color: userColor,
        cursor: { x: 0, y: 0 }
    });

    socket.emit('init', {
        users: Array.from(users.values()),
        history: drawingHistory.slice(0, historyPointer + 1),
        userColor,
        username,
        userId: socket.id
    });
    
    socket.broadcast.emit('userJoined', {
        id: socket.id,
        username,
        color: userColor
    });
    
    io.emit('usersUpdate', Array.from(users.values()));
    
    socket.on('draw', (data) => {
        console.log('Drawing received from', socket.id, data);
        
        const drawingData = {
            ...data,
            userId: socket.id,
            timestamp: Date.now(),
            id: Date.now() + '-' + Math.random().toString(36).substr(2, 9)
        };
        
        if (historyPointer < drawingHistory.length - 1) {
            drawingHistory.splice(historyPointer + 1);
        }
        
        drawingHistory.push(drawingData);
        historyPointer++;
        
        socket.broadcast.emit('drawing', drawingData);
    });
    
    socket.on('cursorMove', (data) => {
        const user = users.get(socket.id);
        if (user) {
            user.cursor = { x: data.x, y: data.y };
        }
        
        socket.broadcast.emit('cursorUpdate', {
            ...data,
            userId: socket.id,
            color: userColor,
            username
        });
    });
    
    socket.on('undo', () => {
        if (historyPointer >= 0) {
            historyPointer--;
            io.emit('undo', { 
                userId: socket.id,
                pointer: historyPointer 
            });
        }
    });
    
    socket.on('redo', () => {
        if (historyPointer < drawingHistory.length - 1) {
            historyPointer++;
            const action = drawingHistory[historyPointer];
            io.emit('redo', {
                action: action,
                pointer: historyPointer
            });
        }
    });
    
    socket.on('clearCanvas', () => {
        drawingHistory.length = 0;
        historyPointer = -1;
        io.emit('clearCanvas');
    });
    
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        users.delete(socket.id);
        io.emit('userLeft', { id: socket.id });
        io.emit('usersUpdate', Array.from(users.values()));
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Open your browser and navigate to the Render URL`);
});