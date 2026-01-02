import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Share, Image as RNImage } from 'react-native';
import { Theme } from '../utils/Theme';
import { useGame } from '../context/GameContext';
import { LinearGradient } from 'expo-linear-gradient';
import { User, Copy, Play, Loader, Trash2, Plus } from 'lucide-react-native';

const LobbyScreen = () => {
    const { room, socket, startGame, addBots, removeBot } = useGame();

    if (!room) return null;

    const isHost = room.host === socket?.id;

    const onShare = async () => {
        try {
            await Share.share({
                message: `Join my Kallan & Police room! Code: ${room.id}`,
            });
        } catch (error) {
            console.log(error);
        }
    };

    return (
        <LinearGradient colors={[Theme.colors.background, '#1a1d2e']} style={styles.container}>
            <View style={styles.header}>
                <RNImage
                    source={require('../../assets/logo.png')}
                    style={styles.logoImage}
                />
                <Text style={styles.roomLabel}>ROOM ID</Text>
                <TouchableOpacity style={styles.roomCodeContainer} onPress={onShare}>
                    <Text style={styles.roomCode}>{room.id}</Text>
                    <Copy color={Theme.colors.textMuted} size={16} />
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Players ({room.players.length}/11)</Text>
                    {room.players.length < 4 && (
                        <Text style={styles.warning}>Min 4 players to start</Text>
                    )}
                </View>

                <ScrollView style={styles.playerList} contentContainerStyle={styles.playerListContent}>
                    {room.players.map((player, index) => (
                        <View key={player.id} style={styles.playerCard}>
                            <View style={styles.playerAvatar}>
                                <User color={Theme.colors.primary} size={24} />
                            </View>
                            <Text style={styles.playerName}>{player.name}</Text>
                            {player.id === room.host && (
                                <View style={styles.hostBadge}>
                                    <Text style={styles.hostText}>HOST</Text>
                                </View>
                            )}
                            {player.isBot && isHost && (
                                <TouchableOpacity onPress={() => removeBot(player.id)}>
                                    <Trash2 color={Theme.colors.error} size={20} />
                                </TouchableOpacity>
                            )}
                            {player.id === socket?.id && (
                                <Text style={styles.youText}>(You)</Text>
                            )}
                        </View>
                    ))}
                    {room.players.length < 11 && (
                        <View style={styles.waitingSlot}>
                            <Loader color={Theme.colors.textMuted} size={20} />
                            <Text style={styles.waitingText}>Waiting for more...</Text>
                        </View>
                    )}
                </ScrollView>

                {isHost && room.players.length < 11 && (
                    <View style={styles.botControls}>
                        <Text style={styles.botControlLabel}>Quick Add Bots:</Text>
                        <View style={styles.botButtonRow}>
                            {[1, 3, 5].map(count => (
                                <TouchableOpacity
                                    key={count}
                                    style={styles.smallBotButton}
                                    onPress={() => addBots(count)}
                                >
                                    <Plus color="white" size={14} />
                                    <Text style={styles.smallBotButtonText}>+{count}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}
            </View>

            {isHost && (
                <View style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.startButton, room.players.length < 4 && styles.disabledButton]}
                        onPress={startGame}
                        disabled={room.players.length < 4}
                    >
                        <Play color="white" size={24} fill="white" />
                        <Text style={styles.startButtonText}>START GAME</Text>
                    </TouchableOpacity>
                </View>
            )}
            {!isHost && (
                <View style={styles.footer}>
                    <Text style={styles.waitingHostText}>Waiting for host to start...</Text>
                </View>
            )}
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingTop: 60,
        paddingBottom: 20,
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: Theme.colors.glass,
    },
    logoImage: {
        width: 80,
        height: 80,
        marginBottom: Theme.spacing.md,
        borderRadius: 15,
    },
    roomLabel: {
        color: Theme.colors.textMuted,
        fontSize: 12,
        fontFamily: Theme.fonts.heading,
        letterSpacing: 2,
    },
    roomCodeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: Theme.colors.surface,
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.sm,
        borderRadius: Theme.borderRadius.md,
        marginTop: Theme.spacing.sm,
    },
    roomCode: {
        color: Theme.colors.primary,
        fontSize: 28,
        fontFamily: Theme.fonts.heading,
    },
    content: {
        flex: 1,
        padding: Theme.spacing.lg,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Theme.spacing.md,
    },
    sectionTitle: {
        color: Theme.colors.text,
        fontSize: 20,
        fontFamily: Theme.fonts.heading,
    },
    warning: {
        color: Theme.colors.error,
        fontSize: 12,
        fontFamily: Theme.fonts.medium,
    },
    playerList: {
        flex: 1,
    },
    playerListContent: {
        gap: Theme.spacing.sm,
    },
    playerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surface,
        padding: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
        gap: Theme.spacing.md,
    },
    playerAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Theme.colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    playerName: {
        color: Theme.colors.text,
        fontSize: 18,
        fontFamily: Theme.fonts.medium,
        flex: 1,
    },
    hostBadge: {
        backgroundColor: Theme.colors.accent,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    hostText: {
        color: 'black',
        fontSize: 10,
        fontFamily: Theme.fonts.heading,
    },
    youText: {
        color: Theme.colors.textMuted,
        fontSize: 14,
        fontFamily: Theme.fonts.body,
    },
    waitingSlot: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: Theme.spacing.lg,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: Theme.colors.glass,
        borderRadius: Theme.borderRadius.md,
        gap: 10,
        marginTop: Theme.spacing.sm,
    },
    waitingText: {
        color: Theme.colors.textMuted,
        fontFamily: Theme.fonts.body,
    },
    footer: {
        padding: Theme.spacing.xl,
        paddingBottom: 40,
    },
    startButton: {
        backgroundColor: Theme.colors.success,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: Theme.spacing.md,
        borderRadius: Theme.borderRadius.lg,
        gap: Theme.spacing.md,
        elevation: 5,
        shadowColor: Theme.colors.success,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    startButtonText: {
        color: 'white',
        fontSize: 20,
        fontFamily: Theme.fonts.heading,
    },
    disabledButton: {
        backgroundColor: Theme.colors.textMuted,
        opacity: 0.5,
    },
    waitingHostText: {
        color: Theme.colors.textMuted,
        textAlign: 'center',
        fontFamily: Theme.fonts.body,
        fontSize: 16,
    },
    botControls: {
        marginTop: Theme.spacing.md,
        padding: Theme.spacing.md,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
    },
    botControlLabel: {
        color: Theme.colors.textMuted,
        fontSize: 12,
        fontFamily: Theme.fonts.heading,
        marginBottom: 8,
    },
    botButtonRow: {
        flexDirection: 'row',
        gap: 10,
    },
    smallBotButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 4,
    },
    smallBotButtonText: {
        color: 'white',
        fontSize: 12,
        fontFamily: Theme.fonts.heading,
    }
});

export default LobbyScreen;
