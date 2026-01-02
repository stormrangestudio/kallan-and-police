# Kallan and Police

A premium React Native mystery card game.

## Features
- Multiplayer with Room ID
- Up to 11 players (Minimum 4)
- Animated 3D Card flips
- Real-time role reveal and search logic
- Points system

## Getting Started

### Prerequisites
- Node.js
- Expo Go app on your phone (for testing)

### Installation
1. Install dependencies:
   ```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   ```

2. Run both server and client:
   ```bash
   npm run dev
   ```

### Mobile Testing
To test on a physical device:
1. Find your local IP address (e.g., `192.168.1.5`).
2. Update `SOCKET_URL` in `client/src/context/GameContext.tsx` to `http://YOUR_IP:3001`.
3. Start the dev server.
4. Scan the QR code with Expo Go.

## Rules
- King (1000) reveals first.
- King must find Queen (900).
- If King fails, they swap cards with the player they picked.
- Once Queen is found, Queen finds Minister (800), and so on.
- The game ends when Police (100) finds Thief (0).
