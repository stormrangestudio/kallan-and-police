import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { Theme } from '../utils/Theme';
import { LinearGradient } from 'expo-linear-gradient';
import {
    Shield, Crown, User, Sword, Star, Lock,
    Stethoscope, Heart, Utensils, Bell,
    ShieldAlert, EyeOff, BookOpen, Zap
} from 'lucide-react-native';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width / 4 - 10;
const CARD_HEIGHT = CARD_WIDTH; // Sticky notes are square

interface CardProps {
    roleName?: string;
    points?: number;
    revealed: boolean;
    frozen?: boolean;
    isMe?: boolean;
    selectedBy?: string;
    onPress?: () => void;
    disabled?: boolean;
    playerName?: string;
    scale?: number;
}

const roleIconConfig: { [key: string]: { icon: any, color: string } } = {
    'King': { icon: Crown, color: '#FFD700' },
    'Queen': { icon: Star, color: '#FF69B4' },
    'Minister': { icon: BookOpen, color: '#4FC3F7' },
    'Soldier': { icon: Sword, color: '#90A4AE' },
    'Joker': { icon: Zap, color: '#BA68C8' },
    'Doctor': { icon: Stethoscope, color: '#4DB6AC' },
    'Nurse': { icon: Heart, color: '#F06292' },
    'Cook': { icon: Utensils, color: '#FF8A65' },
    'Sturt': { icon: Bell, color: '#A1887F' },
    'Police': { icon: ShieldAlert, color: '#3F51B5' },
    'Thief': { icon: EyeOff, color: '#424242' },
};

const RoleIcon = ({ name, scale = 1 }: { name: string, scale?: number }) => {
    const config = roleIconConfig[name] || { icon: User, color: '#BDBDBD' };
    const IconComponent = config.icon;
    return (
        <View style={[styles.roleIconFrame, { width: 60 * scale, height: 60 * scale }]}>
            <IconComponent size={50 * scale} color={config.color} strokeWidth={2.5} />
        </View>
    );
};

const StickyNote = ({ children, scale = 1, playerName }: { children: React.ReactNode, scale?: number, playerName?: string }) => {
    // Light Blue Sticky Note Theme
    const noteColor = '#B3E5FC'; // Premium Light Blue
    const stripColor = '#81D4FA'; // Slightly darker blue for the adhesive strip

    return (
        <View style={[styles.stickyNoteContainer, { backgroundColor: noteColor }]}>
            {/* Sticky Strip */}
            <View style={[styles.stickyStrip, { backgroundColor: stripColor }]} />

            {/* Subtle Lifted Corner Shadow (Visualized via gradient/border) */}
            <View style={styles.noteContent}>
                {children}
            </View>
        </View>
    );
};

