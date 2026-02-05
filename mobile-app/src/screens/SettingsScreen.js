import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Switch,
    Alert,
    Linking,
    Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../theme/styles';

export default function SettingsScreen({ navigation }) {
    const { theme, isDarkMode, isSystemTheme, toggleTheme, setTheme, enableSystemTheme } = useTheme();
    const [showRatingModal, setShowRatingModal] = useState(false);
    const [selectedRating, setSelectedRating] = useState(0);
    const styles = createStyles(theme);

    const handleThemeChange = (mode) => {
        if (mode === 'system') {
            enableSystemTheme();
        } else if (mode === 'dark') {
            setTheme(true);
        } else {
            setTheme(false);
        }
    };

    const handleRateApp = () => {
        setShowRatingModal(true);
    };

    const handleRatingSelect = (rating) => {
        setSelectedRating(rating);
    };

    const submitRating = () => {
        if (selectedRating === 0) {
            Alert.alert('Rating Required', 'Please select a rating before submitting.');
            return;
        }

        Alert.alert(
            'Thank You!',
            `Thank you for rating our app ${selectedRating} stars! Your feedback helps us improve.`,
            [
                {
                    text: 'Close',
                    onPress: () => {
                        setShowRatingModal(false);
                        setSelectedRating(0);
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color={theme.onBackground} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <View style={styles.placeholder} />
            </View>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Appearance</Text>

                    <View style={styles.card}>
                        <TouchableOpacity
                            style={styles.settingItem}
                            onPress={() => handleThemeChange('light')}
                        >
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconContainer, { backgroundColor: theme.primary + '20' }]}>
                                    <Ionicons name="sunny" size={20} color={theme.primary} />
                                </View>
                                <Text style={styles.settingTitle}>Light Mode</Text>
                            </View>
                            <View style={styles.radioButton}>
                                {!isDarkMode && !isSystemTheme && (
                                    <View style={[styles.radioInner, { backgroundColor: theme.primary }]} />
                                )}
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.settingItem}
                            onPress={() => handleThemeChange('dark')}
                        >
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconContainer, { backgroundColor: theme.secondary + '20' }]}>
                                    <Ionicons name="moon" size={20} color={theme.secondary} />
                                </View>
                                <Text style={styles.settingTitle}>Dark Mode</Text>
                            </View>
                            <View style={styles.radioButton}>
                                {isDarkMode && !isSystemTheme && (
                                    <View style={[styles.radioInner, { backgroundColor: theme.primary }]} />
                                )}
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.settingItem}
                            onPress={() => handleThemeChange('system')}
                        >
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconContainer, { backgroundColor: theme.info + '20' }]}>
                                    <Ionicons name="phone-portrait" size={20} color={theme.info} />
                                </View>
                                <View>
                                    <Text style={styles.settingTitle}>System Default</Text>
                                    <Text style={styles.settingSubtitle}>
                                        Follow device settings
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.radioButton}>
                                {isSystemTheme && (
                                    <View style={[styles.radioInner, { backgroundColor: theme.primary }]} />
                                )}
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>About</Text>

                    <View style={styles.card}>
                        <View style={styles.settingItem}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconContainer, { backgroundColor: theme.success + '20' }]}>
                                    <Ionicons name="information-circle" size={20} color={theme.success} />
                                </View>
                                <View>
                                    <Text style={styles.settingTitle}>App Version</Text>
                                    <Text style={styles.settingSubtitle}>v1.0.0</Text>
                                </View>
                            </View>
                        </View>

                        <TouchableOpacity style={styles.settingItem} onPress={handleRateApp}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconContainer, { backgroundColor: theme.warning + '20' }]}>
                                    <Ionicons name="star" size={20} color={theme.warning} />
                                </View>
                                <Text style={styles.settingTitle}>Rate App</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={theme.onSurface} />
                        </TouchableOpacity>

                        <View style={styles.settingItem}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconContainer, { backgroundColor: theme.primary + '20' }]}>
                                    <Ionicons name="people" size={20} color={theme.primary} />
                                </View>
                                <View>
                                    <Text style={styles.settingTitle}>User Rating</Text>
                                    <Text style={styles.settingSubtitle}>4.8 stars • 1,247 reviews</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Quick Actions</Text>

                    <TouchableOpacity style={styles.quickAction} onPress={toggleTheme}>
                        <View style={[styles.iconContainer, { backgroundColor: theme.accent + '20' }]}>
                            <Ionicons
                                name={isDarkMode ? "sunny" : "moon"}
                                size={24}
                                color={theme.accent}
                            />
                        </View>
                        <Text style={styles.quickActionText}>
                            Switch to {isDarkMode ? 'Light' : 'Dark'} Mode
                        </Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Rating Modal */}
            <Modal
                visible={showRatingModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowRatingModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Rate Our App</Text>
                        <Text style={styles.modalSubtitle}>
                            How would you rate your experience with Stock Market Trader?
                        </Text>

                        <View style={styles.starsContainer}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity
                                    key={star}
                                    onPress={() => handleRatingSelect(star)}
                                    style={styles.starButton}
                                >
                                    <Ionicons
                                        name={selectedRating >= star ? "star" : "star-outline"}
                                        size={40}
                                        color={selectedRating >= star ? "#FFD700" : theme.onSurface}
                                    />
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setShowRatingModal(false)}
                            >
                                <Text style={[styles.modalButtonText, { color: theme.onSurface }]}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.submitButton, { backgroundColor: theme.primary }]}
                                onPress={submitRating}
                            >
                                <Text style={[styles.modalButtonText, { color: theme.onPrimary }]}>Submit</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.huge,
        paddingBottom: spacing.lg,
        backgroundColor: theme.surface,
        ...shadows.small,
    },
    backButton: {
        padding: spacing.sm,
    },
    headerTitle: {
        ...typography.h3,
        color: theme.onBackground,
    },
    placeholder: {
        width: 40,
    },
    scrollView: {
        flex: 1,
    },
    section: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.lg,
    },
    sectionTitle: {
        ...typography.h4,
        color: theme.onBackground,
        marginBottom: spacing.lg,
    },
    card: {
        backgroundColor: theme.elevation,
        borderRadius: borderRadius.md,
        ...shadows.medium,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: theme.divider,
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.lg,
    },
    settingTitle: {
        ...typography.body1,
        color: theme.onBackground,
        fontWeight: '500',
    },
    settingSubtitle: {
        ...typography.body2,
        color: theme.onSurface,
        marginTop: 2,
    },
    radioButton: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: theme.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    quickAction: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.elevation,
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.md,
        ...shadows.medium,
    },
    quickActionText: {
        ...typography.body1,
        color: theme.onBackground,
        marginLeft: spacing.lg,
        fontWeight: '500',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: theme.surface,
        borderRadius: borderRadius.lg,
        padding: spacing.xxl,
        margin: spacing.xl,
        alignItems: 'center',
        ...shadows.large,
    },
    modalTitle: {
        ...typography.h3,
        color: theme.onBackground,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    modalSubtitle: {
        ...typography.body1,
        color: theme.onSurface,
        textAlign: 'center',
        marginBottom: spacing.xxl,
        lineHeight: 22,
    },
    starsContainer: {
        flexDirection: 'row',
        marginBottom: spacing.xxl,
        gap: spacing.md,
    },
    starButton: {
        padding: spacing.sm,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: spacing.lg,
    },
    modalButton: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.md,
        minWidth: 100,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: theme.surface,
        borderWidth: 1,
        borderColor: theme.border,
    },
    submitButton: {
        ...shadows.medium,
    },
    modalButtonText: {
        ...typography.body1,
        fontWeight: '600',
    },
});