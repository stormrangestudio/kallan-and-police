import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Image as RNImage, ImageBackground, Modal } from 'react-native';
import { Theme } from '../utils/Theme';
import { useGame } from '../context/GameContext';
import { Users, Plus, LogIn, Bot, HelpCircle, X } from 'lucide-react-native';

const WelcomeScreen = () => {
    const [name, setName] = useState('');
    const [roomId, setRoomId] = useState('');
    const [botCount, setBotCount] = useState('10');
    const [showHelp, setShowHelp] = useState(false);
    const { createRoom, joinRoom } = useGame();

    const instructions = [
        { title: 'The Cards', content: 'Each player picks a card representing a role (King, Queen, Police, Thief, etc.).' },
        { title: 'The Goal', content: 'The highest ranks must identify the next lower ranks to secure their points.' },
        { title: 'King First', content: 'The King reveals first and must find the Queen (if present) or the next highest rank.' },
        { title: 'The Swap', content: 'If you guess wrong, you swap cards with the person you guessed, potentially changing your role!' },
        { title: 'Points', content: 'Gain points based on your final role in each round. King scores 1000, Thief scores 0.' },
    ];

    return (
        <ImageBackground
            source={require('../assets/wood_bg.png')}
            style={styles.container}
            resizeMode="cover"
        >
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.header}>
                        <RNImage
                            source={require('../assets/logo.png')}
                            style={styles.logoImage}
                        />
                        <View style={styles.titleRow}>
                            <Text style={styles.title}>Kallan & Police</Text>
                            <TouchableOpacity style={styles.helpButton} onPress={() => setShowHelp(true)}>
                                <HelpCircle color={Theme.colors.accent} size={28} />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.subtitle}>The Ultimate Mystery Game</Text>
                    </View>

                    <View style={styles.form}>
                        {/* 1. Identity Section */}
                        <View style={styles.section}>
                            <Text style={styles.label}>1. WHO ARE YOU?</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Enter your name"
                                placeholderTextColor={Theme.colors.textMuted}
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        <View style={styles.divider} />

                        {/* 2. Start Game Section */}
                        <View style={[styles.section, !name && styles.disabledSection]}>
                            <Text style={styles.label}>2. START A NEW GAME</Text>

                            <View style={styles.modeGrid}>
                                <TouchableOpacity
                                    style={[styles.modeButton, styles.friendsButton]}
                                    disabled={!name}
                                    onPress={() => createRoom(name, false)}
                                >
                                    <View style={styles.iconCircle}>
                                        <Users color="white" size={24} />
                                    </View>
                                    <Text style={styles.modeTitle}>With Friends</Text>
                                    <Text style={styles.modeDesc}>Online Multiplayer</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.modeButton, styles.botButton]}
                                    disabled={!name}
                                    onPress={() => createRoom(name, true, parseInt(botCount) || 10)}
                                >
                                    <View style={styles.iconCircle}>
                                        <Bot color="white" size={24} />
                                    </View>
                                    <Text style={styles.modeTitle}>With Bots</Text>
                                    <Text style={styles.modeDesc}>Practice Offline</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.botSettings}>
                                <Text style={styles.smallLabel}>Bot Count:</Text>
                                <TextInput
                                    style={styles.smallInput}
                                    value={botCount}
                                    onChangeText={setBotCount}
                                    keyboardType="numeric"
                                    maxLength={2}
                                />
                            </View>
                        </View>

                        <View style={styles.divider} />

                        {/* 3. Join Section */}
                        <View style={[styles.section, (!name || !roomId) && styles.disabledSection]}>
                            <Text style={styles.label}>3. HAVE A CODE?</Text>
                            <View style={styles.joinRow}>
                                <TextInput
                                    style={[styles.input, { flex: 1, marginBottom: 0 }]}
                                    placeholder="Room Code"
                                    placeholderTextColor={Theme.colors.textMuted}
                                    value={roomId}
                                    onChangeText={setRoomId}
                                    autoCapitalize="characters"
                                />
                                <TouchableOpacity
                                    style={styles.smallJoinButton}
                                    disabled={!name || !roomId}
                                    onPress={() => joinRoom(roomId, name)}
                                >
                                    <LogIn color="white" size={20} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <Modal
                visible={showHelp}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowHelp(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>How to Play</Text>
                            <TouchableOpacity onPress={() => setShowHelp(false)}>
                                <X color="white" size={24} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {instructions.map((item, index) => (
                                <View key={index} style={styles.helpItem}>
                                    <View style={styles.helpNumber}>
                                        <Text style={styles.helpNumberText}>{index + 1}</Text>
                                    </View>
                                    <View style={styles.helpTextContainer}>
                                        <Text style={styles.helpItemTitle}>{item.title}</Text>
                                        <Text style={styles.helpItemContent}>{item.content}</Text>
                                    </View>
                                </View>
                            ))}
                            <View style={styles.pointsTable}>
                                <Text style={styles.pointsTitle}>Point Values</Text>
                                <View style={styles.pointsRow}><Text style={styles.pointLabel}>King</Text><Text style={styles.pointValue}>1000 pts</Text></View>
                                <View style={styles.pointsRow}><Text style={styles.pointLabel}>Queen</Text><Text style={styles.pointValue}>900 pts</Text></View>
                                <View style={styles.pointsRow}><Text style={styles.pointLabel}>Minister</Text><Text style={styles.pointValue}>800 pts</Text></View>
                                <View style={styles.pointsRow}><Text style={styles.pointLabel}>Police</Text><Text style={styles.pointValue}>100 pts</Text></View>
                                <View style={styles.pointsRow}><Text style={styles.pointLabel}>Thief</Text><Text style={styles.pointValue}>0 pts</Text></View>
                            </View>
                        </ScrollView>
                        <TouchableOpacity style={styles.understandButton} onPress={() => setShowHelp(false)}>
                            <Text style={styles.understandButtonText}>I Understand</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </ImageBackground>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: Theme.spacing.lg,
        paddingTop: 60,
        paddingBottom: 40,
        alignItems: 'center',
    },
    header: {
        alignItems: 'center',
        marginBottom: 30,
    },
    logoImage: {
        width: 100,
        height: 100,
        marginBottom: Theme.spacing.md,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: Theme.colors.primary,
    },
    title: {
        color: 'white',
        fontSize: 34,
        fontFamily: Theme.fonts.heading,
        textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.7)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    subtitle: {
        color: Theme.colors.accent,
        fontSize: 16,
        fontFamily: Theme.fonts.medium,
        marginTop: Theme.spacing.xs,
        letterSpacing: 1,
    },
    form: {
        width: '100%',
        backgroundColor: 'rgba(62, 39, 35, 0.9)', // Matching Theme background with opacity
        padding: Theme.spacing.xl,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        elevation: 10,
        shadowColor: 'black',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
    },
    section: {
        marginBottom: Theme.spacing.md,
    },
    label: {
        color: Theme.colors.accent,
        fontFamily: Theme.fonts.heading,
        marginBottom: Theme.spacing.md,
        fontSize: 13,
        letterSpacing: 2,
    },
    input: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        color: 'white',
        padding: Theme.spacing.md,
        borderRadius: 12,
        fontFamily: Theme.fonts.body,
        fontSize: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.05)',
        marginVertical: Theme.spacing.lg,
    },
    modeGrid: {
        flexDirection: 'row',
        gap: Theme.spacing.md,
    },
    modeButton: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: Theme.spacing.md,
        borderRadius: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    friendsButton: {
        backgroundColor: 'rgba(255, 171, 64, 0.15)',
        borderColor: Theme.colors.primary,
    },
    botButton: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Theme.spacing.sm,
    },
    modeTitle: {
        color: 'white',
        fontFamily: Theme.fonts.heading,
        fontSize: 14,
    },
    modeDesc: {
        color: Theme.colors.textMuted,
        fontSize: 10,
        fontFamily: Theme.fonts.medium,
        marginTop: 2,
    },
    botSettings: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: Theme.spacing.md,
        justifyContent: 'center',
        gap: Theme.spacing.sm,
    },
    smallLabel: {
        color: Theme.colors.textMuted,
        fontSize: 12,
        fontFamily: Theme.fonts.medium,
    },
    smallInput: {
        width: 40,
        backgroundColor: 'rgba(0,0,0,0.2)',
        color: Theme.colors.primary,
        textAlign: 'center',
        borderRadius: 6,
        padding: 4,
        fontSize: 14,
        fontFamily: Theme.fonts.heading,
    },
    joinRow: {
        flexDirection: 'row',
        gap: Theme.spacing.sm,
        alignItems: 'center',
    },
    smallJoinButton: {
        width: 50,
        height: 50,
        backgroundColor: Theme.colors.secondary,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    disabledSection: {
        opacity: 0.3,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 15,
    },
    helpButton: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: 5,
        borderRadius: 20,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: Theme.spacing.xl,
    },
    modalContent: {
        width: '100%',
        maxHeight: '85%',
        backgroundColor: '#2D1B18', // Slightly lighter than wood_bg
        borderRadius: 32,
        padding: Theme.spacing.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        elevation: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Theme.spacing.xl,
    },
    modalTitle: {
        color: 'white',
        fontSize: 28,
        fontFamily: Theme.fonts.heading,
    },
    helpItem: {
        flexDirection: 'row',
        marginBottom: Theme.spacing.lg,
        gap: Theme.spacing.md,
    },
    helpNumber: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: Theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 2,
    },
    helpNumberText: {
        color: 'white',
        fontSize: 14,
        fontFamily: Theme.fonts.heading,
    },
    helpTextContainer: {
        flex: 1,
    },
    helpItemTitle: {
        color: Theme.colors.accent,
        fontSize: 16,
        fontFamily: Theme.fonts.heading,
        marginBottom: 4,
    },
    helpItemContent: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
        fontFamily: Theme.fonts.body,
        lineHeight: 20,
    },
    pointsTable: {
        backgroundColor: 'rgba(0,0,0,0.2)',
        borderRadius: 16,
        padding: Theme.spacing.lg,
        marginTop: Theme.spacing.md,
    },
    pointsTitle: {
        color: 'white',
        fontSize: 18,
        fontFamily: Theme.fonts.heading,
        marginBottom: Theme.spacing.md,
        textAlign: 'center',
    },
    pointsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    pointLabel: {
        color: Theme.colors.textMuted,
        fontSize: 14,
        fontFamily: Theme.fonts.medium,
    },
    pointValue: {
        color: Theme.colors.accent,
        fontSize: 14,
        fontFamily: Theme.fonts.heading,
    },
    understandButton: {
        backgroundColor: Theme.colors.primary,
        padding: Theme.spacing.md,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: Theme.spacing.xl,
        shadowColor: Theme.colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    understandButtonText: {
        color: 'white',
        fontSize: 16,
        fontFamily: Theme.fonts.heading,
    },
});

export default WelcomeScreen;
