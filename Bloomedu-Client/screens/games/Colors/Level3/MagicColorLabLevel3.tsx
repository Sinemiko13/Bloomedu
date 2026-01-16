import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, SafeAreaView, PanResponder, TouchableOpacity } from 'react-native';
import Tts from 'react-native-tts';
import { useRoute } from '@react-navigation/native';
import { createGameCompletionHandler } from '../../../../utils/gameNavigation';
import { sendGameResult } from '../../../../config/api';

const { width } = Dimensions.get('window');

// Temel renkler
const PRIMARY_COLORS = [
  { id: 'red', name: 'RED', code: '#FF6B6B', emoji: '🔴' },
  { id: 'yellow', name: 'YELLOW', code: '#FFD43B', emoji: '🟡' },
  { id: 'blue', name: 'BLUE', code: '#4DABF7', emoji: '🔵' },
];

// Karışım sonuçları
const COLOR_MIXES: Record<string, Record<string, { id: string; name: string; code: string; emoji: string }>> = {
  red: {
    yellow: { id: 'orange', name: 'ORANGE', code: '#FF8C42', emoji: '🟠' },
    blue: { id: 'purple', name: 'PURPLE', code: '#9B59B6', emoji: '🟣' },
  },
  yellow: {
    red: { id: 'orange', name: 'ORANGE', code: '#FF8C42', emoji: '🟠' },
    blue: { id: 'green', name: 'GREEN', code: '#51CF66', emoji: '🟢' },
  },
  blue: {
    red: { id: 'purple', name: 'PURPLE', code: '#9B59B6', emoji: '🟣' },
    yellow: { id: 'green', name: 'GREEN', code: '#51CF66', emoji: '🟢' },
  },
};

const TARGET_COLORS = [
  { id: 'orange', name: 'ORANGE', code: '#FF8C42', emoji: '🟠' },
  { id: 'purple', name: 'PURPLE', code: '#9B59B6', emoji: '🟣' },
  { id: 'green', name: 'GREEN', code: '#51CF66', emoji: '🟢' },
];

const MAX_ROUNDS = 8;

