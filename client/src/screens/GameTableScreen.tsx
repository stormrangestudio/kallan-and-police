import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, Dimensions, ImageBackground } from 'react-native';
import { Theme } from '../utils/Theme';
import { useGame } from '../context/GameContext';
import { LinearGradient } from 'expo-linear-gradient';
import PremiumCard from '../components/PremiumCard';
import { Crown, AlertCircle, AlignJustify, CirclePlay, LogOut, Trophy } from 'lucide-react-native';
import ConfettiCannon from 'react-native-confetti-cannon';

const GameTableScreen = () => {
    const { room, socket, pickCard, revealKing, findNext, answerReveal, startNextRound, endGame, quitRoom } = useGame();
    const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
    const [showLeaderboard, setShowLeaderboard] = useState(false);


    if (!room) return null;

    const myPlayer = room.players.find(p => p.id === socket?.id);
    const myCard = room.cards.find(c => c.selectedBy === socket?.id);
    const currentFinderRole = room.activeRoles[room.currentFinderIndex];
    const isMyTurn = myPlayer?.role?.name === currentFinderRole?.name && room.status === 'finding_next';
    const nextRoleToFind = room.activeRoles[room.currentFinderIndex + 1];

    const handleCardPress = (cardId: number) => {
        if (room.status === 'picking') {
            pickCard(cardId);
        } else if (isMyTurn) {
            const card = room.cards.find(c => c.id === cardId);
            if (card && card.selectedBy && card.selectedBy !== socket?.id) {
                handlePlayerPress(card.selectedBy);
            }
        }
    };

    const handlePlayerPress = (targetPlayerId: string) => {
        if (isMyTurn && targetPlayerId !== socket?.id) {
            const targetPlayer = room.players.find(p => p.id === targetPlayerId);
            if (targetPlayer?.revealed) return; // Cannot pick already revealed player

            Alert.alert(
                'Confirm Guess',
                `Are you saying ${targetPlayer?.name} is ${nextRoleToFind?.name}?`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Yes', onPress: () => findNext(targetPlayerId) }
                ]
            );
        }
    };

    const currentFinderPlayer = room.players.find(p => p.role?.name === currentFinderRole?.name);

    const getInstructions = () => {
        switch (room.status) {
            case 'picking':
                return myPlayer?.cardSelected ? 'Waiting for others to pick...' : 'Pick a card from the table';
            case 'revealing_king':
                return myPlayer?.role?.name === 'King' ? 'YOU ARE THE KING!\nReveal yourself' : 'WAITING FOR KING\nto reveal...';
            case 'finding_next':
                if (isMyTurn) return `YOUR TURN!\nFind the ${nextRoleToFind?.name}`;
                return `${currentFinderPlayer?.name.toUpperCase()}'S TURN\nFinding the ${nextRoleToFind?.name}`;
            case 'awaiting_reveal':
                const targetId = room.pendingGuess?.targetId;
                const targetPlayer = room.players.find(p => p.id === targetId);
                const roleToFind = room.pendingGuess?.roleToFind;
                if (targetId === socket?.id) return `CHALLENGE!\nReveal if you are the ${roleToFind}`;
                return `AWAITING REVEAL\nfrom ${targetPlayer?.name}`;
            case 'finished':
                return 'GAME OVER!';
            default:
                return '';
        }
    };

    const finishedCards = room.cards
        .filter(c => c.frozen)
        .sort((a, b) => b.role.points - a.role.points);

    const activeCards = room.cards.filter(c => !c.frozen);

    return (
        <ImageBackground
            source={require('../assets/wood_bg.png')}
            style={[styles.container, { backgroundColor: Theme.colors.background }]}
            resizeMode="cover"
        >
            {room.status === 'finished' && (
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <ConfettiCannon count={200} origin={{ x: -10, y: 0 }} fadeOut={true} />
                </View>
            )}
            <View style={styles.header}>
                <View style={styles.instructionsContainer}>
                    <AlertCircle color={Theme.colors.secondary} size={20} />
                    <Text style={styles.instructions}>{getInstructions()}</Text>
                </View>

                <View style={styles.headerStats}>
                    <TouchableOpacity
                        style={styles.myStatBadge}
                        onPress={() => setShowLeaderboard(true)}
                    >
                        <Trophy color={Theme.colors.gold} size={16} />
                        <Text style={styles.statLabel}>MY SCORE:</Text>
                        <Text style={styles.statValue}>{myPlayer?.points || 0}</Text>
                        <AlignJustify color={Theme.colors.textMuted} size={14} style={{ marginLeft: 5 }} />
                    </TouchableOpacity>
                    <View style={styles.roomBadge}>
                        <Text style={styles.statLabel}>ROOM:</Text>
                        <Text style={styles.statValue}>{room.id}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.table}>
                <View style={styles.tableContainer}>
                    {/* The Oval Table */}
                    <View style={styles.ovalTable}>
                        <LinearGradient
                            colors={[Theme.colors.tableGreen, '#0D2B22']}
                            style={styles.tableGradient}
                        >
                            <View style={styles.tableInnerOval} />
                        </LinearGradient>
                    </View>

                    {/* Unassigned Cards (During Picking) */}
                    {room.status === 'picking' && (
                        <View style={styles.centerCardContainer}>
                            {activeCards.filter(c => !c.selectedBy).map((card, idx) => (
                                <View key={card.id} style={[styles.pileCard, { transform: [{ rotate: `${(idx - activeCards.length / 2) * 10}deg` }] }]}>
                                    <PremiumCard
                                        onPress={() => handleCardPress(card.id)}
                                        revealed={false}
                                        disabled={myPlayer?.cardSelected}
                                    />
                                </View>
                            ))}
                        </View>
                    )}

                    {/* Player Seats */}
                    {room.players.map((player, index) => {
                        // Responsive Oval Layout (Maximizing chip size)
                        const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
                        const myIndex = room.players.findIndex(p => p.id === socket?.id);
                        const total = room.players.length;

                        // Base dimensions
                        const CHIP_BASE = 135;
                        // Dynamic scaling: only scale down if more than 6 players
                        const chipScale = total <= 6 ? 1.0 : Math.max(0.65, 1.0 - (total - 6) * 0.08);
                        const CHIP_SIZE = CHIP_BASE * chipScale;

                        // Ellipse math: Use full screen width minus small safe margin
                        const HORIZ_MARGIN = 15;
                        const a = (SCREEN_W - CHIP_SIZE - (HORIZ_MARGIN * 2)) / 2;
                        const b = SCREEN_H > 800 ? 280 : 250; // Taller table for taller screens

                        const relativeIndex = (index - myIndex + total) % total;
                        const angle = (relativeIndex / total) * 2 * Math.PI + Math.PI / 2;

                        const x = Math.cos(angle) * a;
                        const y = Math.sin(angle) * b;

                        const card = room.cards.find(c => c.selectedBy === player.id);
                        const isCurrentFinder = player.role?.name === currentFinderRole?.name;

                        return (
                            <View
                                key={player.id}
                                style={[
                                    styles.playerSeat,
                                    {
                                        width: CHIP_BASE * chipScale,
                                        height: CHIP_BASE * chipScale,
                                        transform: [
                                            { translateX: x },
                                            { translateY: y }
                                        ]
                                    }
                                ]}
                            >
                                <View style={styles.seatContent}>
                                    {card ? (
                                        <View style={[styles.cardInSeat, isCurrentFinder && styles.activeCardGlow]}>
                                            <PremiumCard
                                                roleName={card.revealed || (player.id === socket?.id && room.status !== 'picking') ? card.role.name : undefined}
                                                points={card.role.points}
                                                revealed={card.revealed || (player.id === socket?.id && room.status !== 'picking')}
                                                frozen={card.frozen}
                                                isMe={player.id === socket?.id}
                                                playerName={player.name}
                                                onPress={() => handleCardPress(card.id)}
                                                disabled={(!isMyTurn && room.status !== 'picking') || (card.selectedBy !== null && room.status === 'picking')}
                                                scale={chipScale}
                                            />
                                        </View>
                                    ) : (
                                        <TouchableOpacity
                                            style={[styles.emptySeat, isCurrentFinder && styles.activeCardGlow]}
                                            onPress={() => handlePlayerPress(player.id)}
                                            disabled={!isMyTurn || player.id === socket?.id}
                                        >
                                            <View style={[styles.playerInitialCircle, { width: 50 * chipScale, height: 50 * chipScale, borderRadius: 25 * chipScale }]}>
                                                <Text style={[styles.playerInitialText, { fontSize: 20 * chipScale }]}>{player.name.charAt(0)}</Text>
                                            </View>
                                            <Text style={[styles.seatPlayerName, { color: 'white' }]}>{player.name}</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>
                        );
                    })}
                </View>
            </View>


            <View style={styles.footer}>
                {room.status === 'awaiting_reveal' && room.pendingGuess?.targetId === socket?.id && (
                    <TouchableOpacity style={styles.giantRevealButton} onPress={answerReveal}>
                        <AlignJustify color="black" size={24} />
                        <Text style={styles.revealButtonText}>REVEAL MY CARD</Text>
                    </TouchableOpacity>
                )}

                {room.status === 'revealing_king' && myPlayer?.role?.name === 'King' && !myPlayer.revealed && (
                    <TouchableOpacity
                        style={styles.revealButton}
                        onPress={() => {
                            console.log('Reveal King pressed');
                            revealKing();
                        }}
                    >
                        <Crown color="white" size={24} />
                        <Text style={styles.revealButtonText}>REVEAL KING</Text>
                    </TouchableOpacity>
                )}
                {room.status === 'finished' && room.host === socket?.id && (
                    <View style={styles.hostActions}>
                        <TouchableOpacity
                            style={[styles.smallActionButton, { backgroundColor: Theme.colors.gold }]}
                            onPress={startNextRound}
                        >
                            <CirclePlay color="black" size={20} />
                            <Text style={[styles.actionButtonText, { color: 'black' }]}>NEXT ROUND</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.smallActionButton, { backgroundColor: Theme.colors.error }]}
                            onPress={endGame}
                        >
                            <Trophy color="white" size={20} />
                            <Text style={styles.actionButtonText}>END GAME</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {myPlayer?.role && room.status !== 'leaderboard' && (
                    <View style={styles.myRoleContainer}>
                        <Text style={styles.myRoleLabel}>Your Card:</Text>
                        <Text style={styles.myRoleName}>{myPlayer.role.name} ({myPlayer.role.points} pts)</Text>
                    </View>
                )}
            </View>

            {(room.status === 'leaderboard' || showLeaderboard) && (
                <View style={[StyleSheet.absoluteFill, { zIndex: 100 }]}>
                    <LinearGradient colors={['rgba(0,0,0,0.95)', '#1a1d2e']} style={styles.leaderboardContainer}>
                        <Trophy color={Theme.colors.gold} size={64} style={styles.leaderboardIcon} />
                        <Text style={styles.leaderboardTitle}>{room.status === 'leaderboard' ? 'FINAL STANDINGS' : 'CURRENT RANKINGS'}</Text>

                        <ScrollView style={styles.leaderboardList}>
                            {[...room.players].sort((a, b) => b.points - a.points).map((player, index) => (
                                <View key={player.id} style={styles.leaderboardItem}>
                                    <Text style={styles.rankText}>#{index + 1}</Text>
                                    <View style={styles.leaderboardInfo}>
                                        <Text style={styles.leaderboardName}>{player.name}</Text>
                                        <Text style={styles.leaderboardPoints}>{player.points} Total Points</Text>
                                    </View>
                                    {index === 0 && <Crown color={Theme.colors.gold} size={24} />}
                                </View>
                            ))}
                        </ScrollView>

                        <View style={styles.leaderboardActions}>
                            {room.status === 'leaderboard' ? (
                                <TouchableOpacity style={styles.quitButton} onPress={quitRoom}>
                                    <LogOut color="white" size={20} />
                                    <Text style={styles.quitButtonText}>QUIT ROOM</Text>
                                </TouchableOpacity>
                            ) : (
                                <TouchableOpacity style={styles.closeButton} onPress={() => setShowLeaderboard(false)}>
                                    <Text style={styles.closeButtonText}>BACK TO GAME</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </LinearGradient>
                </View>
            )}
        </ImageBackground>
    );
};


const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingTop: 60,
        paddingHorizontal: Theme.spacing.md,
    },
    instructionsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 12,
        borderRadius: 16,
        marginBottom: 15,
        gap: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    instructions: {
        color: 'white',
        fontSize: 14,
        fontFamily: Theme.fonts.heading,
        textAlign: 'center',
        lineHeight: 18,
    },
    headerStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    myStatBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(201, 173, 102, 0.15)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 6,
        borderWidth: 1,
        borderColor: Theme.colors.gold,
    },
    roomBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 6,
    },
    statLabel: {
        color: Theme.colors.textMuted,
        fontSize: 10,
        fontFamily: Theme.fonts.medium,
    },
    statValue: {
        color: Theme.colors.text,
        fontSize: 12,
        fontFamily: Theme.fonts.heading,
    },
    table: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 50,
    },
    tableContainer: {
        width: '100%',
        height: 800,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ovalTable: {
        width: 180,
        height: 400,
        borderRadius: 90,
        backgroundColor: Theme.colors.tableGreen,
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 15,
        shadowColor: 'black',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        borderWidth: 6,
        borderColor: '#0D2B22',
        overflow: 'hidden',
    },
    tableGradient: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    tableInnerOval: {
        width: '85%',
        height: '90%',
        borderRadius: 80,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.15)',
        borderStyle: 'dashed',
    },
    playerSeat: {
        position: 'absolute',
        width: 90,
        height: 125,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 5,
    },
    seatContent: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardInSeat: {
        transform: [{ scale: 1.0 }],
    },
    emptySeat: {
        alignItems: 'center',
        gap: 8,
    },
    playerInitialCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    playerInitialText: {
        color: 'white',
        fontSize: 20,
        fontFamily: Theme.fonts.heading,
    },
    seatPlayerName: {
        color: 'white',
        fontSize: 11,
        fontFamily: Theme.fonts.heading,
        textAlign: 'center',
        marginTop: 4,
    },
    centerCardContainer: {
        position: 'absolute',
        width: 150,
        height: 150,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    pileCard: {
        position: 'absolute',
        transform: [{ scale: 0.7 }],
    },
    activeCardGlow: {
        shadowColor: Theme.colors.gold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 15,
        elevation: 8,
        borderColor: Theme.colors.gold,
        borderWidth: 1,
        borderRadius: 12,
    },


    footer: {
        padding: Theme.spacing.lg,
        paddingBottom: 40,
        backgroundColor: Theme.colors.surface,
        borderTopLeftRadius: Theme.borderRadius.xl,
        borderTopRightRadius: Theme.borderRadius.xl,
        alignItems: 'center',
    },
    hostActions: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 10,
    },
    smallActionButton: {
        flex: 1,
        flexDirection: 'row',
        height: 50,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    actionButtonText: {
        color: 'white',
        fontSize: 14,
        fontFamily: Theme.fonts.heading,
    },
    leaderboardContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: Theme.spacing.xl,
    },
    leaderboardIcon: {
        marginBottom: 20,
    },
    leaderboardTitle: {
        color: 'white',
        fontSize: 28,
        fontFamily: Theme.fonts.heading,
        marginBottom: 30,
        letterSpacing: 2,
    },
    leaderboardList: {
        width: '100%',
        maxHeight: '60%',
    },
    leaderboardItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.glass,
        padding: 15,
        borderRadius: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    rankText: {
        color: Theme.colors.gold,
        fontSize: 20,
        fontFamily: Theme.fonts.heading,
        width: 50,
    },
    leaderboardInfo: {
        flex: 1,
    },
    leaderboardName: {
        color: 'white',
        fontSize: 18,
        fontFamily: Theme.fonts.heading,
    },
    leaderboardPoints: {
        color: Theme.colors.textMuted,
        fontSize: 12,
        fontFamily: Theme.fonts.medium,
    },
    quitButton: {
        flexDirection: 'row',
        backgroundColor: Theme.colors.error,
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: Theme.borderRadius.pill,
        alignItems: 'center',
        gap: 10,
        marginTop: 40,
        shadowColor: Theme.colors.error,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    quitButtonText: {
        color: 'white',
        fontSize: 16,
        fontFamily: Theme.fonts.heading,
    },
    leaderboardActions: {
        width: '100%',
        alignItems: 'center',
    },
    closeButton: {
        backgroundColor: Theme.colors.glass,
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: Theme.borderRadius.pill,
        marginTop: 40,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    closeButtonText: {
        color: 'white',
        fontSize: 16,
        fontFamily: Theme.fonts.heading,
    },
    revealButton: {
        backgroundColor: Theme.colors.gold,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Theme.spacing.xl,
        paddingVertical: Theme.spacing.md,
        borderRadius: Theme.borderRadius.lg,
        gap: Theme.spacing.md,
        marginBottom: Theme.spacing.md,
    },
    giantRevealButton: {
        backgroundColor: Theme.colors.secondary,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Theme.spacing.xl,
        paddingVertical: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.lg,
        gap: Theme.spacing.md,
        marginBottom: Theme.spacing.md,
        transform: [{ scale: 1.05 }],
    },
    revealButtonText: {
        color: 'black',
        fontSize: 18,
        fontFamily: Theme.fonts.heading,
    },
    myRoleContainer: {
        flexDirection: 'row',
        gap: 10,
        alignItems: 'center',
    },
    myRoleLabel: {
        color: Theme.colors.textMuted,
        fontSize: 14,
        fontFamily: Theme.fonts.body,
    },
    myRoleName: {
        color: Theme.colors.secondary,
        fontSize: 16,
        fontFamily: Theme.fonts.heading,
    }
});

export default GameTableScreen;
