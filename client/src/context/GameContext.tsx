import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Alert } from 'react-native';

const SOCKET_URL = 'http://192.168.0.5:3001'; // Updated with detected local IP

interface Player {
    id: string;
    name: string;
    role: { name: string; points: number } | null;
    points: number;
    cardSelected: boolean;
    revealed: boolean;
    frozen: boolean;
    isBot?: boolean;
}

interface Card {
    id: number;
    role: { name: string; points: number };
    selectedBy: string | null;
    revealed: boolean;
    frozen: boolean;
}

interface ProcessEntry {
    finder: string;
    found?: string;
    role: string;
    points: number;
    isInitial?: boolean;
}

interface Room {
    id: string;
    host: string;
    players: Player[];
    status: 'waiting' | 'picking' | 'revealing_king' | 'finding_next' | 'awaiting_reveal' | 'finished' | 'leaderboard';
    cards: Card[];
    activeRoles: { name: string; points: number }[];
    currentFinderIndex: number;
    pendingGuess?: {
        finderId: string;
        targetId: string;
        roleToFind: string;
    } | null;
    processLog: ProcessEntry[];
}

interface GameContextType {
    socket: Socket | null;
    room: Room | null;
    error: string | null;
    createRoom: (name: string, withBots?: boolean, botCount?: number) => void;
    joinRoom: (roomId: string, name: string) => void;
    startGame: () => void;
    pickCard: (cardId: number) => void;
    revealKing: () => void;
    findNext: (targetPlayerId: string) => void;
    answerReveal: () => void;
    startNextRound: () => void;
    endGame: () => void;
    quitRoom: () => void;
    addBots: (count: number) => void;
    removeBot: (botId: string) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [room, setRoom] = useState<Room | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);

        newSocket.on('roomCreated', (roomData) => setRoom(roomData));
        newSocket.on('roomUpdated', (roomData) => setRoom(roomData));
        newSocket.on('gameStarted', (roomData) => setRoom(roomData));
        newSocket.on('allCardsPicked', (roomData) => setRoom(roomData));
        newSocket.on('kingRevealed', (roomData) => setRoom(roomData));
        newSocket.on('revealRequested', (roomData) => setRoom(roomData));
        newSocket.on('nextRoleFound', ({ room: roomData }) => setRoom(roomData));
        newSocket.on('swapOccurred', ({ room: roomData }) => setRoom(roomData));
        newSocket.on('gameFinished', (roomData) => setRoom(roomData));
        newSocket.on('error', (msg) => setError(msg));

        return () => {
            newSocket.disconnect();
        };
    }, []);

    const createRoom = (name: string, withBots: boolean = false, botCount: number = 10) => {
        socket?.emit('createRoom', { playerName: name, withBots, botCount });
    };

    const joinRoom = (roomId: string, name: string) => {
        socket?.emit('joinRoom', { roomId, playerName: name });
    };

    const startGame = () => {
        if (room) socket?.emit('startGame', room.id);
    };

    const pickCard = (cardId: number) => {
        if (room) socket?.emit('pickCard', { roomId: room.id, cardId });
    };

    const revealKing = () => {
        if (room) socket?.emit('revealKing', room.id);
    };

    const findNext = (targetPlayerId: string) => {
        if (room) socket?.emit('findNext', { roomId: room.id, targetPlayerId });
    };

    const answerReveal = () => {
        if (room) socket?.emit('answerReveal', room.id);
    };

    const startNextRound = () => {
        if (room) socket?.emit('startNextRound', room.id);
    };

    const endGame = () => {
        if (room) socket?.emit('endGame', room.id);
    };

    const quitRoom = () => {
        setRoom(null);
        socket?.disconnect();
    };

    const addBots = (count: number) => {
        if (room) socket?.emit('addBots', { roomId: room.id, count });
    };

    const removeBot = (botId: string) => {
        if (room) socket?.emit('removeBot', { roomId: room.id, botId });
    };

    return (
        <GameContext.Provider value={{
            socket, room, error,
            createRoom, joinRoom, startGame,
            pickCard, revealKing, findNext, answerReveal, startNextRound,
            endGame, quitRoom, addBots, removeBot
        }}>
            {children}
        </GameContext.Provider>
    );
};

export const useGame = () => {
    const context = useContext(GameContext);
    if (!context) throw new Error('useGame must be used within a GameProvider');
    return context;
};
