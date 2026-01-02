import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Image as RNImage } from 'react-native';
import { Theme } from '../utils/Theme';

const { width } = Dimensions.get('window');

const CompanySplash = ({ onFinish }: { onFinish: () => void }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;
    const logoAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.sequence([
            // Phase 1: Logo & Text Fade In
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 1200,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    friction: 4,
                    useNativeDriver: true,
                }),
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(logoAnim, {
                    toValue: 1,
                    duration: 1500,
                    useNativeDriver: true,
                }),
            ]),

            // Stay for a moment
            Animated.delay(1200),

            // Phase 2: Fade Out
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 0,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 1.1,
                    duration: 800,
                    useNativeDriver: true,
                }),
            ]),
        ]).start(() => {
            onFinish();
        });
    }, [fadeAnim, scaleAnim, slideAnim, logoAnim, onFinish]);

    return (
        <View style={styles.container}>
            <Animated.View
                style={[
                    styles.content,
                    {
                        opacity: fadeAnim,
                        transform: [
                            { scale: scaleAnim },
                            { translateY: slideAnim }
                        ],
                    },
                ]}
            >
                <Animated.Image
                    source={require('../assets/logo.png')}
                    style={[
                        styles.logoImage,
                        {
                            transform: [
                                {
                                    scale: logoAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.5, 1]
                                    })
                                }
                            ]
                        }
                    ]}
                />

                <Text style={styles.prefix}>A Project By</Text>
                <View style={styles.nameContainer}>
                    <Text style={styles.companyName}>StormRange</Text>
                    <Text style={[styles.companyName, styles.studioText]}> Studio</Text>
                </View>
                <View style={styles.underline} />
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Theme.colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        alignItems: 'center',
    },
    logoImage: {
        width: 140,
        height: 140,
        marginBottom: 30,
        borderRadius: 20,
    },
    prefix: {
        color: Theme.colors.accent,
        fontFamily: Theme.fonts.medium,
        fontSize: 14,
        letterSpacing: 3,
        textTransform: 'uppercase',
        marginBottom: 8,
        opacity: 0.8,
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    companyName: {
        color: 'white',
        fontSize: 32,
        fontFamily: Theme.fonts.heading,
        letterSpacing: 1,
    },
    studioText: {
        color: Theme.colors.primary,
    },
    underline: {
        height: 2,
        width: 60,
        backgroundColor: Theme.colors.primary,
        marginTop: 12,
        borderRadius: 2,
    },
});

export default CompanySplash;
