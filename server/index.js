const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

const ROLES = [
    { name: 'King', points: 1000 },
    { name: 'Queen', points: 900 },
    { name: 'Minister', points: 800 },
    { name: 'Soldier', points: 700 },
    { name: 'Joker', points: 600 },
    { name: 'Doctor', points: 500 },
    { name: 'Nurse', points: 400 },
    { name: 'Cook', points: 300 },
    { name: 'Sturt', points: 200 },
    { name: 'Police', points: 100 },
    { name: 'Thief', points: 0 }
];

const BOT_NAMES = [
    'Alpha Bot', 'Beta Bot', 'Gamma Bot', 'Delta Bot', 'Epsilon Bot',
    'Zeta Bot', 'Eta Bot', 'Theta Bot', 'Iota Bot', 'Kappa Bot'
];

let rooms = {};

// Helper to end the game and calculate final round points
const finalizeRoundPoints = (roomId) => {
    const room = rooms[roomId];
    if (!room) return;

    room.players.forEach(p => {
        if (p.role) {
            // Everyone gets their current role's points
            p.points += (p.role.points || 0);
            p.points_assigned = true;
        }
    });
};

// Helper to start/reset a round
const setupRound = (room) => {
    console.log(`Setting up round for room ${room.id}`);
    const playerCount = room.players.length;
    let selectedRoles = [];

    // Select roles based on the chart priority
    if (playerCount === 4) {
        selectedRoles = [ROLES[0], ROLES[1], ROLES[9], ROLES[10]]; // King, Queen, Police, Thief
    } else {
        // Take N-2 roles from the top, then add Police and Thief
        selectedRoles = ROLES.slice(0, playerCount - 2);
        selectedRoles.push(ROLES[9], ROLES[10]);
    }

    // Reveal priority is strictly by points descending
    room.activeRoles = [...selectedRoles].sort((a, b) => b.points - a.points);
    const shuffledRoles = [...selectedRoles].sort(() => Math.random() - 0.5);

    room.cards = shuffledRoles.map((role, index) => ({
        id: index,
        role: role,
        selectedBy: null,
        revealed: false,
        frozen: false
    }));

    room.players.forEach(p => {
        p.role = null;
        p.cardSelected = false;
        p.revealed = false;
        p.frozen = false;
        p.points_assigned = false;
    });

    room.status = 'picking';
    room.currentFinderIndex = 0;
    room.processLog = [];
    room.pendingGuess = null;

    handleBotTurns(room.id);
};