const MagicColorLabLevel3 = ({ navigation }: any) => {
  const route = useRoute();
  const { child, gameSequence, currentGameIndex, categoryTitle }: any = route.params || {};

  const [targetColor, setTargetColor] = useState<any>(null);
  const [tube1Color, setTube1Color] = useState<string | null>(null);
  const [tube2Color, setTube2Color] = useState<string | null>(null);
  const [mixedColor, setMixedColor] = useState<any>(null);
  const [currentRound, setCurrentRound] = useState(1);
  const [gameFinished, setGameFinished] = useState(false);

  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const gameStartTimeRef = useRef<number>(Date.now());

  const tube1Layout = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const tube2Layout = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const sparkleAnim = useRef(new Animated.Value(0)).current;
  const tube1Scale = useRef(new Animated.Value(1)).current;
  const tube2Scale = useRef(new Animated.Value(1)).current;

  const completionHandler = createGameCompletionHandler({
    navigation,
    gameSequence,
    currentGameIndex,
    categoryTitle,
    child,
    sendGameResult,
  });

  useEffect(() => {
    Tts.setDefaultLanguage('en-US').catch(() => {});
    Tts.setDefaultRate(0.35);
    startNewRound();

    return () => {
      Tts.stop();
    };
  }, []);

  const startNewRound = () => {
    const randomTarget = TARGET_COLORS[Math.floor(Math.random() * TARGET_COLORS.length)];
    setTargetColor(randomTarget);
    setTube1Color(null);
    setTube2Color(null);
    setMixedColor(null);

    setTimeout(() => {
      Tts.speak(`Make ${randomTarget.name}! Mix two colors.`);
    }, 500);
  };

  const showSparkles = () => {
    Animated.sequence([
      Animated.timing(sparkleAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(sparkleAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const checkMix = () => {
    if (!tube1Color || !tube2Color) return;

    const mix1 = COLOR_MIXES[tube1Color]?.[tube2Color];
    const mix2 = COLOR_MIXES[tube2Color]?.[tube1Color];
    const result = mix1 || mix2;

    if (result && result.id === targetColor.id) {
      // Doğru karışım!
      setMixedColor(result);
      setScore(s => s + 1);
      showSparkles();
      Animated.sequence([
        Animated.parallel([
          Animated.spring(tube1Scale, { toValue: 1.2, useNativeDriver: true }),
          Animated.spring(tube2Scale, { toValue: 1.2, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.spring(tube1Scale, { toValue: 1, useNativeDriver: true }),
          Animated.spring(tube2Scale, { toValue: 1, useNativeDriver: true }),
        ]),
      ]).start();

      Tts.speak('Perfect! You made ' + result.name);

      setTimeout(() => {
        if (currentRound >= MAX_ROUNDS) {
          finalizeGame();
        } else {
          setCurrentRound(r => r + 1);
          startNewRound();
        }
      }, 2000);
    } else {
      // Yanlış karışım
      setWrongCount(w => w + 1);
      Tts.speak('Try again!');
      setTube1Color(null);
      setTube2Color(null);
      Animated.sequence([
        Animated.parallel([
          Animated.timing(tube1Scale, { toValue: 0.9, duration: 100, useNativeDriver: true }),
          Animated.timing(tube2Scale, { toValue: 0.9, duration: 100, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.spring(tube1Scale, { toValue: 1, useNativeDriver: true }),
          Animated.spring(tube2Scale, { toValue: 1, useNativeDriver: true }),
        ]),
      ]).start();
    }
  };

  useEffect(() => {
    if (tube1Color && tube2Color) {
      checkMix();
    }
  }, [tube1Color, tube2Color]);

  const finalizeGame = async () => {
    if (!child?.id) return;

    const duration = Math.round((Date.now() - gameStartTimeRef.current) / 1000);

    try {
      await sendGameResult({
        childId: child.id,
        gameName: 'MagicColorLabLevel3',
        category: categoryTitle || 'Colors',
        score,
        wrongAttempts: wrongCount,
        duration,
        level: 3,
      });
    } catch (error) {
      console.error('Failed to send game result:', error);
    }

    setGameFinished(true);
    setTimeout(() => {
      completionHandler();
    }, 1500);
  };

  const DraggableColor = ({ color }: { color: any }) => {
    const pan = useRef(new Animated.ValueXY()).current;
    const scale = useRef(new Animated.Value(1)).current;

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          Animated.spring(scale, { toValue: 1.2, useNativeDriver: false }).start();
        },
        onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
        onPanResponderRelease: (e, gesture) => {
          const { moveX, moveY } = gesture;
          const t1 = tube1Layout.current;
          const t2 = tube2Layout.current;

          Animated.spring(scale, { toValue: 1, useNativeDriver: false }).start();

          // Tube 1'e mi bırakıldı?
          if (moveX > t1.x && moveX < t1.x + t1.width && moveY > t1.y && moveY < t1.y + t1.height) {
            if (!tube1Color) {
              setTube1Color(color.id);
              Tts.speak(color.name);
              Animated.spring(tube1Scale, { toValue: 1.1, useNativeDriver: true }).start();
              setTimeout(() => {
                Animated.spring(tube1Scale, { toValue: 1, useNativeDriver: true }).start();
              }, 200);
            }
            Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
            return;
          }

          // Tube 2'ye mi bırakıldı?
          if (moveX > t2.x && moveX < t2.x + t2.width && moveY > t2.y && moveY < t2.y + t2.height) {
            if (!tube2Color) {
              setTube2Color(color.id);
              Tts.speak(color.name);
              Animated.spring(tube2Scale, { toValue: 1.1, useNativeDriver: true }).start();
              setTimeout(() => {
                Animated.spring(tube2Scale, { toValue: 1, useNativeDriver: true }).start();
              }, 200);
            }
            Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
            return;
          }

          // Hiçbir yere bırakılmadıysa geri dön
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        },
      })
    ).current;

    const animatedStyle = {
      transform: [
        { translateX: pan.x },
        { translateY: pan.y },
        { scale: scale },
      ],
    };

    return (
      <Animated.View {...panResponder.panHandlers} style={[styles.colorChip, animatedStyle, { backgroundColor: color.code }]}>
        <Text style={styles.colorEmoji}>{color.emoji}</Text>
        <Text style={styles.colorName}>{color.name}</Text>
      </Animated.View>
    );
  };

  if (gameFinished) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.finishContainer}>
          <Text style={styles.finishEmoji}>🎉</Text>
          <Text style={styles.finishText}>Great Job!</Text>
          <Text style={styles.finishScore}>Score: {score}/{MAX_ROUNDS}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const tube1DisplayColor = tube1Color ? PRIMARY_COLORS.find(c => c.id === tube1Color)?.code : '#E0E0E0';
  const tube2DisplayColor = tube2Color ? PRIMARY_COLORS.find(c => c.id === tube2Color)?.code : '#E0E0E0';
  const resultColor = mixedColor ? mixedColor.code : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.roundText}>Round {currentRound}/{MAX_ROUNDS}</Text>
        <Text style={styles.targetText}>Make: {targetColor.emoji} {targetColor.name}</Text>
      </View>

      <View style={styles.gameArea}>
        {/* Ana renkler */}
        <View style={styles.colorsRow}>
          {PRIMARY_COLORS.map((color) => (
            <DraggableColor key={color.id} color={color} />
          ))}
        </View>

        {/* Laboratuvar alanı - Tüpler */}
        <View style={styles.labArea}>
          <View style={styles.tubesRow}>
            <View
              style={styles.tubeContainer}
              onLayout={(e) => {
                tube1Layout.current = e.nativeEvent.layout;
              }}
            >
              <Text style={styles.tubeLabel}>Tube 1</Text>
              <Animated.View style={[styles.tube, { transform: [{ scale: tube1Scale }] }]}>
                <View style={[styles.tubeLiquid, { backgroundColor: tube1DisplayColor }]} />
                <View style={styles.tubeTop} />
              </Animated.View>
            </View>

            <View style={styles.mixSymbol}>
              <Text style={styles.plusSign}>+</Text>
            </View>

            <View
              style={styles.tubeContainer}
              onLayout={(e) => {
                tube2Layout.current = e.nativeEvent.layout;
              }}
            >
              <Text style={styles.tubeLabel}>Tube 2</Text>
              <Animated.View style={[styles.tube, { transform: [{ scale: tube2Scale }] }]}>
                <View style={[styles.tubeLiquid, { backgroundColor: tube2DisplayColor }]} />
                <View style={styles.tubeTop} />
              </Animated.View>
            </View>
          </View>

          {/* Sonuç gösterimi */}
          {resultColor && (
            <Animated.View
              style={[
                styles.resultContainer,
                {
                  opacity: sparkleAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                  transform: [
                    {
                      scale: sparkleAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.9, 1.1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.resultLabel}>Result:</Text>
              <View style={[styles.resultCircle, { backgroundColor: resultColor }]}>
                <Text style={styles.resultEmoji}>{mixedColor.emoji}</Text>
              </View>
              <Text style={styles.resultName}>{mixedColor.name}</Text>
            </Animated.View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    backgroundColor: '#6C5CE7',
    paddingVertical: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  roundText: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '600',
    marginBottom: 5,
  },
  targetText: {
    fontSize: 24,
    color: '#FFF',
    fontWeight: '700',
  },
  gameArea: {
    flex: 1,
    padding: 20,
  },
  colorsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
    paddingVertical: 15,
  },
  colorChip: {
    width: 90,
    height: 90,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  colorEmoji: {
    fontSize: 35,
    marginBottom: 5,
  },
  colorName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFF',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  labArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tubesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  tubeContainer: {
    alignItems: 'center',
  },
  tubeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 10,
  },
  tube: {
    width: 80,
    height: 180,
    borderRadius: 40,
    backgroundColor: '#FFF',
    borderWidth: 3,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  tubeLiquid: {
    width: '100%',
    height: '60%',
    borderBottomLeftRadius: 37,
    borderBottomRightRadius: 37,
  },
  tubeTop: {
    width: 50,
    height: 20,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 25,
    marginTop: 10,
  },
  mixSymbol: {
    marginHorizontal: 30,
  },
  plusSign: {
    fontSize: 48,
    color: '#6C5CE7',
    fontWeight: '700',
  },
  resultContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  resultLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 10,
  },
  resultCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  resultEmoji: {
    fontSize: 60,
  },
  resultName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2D3748',
    marginTop: 10,
  },
  finishContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
  },
  finishEmoji: {
    fontSize: 100,
    marginBottom: 20,
  },
  finishText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2D3748',
    marginBottom: 10,
  },
  finishScore: {
    fontSize: 24,
    color: '#6C5CE7',
    fontWeight: '600',
  },
});

export default MagicColorLabLevel3;
