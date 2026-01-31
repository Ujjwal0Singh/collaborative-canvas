
**ARCHITECTURE.md**
```markdown
# Architecture Documentation

## Data Flow Diagram

User Draws → Canvas Event → WebSocket → Server → WebSocket → Other Users' Canvas
↑ ↓ ↑ ↓ ↑ ↓
└── Undo/Redo ←── Drawing State ←── History ←── Global State


## WebSocket Protocol

### Events Sent from Client:
- `join`: User joins with username
- `draw`: Drawing data
- `undo`: Request to undo last action
- `redo`: Request to redo undone action
- `cursorMove`: User cursor position update

### Events Sent from Server:
- `userJoined`: New user joined with color
- `userLeft`: User disconnected
- `drawing`: Drawing data to render
- `undo`: Undo command for all clients
- `redo`: Redo command for all clients
- `usersUpdate`: Updated list of online users
- `cursorUpdate`: Other user's cursor position

### Message Formats:
```javascript
// Draw event
{
  type: 'brush' | 'eraser',
  x: number,
  y: number,
  color: string,
  width: number,
  userId: string
}

// Cursor event
{
  x: number,
  y: number,
  userId: string
}
```

## Undo/Redo Strategy
# Approach:

- Server maintains a global drawing history array
- Each drawing action is stored as an object
- Undo/Redo commands are broadcast to all clients
- Clients maintain local history for efficiency but sync with server

## Implementation:

- Server stores all drawing actions in chronological order
- Each action has unique ID, timestamp, and user info
- Current state pointer tracks position in history
- Undo moves pointer back, redo moves forward
- New drawings after undo truncate future history

# Performance Decisions

- Batch Drawing: Send drawing points at intervals, not every mouse move
- Local Rendering: Clients render locally before server confirmation
- Compressed Data: Send only essential drawing data
- Cursor Throttling: Limit cursor position updates to 10fps
- No Image Storage: Store only drawing commands, not canvas images