// Helper to handle the actual resolution of a guess
const resolveGuess = (roomId, finder, target, room, roleToFind) => {
    const nextRoleToFind = room.activeRoles[room.currentFinderIndex + 1];

    if (target.role.name === roleToFind) {
        // SUCCESS: The target is correctly identified
        target.revealed = true;
        target.frozen = false; // Target becomes the new active finder

        finder.revealed = true;
        finder.frozen = true; // Previous finder is now "finished" for this round

        const finderCard = room.cards.find(c => c.selectedBy === finder.id);
        const targetCard = room.cards.find(c => c.selectedBy === target.id);
        if (finderCard) finderCard.frozen = true;
        if (targetCard) {
            targetCard.revealed = true;
            targetCard.frozen = false;
        }

        room.currentFinderIndex++;
        console.log(`[DEBUG] Adding to processLog: ${finder.name} secured ${finder.role.points} pts for finding ${target.role.name}`);
        room.processLog.push({
            finder: finder.name,
            role: target.role.name,
            points: finder.role.points
        });
        console.log(`[DEBUG] ProcessLog after push:`, JSON.stringify(room.processLog));

        if (nextRoleToFind && nextRoleToFind.name === 'Thief') {
            finalizeRoundPoints(roomId);
            room.status = 'finished';
            room.pendingGuess = null;
            io.to(roomId).emit('gameFinished', room);
            io.to(roomId).emit('roomUpdated', room);
        } else {
            room.status = 'finding_next';
            room.pendingGuess = null;
            io.to(roomId).emit('nextRoleFound', { room, finder: finder.name, found: target.name });
            io.to(roomId).emit('roomUpdated', room);
        }
    } else {
        // FAILURE: They swap roles
        const p1Card = room.cards.find(c => c.selectedBy === finder.id);
        const p2Card = room.cards.find(c => c.selectedBy === target.id);

        const tempRole = finder.role;
        finder.role = target.role;
        target.role = tempRole;

        if (p1Card) p1Card.selectedBy = target.id;
        if (p2Card) p2Card.selectedBy = finder.id;

        const currentFinderRole = room.activeRoles[room.currentFinderIndex];

        // Reset reveal state: Only players who "frozen" (already succeeded) stay revealed.
        // The current finder (who might have just swapped) must also be revealed.
        room.players.forEach(p => {
            if (p.frozen) {
                p.revealed = true;
            } else if (p.role.name === currentFinderRole.name) {
                p.revealed = true;
                p.frozen = false;
            } else {
                p.revealed = false;
                p.frozen = false;
            }
        });

        room.cards.forEach(c => {
            const owner = room.players.find(p => p.id === c.selectedBy);
            if (owner) {
                c.revealed = owner.revealed;
                c.frozen = owner.frozen;
            }
        });

        room.status = 'finding_next';
        room.pendingGuess = null;
        io.to(roomId).emit('swapOccurred', { room, p1: finder.name, p2: target.name });
        io.to(roomId).emit('roomUpdated', room);
    }

    handleBotTurns(roomId);
};

// BOT LOGIC
const handleBotTurns = (roomId) => {
    const room = rooms[roomId];
    if (!room) return;

    setTimeout(() => {
        const roomRefreshed = rooms[roomId];
        if (!roomRefreshed || roomRefreshed.status === 'finished') return;

        // 1. Picking cards
        if (roomRefreshed.status === 'picking') {
            const botsWhoNeedToPick = roomRefreshed.players.filter(p => p.isBot && !p.cardSelected);
            if (botsWhoNeedToPick.length > 0) {
                const bot = botsWhoNeedToPick[0];
                const availableCards = roomRefreshed.cards.filter(c => !c.selectedBy);
                if (availableCards.length > 0) {
                    const card = availableCards[Math.floor(Math.random() * availableCards.length)];
                    card.selectedBy = bot.id;
                    bot.cardSelected = true;
                    bot.role = card.role;

                    io.to(roomId).emit('roomUpdated', roomRefreshed);

                    if (roomRefreshed.players.every(p => p.cardSelected)) {
                        roomRefreshed.status = 'revealing_king';
                        io.to(roomId).emit('allCardsPicked', roomRefreshed);
                    }
                    return handleBotTurns(roomId);
                }
            }
        }

        // 2. Revealing King
        if (roomRefreshed.status === 'revealing_king') {
            const kingPlayer = roomRefreshed.players.find(p => p.role?.name === 'King');
            if (kingPlayer && kingPlayer.isBot && !kingPlayer.revealed) {
                kingPlayer.revealed = true;
                kingPlayer.frozen = false;
                const card = roomRefreshed.cards.find(c => c.selectedBy === kingPlayer.id);
                if (card) {
                    card.revealed = true;
                    card.frozen = false;
                }
                roomRefreshed.status = 'finding_next';
                roomRefreshed.currentFinderIndex = 0;
                io.to(roomId).emit('kingRevealed', roomRefreshed);
                io.to(roomId).emit('roomUpdated', roomRefreshed);
                return handleBotTurns(roomId);
            }
        }

        // 3. Finding Next
        if (roomRefreshed.status === 'finding_next') {
            const currentFinderRole = roomRefreshed.activeRoles[roomRefreshed.currentFinderIndex];
            const finder = roomRefreshed.players.find(p => p.role?.name === currentFinderRole.name);

            if (finder && finder.isBot) {
                const nextRoleToFind = roomRefreshed.activeRoles[roomRefreshed.currentFinderIndex + 1];
                const targetOptions = roomRefreshed.players.filter(p => !p.revealed && p.id !== finder.id);

                if (targetOptions.length > 0) {
                    const target = targetOptions[Math.floor(Math.random() * targetOptions.length)];
                    if (nextRoleToFind.name === 'Thief') {
                        resolveGuess(roomId, finder, target, roomRefreshed, nextRoleToFind.name);
                    } else {
                        roomRefreshed.status = 'awaiting_reveal';
                        roomRefreshed.pendingGuess = {
                            finderId: finder.id,
                            targetId: target.id,
                            roleToFind: nextRoleToFind.name
                        };
                        io.to(roomId).emit('revealRequested', roomRefreshed);
                        io.to(roomId).emit('roomUpdated', roomRefreshed);
                        return handleBotTurns(roomId);
                    }
                }
            }
        }

        // 4. Answering Reveal
        if (roomRefreshed.status === 'awaiting_reveal') {
            const guess = roomRefreshed.pendingGuess;
            if (guess) {
                const target = roomRefreshed.players.find(p => p.id === guess.targetId);
                const finder = roomRefreshed.players.find(p => p.id === guess.finderId);
                if (target && target.isBot && finder) {
                    resolveGuess(roomId, finder, target, roomRefreshed, guess.roleToFind);
                }
            }
        }
    }, 1200 + Math.random() * 800);
};