const PremiumCard: React.FC<CardProps> = ({
    roleName,
    points,
    revealed,
    frozen,
    isMe,
    onPress,
    disabled,
    playerName,
    selectedBy,
    scale = 1
}) => {
    const animatedValue = useRef(new Animated.Value(0)).current;
    const scaleValue = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        // Combined Flip & Scale "Pop" Animation
        Animated.parallel([
            Animated.spring(animatedValue, {
                toValue: revealed ? 180 : 0,
                friction: 6,
                tension: 40,
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.timing(scaleValue, {
                    toValue: 1.1,
                    duration: 150,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleValue, {
                    toValue: 1,
                    friction: 4,
                    useNativeDriver: true,
                })
            ])
        ]).start();
    }, [revealed]);

    const frontInterpolate = animatedValue.interpolate({
        inputRange: [0, 180],
        outputRange: ['0deg', '180deg'],
    });

    const backInterpolate = animatedValue.interpolate({
        inputRange: [0, 180],
        outputRange: ['180deg', '360deg'],
    });

    const frontOpacity = animatedValue.interpolate({
        inputRange: [89, 90],
        outputRange: [1, 0],
    });

    const backOpacity = animatedValue.interpolate({
        inputRange: [89, 90],
        outputRange: [0, 1],
    });

    return (
        <TouchableOpacity onPress={onPress} disabled={disabled || revealed || frozen} activeOpacity={0.8}>
            <Animated.View style={[
                styles.card,
                { width: 110 * scale, height: 110 * scale },
                frozen && styles.frozenCard,
                isMe && styles.meCard,
                { transform: [{ scale: scaleValue }] }
            ]}>
                {/* Front (Folded) */}
                <Animated.View style={[
                    styles.cardSide,
                    styles.front,
                    { transform: [{ rotateY: frontInterpolate }], opacity: frontOpacity }
                ]}>
                    <StickyNote scale={scale} playerName={playerName}>
                        <View style={styles.innerContent}>
                            {playerName ? (
                                <View style={styles.reservation}>
                                    <Text style={[styles.reservedBy, { fontSize: 13 * scale }]}>RESERVED</Text>
                                    <Text style={[styles.reservedName, { fontSize: 16 * scale }]}>{playerName}</Text>
                                </View>
                            ) : (
                                <View style={[styles.cardPattern, { width: 50 * scale, height: 50 * scale }]}>
                                    <Text style={[styles.patternText, { fontSize: 42 * scale }]}>?</Text>
                                </View>
                            )}
                        </View>
                    </StickyNote>
                </Animated.View>

                {/* Back (Revealed) */}
                <Animated.View style={[
                    styles.cardSide,
                    styles.back,
                    { transform: [{ rotateY: backInterpolate }], opacity: backOpacity }
                ]}>
                    <StickyNote scale={scale} playerName={playerName}>
                        <View style={styles.innerContent}>
                            {frozen && (
                                <View style={styles.frozenOverlay}>
                                    <Lock color="#5D4037" size={20 * scale} style={styles.topLock} />
                                </View>
                            )}
                            <View style={styles.roleContainer}>
                                {isMe && (
                                    <View style={[styles.meBadge, { top: -34 * scale }]}>
                                        <Text style={[styles.meBadgeText, { fontSize: 12 * scale }]}>YOU</Text>
                                    </View>
                                )}
                                {playerName && <Text style={[styles.ownerName, { top: -22 * scale, fontSize: 12 * scale }]}>{playerName}</Text>}
                                {roleName && <RoleIcon name={roleName} scale={scale * 1.1} />}
                                <Text style={[styles.roleName, { fontSize: 20 * scale, color: '#333' }]}>{roleName}</Text>
                                <Text style={[styles.points, { fontSize: 17 * scale, color: '#555' }]}>{points} pts</Text>
                            </View>
                        </View>
                    </StickyNote>
                </Animated.View>
            </Animated.View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
    },
    cardSide: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 4, // More like a cut paper
        backfaceVisibility: 'hidden',
        overflow: 'hidden',
        borderWidth: 0.5,
        borderColor: '#E2E8F0',
        elevation: 3,
        shadowColor: 'black',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    front: {
        backgroundColor: 'transparent',
    },
    back: {
        backgroundColor: 'transparent',
    },
    innerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 5,
    },
    gradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: Theme.spacing.sm,
    },
    cardPattern: {
        width: '80%',
        height: '80%',
        borderWidth: 1,
        borderColor: Theme.colors.glass,
        borderRadius: Theme.borderRadius.sm,
        justifyContent: 'center',
        alignItems: 'center',
        borderStyle: 'dashed',
    },
    patternText: {
        color: Theme.colors.textMuted,
        fontSize: 40,
        fontFamily: Theme.fonts.heading,
    },
    reservation: {
        alignItems: 'center',
    },
    reservedBy: {
        color: Theme.colors.primary,
        fontSize: 11,
        fontFamily: Theme.fonts.heading,
    },
    reservedName: {
        color: Theme.colors.text,
        fontSize: 14,
        fontFamily: Theme.fonts.medium,
        textAlign: 'center',
    },
    roleContainer: {
        alignItems: 'center',
        gap: 4,
    },
    roleName: {
        color: Theme.colors.text,
        fontSize: 19,
        fontFamily: Theme.fonts.heading,
        marginTop: 6,
        textAlign: 'center',
    },
    points: {
        color: Theme.colors.gold,
        fontSize: 15,
        fontFamily: Theme.fonts.medium,
    },
    meCard: {
        borderColor: Theme.colors.primary,
        borderWidth: 2,
        borderRadius: Theme.borderRadius.md,
        shadowColor: Theme.colors.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 5,
    },
    meBadge: {
        position: 'absolute',
        top: -38,
        backgroundColor: Theme.colors.primary,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 6,
        zIndex: 10,
    },
    meBadgeText: {
        color: 'white',
        fontSize: 12,
        fontFamily: Theme.fonts.heading,
    },
    ownerName: {
        color: Theme.colors.text,
        fontSize: 12,
        fontFamily: Theme.fonts.heading,
        position: 'absolute',
        top: -22,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        backgroundColor: 'rgba(0,0,0,0.4)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    frozenCard: {
        borderColor: Theme.colors.gold,
        borderWidth: 2,
        borderRadius: Theme.borderRadius.md,
    },
    stickyNoteContainer: {
        flex: 1,
        width: '100%',
        height: '100%',
        elevation: 5,
        shadowColor: 'black',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    stickyStrip: {
        height: '15%',
        width: '100%',
        backgroundColor: 'rgba(0,0,0,0.05)', // Subtle adhesive line
        position: 'absolute',
        top: 0,
    },
    noteContent: {
        flex: 1,
        padding: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    frozenOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255,255,255,0.2)',
        zIndex: 5,
    },
    topLock: {
        position: 'absolute',
        top: 4,
        right: 4,
    },
    roleIconFrame: {
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default PremiumCard;
