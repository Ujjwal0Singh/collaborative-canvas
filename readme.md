# Collaborative Canvas

A real-time multi-user drawing application where multiple users can draw simultaneously on a shared canvas.

## Features
- Real-time drawing synchronization
- Multiple drawing tools (brush, eraser, colors, stroke width)
- User indicators showing other users' cursors
- Global undo/redo (undo other users' drawings)
- Online user list with unique colors

## Installation

1. Install dependencies:
```bash
npm install
```
## Starting Server
2. Start the server:
``` bash 
npm start
```

## Testing with Multiple Users

- Start the server as above
- Open multiple browser tabs/windows or use different devices on the same network
- Navigate to http://localhost:3000 in each tab/device
- Each tab/device will act as a different user
- Start drawing - you should see drawings appear in real-time across all tabs

## Known Issues/Limitations

- Performance: May slow down with many simultaneous users drawing
- Canvas Size: Fixed at 800x600 pixels
- No Rooms: All users connect to the same canvas
- No Persistence: Drawings are lost when server restarts

## Time Spent
- Approximately 36 hours for full implementation