io.on('connection', (socket) => {
    socket.on('createRoom', ({ playerName, withBots, botCount }) => {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const hostPlayer = { id: socket.id, name: playerName, role: null, points: 0, cardSelected: false, revealed: false, frozen: false, isBot: false };

        rooms[roomId] = {
            id: roomId,
            host: socket.id,
            players: [hostPlayer],
            status: 'waiting',
            currentFinderIndex: 0,
            activeRoles: [],
            processLog: []
        };

        if (withBots) {
            const count = Math.min(Math.max(parseInt(botCount) || 10, 1), BOT_NAMES.length);
            for (let i = 0; i < count; i++) {
                rooms[roomId].players.push({
                    id: `bot-${i}-${Math.random().toString(36).substr(2, 5)}`,
                    name: BOT_NAMES[i],
                    role: null,
                    points: 0,
                    cardSelected: false,
                    revealed: false,
                    frozen: false,
                    isBot: true
                });
            }
            setupRound(rooms[roomId]);
        }

        socket.join(roomId);
        socket.emit('roomCreated', rooms[roomId]);
        if (withBots) {
            io.to(roomId).emit('gameStarted', rooms[roomId]);
        }
    });

    socket.on('joinRoom', ({ roomId, playerName }) => {
        const room = rooms[roomId];
        if (room) {
            room.players.push({
                id: socket.id,
                name: playerName,
                role: null,
                points: 0,
                cardSelected: false,
                revealed: false,
                frozen: false,
                isBot: false
            });
            socket.join(roomId);
            io.to(roomId).emit('roomUpdated', room);
        }
    });

    socket.on('startGame', (roomId) => {
        const room = rooms[roomId];
        if (room && (room.host === socket.id || room.players[0].id === socket.id)) {
            setupRound(room);
            io.to(roomId).emit('gameStarted', room);
        }
    });

    socket.on('pickCard', ({ roomId, cardId }) => {
        const room = rooms[roomId];
        if (room && room.status === 'picking') {
            const player = room.players.find(p => p.id === socket.id);
            const card = room.cards.find(c => c.id === cardId);

            if (player && card && !card.selectedBy && !player.cardSelected) {
                card.selectedBy = player.id;
                player.cardSelected = true;
                player.role = card.role;
                io.to(roomId).emit('roomUpdated', room);

                if (room.players.every(p => p.cardSelected)) {
                    room.status = 'revealing_king';
                    io.to(roomId).emit('allCardsPicked', room);
                }
                handleBotTurns(roomId);
            }
        }
    });

    socket.on('revealKing', (roomId) => {
        const room = rooms[roomId];
        if (room && room.status === 'revealing_king') {
            const player = room.players.find(p => p.id === socket.id);
            if (player && player.role.name === 'King') {
                player.revealed = true;
                player.frozen = false;
                const card = room.cards.find(c => c.selectedBy === socket.id);
                if (card) {
                    card.revealed = true;
                    card.frozen = false;
                }
                room.status = 'finding_next';
                room.currentFinderIndex = 0;
                io.to(roomId).emit('kingRevealed', room);
                io.to(roomId).emit('roomUpdated', room);
                handleBotTurns(roomId);
            }
        }
    });

    socket.on('findNext', ({ roomId, targetPlayerId }) => {
        const room = rooms[roomId];
        if (room && room.status === 'finding_next') {
            const currentPlayer = room.players.find(p => p.id === socket.id);
            const targetPlayer = room.players.find(p => p.id === targetPlayerId);
            const currentFinderRole = room.activeRoles[room.currentFinderIndex];
            const nextRoleToFind = room.activeRoles[room.currentFinderIndex + 1];

            if (currentPlayer && currentPlayer.role?.name === currentFinderRole.name && !targetPlayer.revealed) {
                if (nextRoleToFind.name === 'Thief') {
                    resolveGuess(roomId, currentPlayer, targetPlayer, room, nextRoleToFind.name);
                } else {
                    room.status = 'awaiting_reveal';
                    room.pendingGuess = {
                        finderId: socket.id,
                        targetId: targetPlayerId,
                        roleToFind: nextRoleToFind.name
                    };
                    io.to(roomId).emit('revealRequested', room);
                    io.to(roomId).emit('roomUpdated', room);
                    handleBotTurns(roomId);
                }
            }
        }
    });

    socket.on('answerReveal', (roomId) => {
        const room = rooms[roomId];
        if (room && room.status === 'awaiting_reveal' && room.pendingGuess?.targetId === socket.id) {
            const guess = room.pendingGuess;
            const finder = room.players.find(p => p.id === guess.finderId);
            const target = room.players.find(p => p.id === guess.targetId);
            if (finder && target) {
                resolveGuess(roomId, finder, target, room, guess.roleToFind);
            }
        }
    });

    socket.on('startNextRound', (roomId) => {
        const room = rooms[roomId];
        if (room && room.status === 'finished' && (room.host === socket.id || room.players[0].id === socket.id)) {
            setupRound(room);
            io.to(roomId).emit('gameStarted', room);
            io.to(roomId).emit('roomUpdated', room);
        }
    });

    socket.on('endGame', (roomId) => {
        const room = rooms[roomId];
        if (room && room.status === 'finished' && (room.host === socket.id || room.players[0].id === socket.id)) {
            room.status = 'leaderboard';
            io.to(roomId).emit('roomUpdated', room);
        }
    });

    socket.on('addBots', ({ roomId, count }) => {
        const room = rooms[roomId];
        if (room && room.host === socket.id && room.status === 'waiting') {
            const currentPlayers = room.players.length;
            const remainingSlots = 11 - currentPlayers;
            const actualAdd = Math.min(count, remainingSlots);

            for (let i = 0; i < actualAdd; i++) {
                const botId = `bot-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
                const botName = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)] + ' ' + (room.players.length);
                room.players.push({
                    id: botId,
                    name: botName,
                    role: null,
                    points: 0,
                    cardSelected: false,
                    revealed: false,
                    frozen: false,
                    isBot: true
                });
            }
            io.to(roomId).emit('roomUpdated', room);
        }
    });

    socket.on('removeBot', ({ roomId, botId }) => {
        const room = rooms[roomId];
        if (room && room.host === socket.id && room.status === 'waiting') {
            room.players = room.players.filter(p => p.id !== botId);
            io.to(roomId).emit('roomUpdated', room);
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
