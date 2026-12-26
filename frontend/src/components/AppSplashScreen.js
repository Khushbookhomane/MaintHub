import React, { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, Animated, Dimensions, StatusBar } from 'react-native';

const { width, height } = Dimensions.get('window');

export const AppSplashScreen = ({ onFinish }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Fade in & scale logo
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true
      })
    ]).start();

    // 2. Progress bar animation
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 1600,
      useNativeDriver: false
    }).start(() => {
      // 3. Fade out and transition to main app
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true
      }).start(() => {
        onFinish && onFinish();
      });
    });
  }, []);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F5F7" />

      {/* Center Branding */}
      <Animated.View style={[styles.centerContent, { transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/logo.jpeg')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.brandTitle}>MaintHub</Text>
        <Text style={styles.brandSubtitle}>Machine Health & Maintenance</Text>

        {/* Progress loader */}
        <View style={styles.loaderContainer}>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, { width: barWidth }]} />
          </View>
          <Text style={styles.loadingText}>Starting up...</Text>
        </View>
      </Animated.View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>MaintHub Industrial</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F4F5F7',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999
  },
  centerContent: {
    alignItems: 'center',
    paddingHorizontal: 24
  },
  logoContainer: {
    width: 96,
    height: 96,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E5EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8
  },
  logoImage: {
    width: 80,
    height: 80,
    borderRadius: 14
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.5
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#4B5563',
    marginTop: 4,
    fontWeight: '500',
    textAlign: 'center'
  },
  loaderContainer: {
    marginTop: 30,
    width: 200,
    alignItems: 'center',
    gap: 8
  },
  track: {
    width: '100%',
    height: 4,
    backgroundColor: '#E2E5EA',
    borderRadius: 2,
    overflow: 'hidden'
  },
  fill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 2
  },
  loadingText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500'
  },
  footer: {
    position: 'absolute',
    bottom: 28
  },
  footerText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500'
  }
});

export default AppSplashScreen;
