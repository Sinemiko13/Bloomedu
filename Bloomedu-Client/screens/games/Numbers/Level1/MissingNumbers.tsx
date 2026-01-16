import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, SafeAreaView, ScrollView } from 'react-native';
import Tts from 'react-native-tts';
import { useRoute } from '@react-navigation/native';
import { createGameCompletionHandler } from '../../../../utils/gameNavigation';
import { sendGameResult } from '../../../../config/api';

const { width } = Dimensions.get('window');

const MAX_ROUNDS = 5;

export default function MissingNumbersLevel1({ navigation }: any) {
  const route = useRoute();
  const { child, gameSequence, currentGameIndex, categoryTitle }: any = route.params || {};

  const [sequence, setSequence] = useState<number[]>([]);
  const [missingIndex, setMissingIndex] = useState<number>(-1);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [currentRound, setCurrentRound] = useState(1);
  const [gameFinished, setGameFinished] = useState(false);

  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const gameStartTimeRef = useRef<number>(Date.now());
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Tts.setDefaultLanguage('en-US').catch(() => {});
    Tts.setDefaultRate(0.35);
    startNewRound();

    return () => {
      Tts.stop();
    };
  }, []);

  const generateSequence = (): { seq: number[], missingIdx: number } => {
    const start = Math.floor(Math.random() * 5) + 1;
    const seq: number[] = [];
    for (let i = 0; i < 5; i++) {
      seq.push(start + i);
    }
    const idx = Math.floor(Math.random() * 5);
    return { seq, missingIdx: idx };
  };

  const startNewRound = () => {
    const { seq, missingIdx } = generateSequence();
    setSequence(seq);
    setMissingIndex(missingIdx);
    setSelectedNumber(null);
    setIsCorrect(null);

    setTimeout(() => {
      const numbers = seq.map((n, i) => i === missingIdx ? '?' : n).join(', ');
      Tts.speak(`Find the missing number: ${numbers}`);
    }, 600);
  };

  const handleNumberPress = (num: number) => {
    if (selectedNumber !== null || missingIndex === -1) return;

    setSelectedNumber(num);
    const correct = num === sequence[missingIndex];
    setIsCorrect(correct);

    if (correct) {
      setScore(prev => prev + 1);
      Tts.speak("Correct! Well done.");

      setTimeout(() => {
        if (currentRound < MAX_ROUNDS) {
          setCurrentRound(prev => prev + 1);
          startNewRound();
        } else {
          setGameFinished(true);
        }
      }, 2000);
    } else {
      setWrongCount(prev => prev + 1);
      
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();

      Tts.speak('Try again!');
      setTimeout(() => {
        setSelectedNumber(null);
        setIsCorrect(null);
      }, 1500);
    }
  };

  const finalizeGame = async () => {
    if (!child?.id) return;
    const duration = Math.floor((Date.now() - gameStartTimeRef.current) / 1000);
    const totalAttempts = MAX_ROUNDS + wrongCount;
    const successRate = Math.round((MAX_ROUNDS / (totalAttempts || 1)) * 100);

    // try {
    //   await sendGameResult({
    //     child_id: child.id,
    //     game_type: 'numbers-missing',
    //     level: 1,
    //     score: score,
    //     max_score: MAX_ROUNDS,
    //     duration_seconds: duration,
    //     wrong_count: wrongCount,
    //     success_rate: successRate,
    //     completed: true,
    //   });
    // } catch (err) { console.log(err); }

    handleGameCompletion();
  };

  useEffect(() => {
    if (gameFinished) finalizeGame();
  }, [gameFinished]);

  const handleGameCompletion = () => {
    const gameNav = createGameCompletionHandler({
      navigation, child, gameSequence, currentGameIndex, categoryTitle,
      resetGame: () => {
        setScore(0); setWrongCount(0); setCurrentRound(1);
        setGameFinished(false); gameStartTimeRef.current = Date.now();
        startNewRound();
      },
    });
    gameNav.showCompletionMessage(score, MAX_ROUNDS, '🎉 Great Job!');
  };

  if (sequence.length === 0 || missingIndex === -1) return null;

  const allNumbers = Array.from({ length: 10 }, (_, i) => i + 1);

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Missing Numbers</Text>
          <View style={styles.scoreBox}><Text style={styles.scoreText}>⭐ {score}</Text></View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.progressBox}>
            <Text style={styles.progressText}>Round {currentRound} / {MAX_ROUNDS}</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${(currentRound / MAX_ROUNDS) * 100}%` }]} />
            </View>
          </View>

          <Animated.View style={[styles.sequenceContainer, { transform: [{ translateX: shakeAnim }] }]}>
            {sequence.map((num, index) => (
              <View key={index} style={[styles.numberBox, index === missingIndex && styles.missingBox]}>
                <Text style={styles.numberText}>
                  {index === missingIndex ? (selectedNumber ?? '?') : num}
                </Text>
              </View>
            ))}
          </Animated.View>

          <View style={styles.optionsContainer}>
            {allNumbers.map((num) => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.optionBtn,
                  selectedNumber === num && (isCorrect ? styles.correctBtn : styles.wrongBtn)
                ]}
                onPress={() => handleNumberPress(num)}
                disabled={selectedNumber !== null}
              >
                <Text style={styles.optionText}>{num}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, alignItems: 'center', backgroundColor: '#fff', elevation: 3 },
  backText: { color: '#FF6B9A', fontWeight: 'bold', fontSize: 16 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  scoreBox: { backgroundColor: '#FF6B9A', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20 },
  scoreText: { color: '#fff', fontWeight: 'bold' },
  scrollContent: { padding: 16, alignItems: 'center' },
  progressBox: { width: '100%', padding: 15, backgroundColor: '#fff', borderRadius: 15, marginBottom: 30, elevation: 2 },
  progressText: { textAlign: 'center', fontWeight: 'bold', color: '#666', marginBottom: 5 },
  progressBar: { height: 8, backgroundColor: '#eee', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#4ECDC4' },
  sequenceContainer: { flexDirection: 'row', gap: 10, marginBottom: 40 },
  numberBox: { width: 60, height: 80, borderRadius: 15, justifyContent: 'center', alignItems: 'center', backgroundColor: '#4ECDC4', elevation: 3 },
  missingBox: { backgroundColor: '#FFD43B' },
  numberText: { fontSize: 36, fontWeight: 'bold', color: '#fff' },
  optionsContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  optionBtn: { width: 60, height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', elevation: 3, borderWidth: 2, borderColor: '#eee' },
  optionText: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  correctBtn: { borderColor: '#4CAF50', backgroundColor: '#E8F5E9' },
  wrongBtn: { borderColor: '#FFB3BA', backgroundColor: '#FFF0F0' },
});