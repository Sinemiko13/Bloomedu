import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, SafeAreaView, ScrollView } from 'react-native';
import Tts from 'react-native-tts';
import { useRoute } from '@react-navigation/native';
import { createGameCompletionHandler } from '../../utils/gameNavigation';
import { sendGameResult } from '../../config/api';
import gameData from './gameData';

const { width } = Dimensions.get('window');

const MAX_ROUNDS = 10;

export default function GenericMatchingGame({ navigation }: any) {
  const route = useRoute();
  const { child, gameSequence, currentGameIndex, categoryTitle, categoryKey }: any = route.params || {};

  const [currentItems, setCurrentItems] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [targetItem, setTargetItem] = useState<any | null>(null);
  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [gameFinished, setGameFinished] = useState(false);

  const gameStartTimeRef = useRef<number>(Date.now());
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const categoryData = categoryKey ? gameData[categoryKey] : null;
  const items = categoryData?.items || [];

  useEffect(() => {
    if (items.length === 0) {
      console.error('No items found for category:', categoryKey);
      return;
    }

    Tts.setDefaultLanguage('en-US').catch(() => {});
    Tts.setDefaultRate(0.35);
    startNewRound();

    return () => {
      Tts.stop();
    };
  }, [categoryKey]);

  const startNewRound = () => {
    if (items.length === 0) return;

    const shuffled = [...items].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 4);
    const target = selected[Math.floor(Math.random() * selected.length)];

    setCurrentItems(selected);
    setTargetItem(target);
    setSelectedItem(null);

    setTimeout(() => {
      Tts.speak(`Find the ${target.name}`);
    }, 600);
  };

  const handleItemPress = (item: any) => {
    if (selectedItem !== null || !targetItem) return;

    setSelectedItem(item);
    const correct = item.id === targetItem.id;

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
        setSelectedItem(null);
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
    //     game_type: `generic-${categoryKey?.toLowerCase()}`,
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

  if (items.length === 0 || !targetItem) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={styles.errorText}>Loading game data...</Text>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{categoryKey || 'Matching Game'}</Text>
          <View style={styles.scoreBox}><Text style={styles.scoreText}>⭐ {score}</Text></View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.progressBox}>
            <Text style={styles.progressText}>Round {currentRound} / {MAX_ROUNDS}</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${(currentRound / MAX_ROUNDS) * 100}%` }]} />
            </View>
          </View>

          {targetItem && (
            <View style={styles.targetContainer}>
              <Text style={styles.targetEmoji}>{targetItem.emoji}</Text>
              <Text style={styles.targetText}>Find the {targetItem.name}</Text>
            </View>
          )}

          <Animated.View style={[styles.itemsContainer, { transform: [{ translateX: shakeAnim }] }]}>
            {currentItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.itemCard,
                  selectedItem?.id === item.id && (item.id === targetItem?.id ? styles.correctCard : styles.wrongCard)
                ]}
                onPress={() => handleItemPress(item)}
                disabled={selectedItem !== null}
              >
                <Text style={styles.itemEmoji}>{item.emoji}</Text>
                <Text style={styles.itemName}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </Animated.View>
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
  targetContainer: { alignItems: 'center', marginBottom: 40, padding: 20, backgroundColor: '#fff', borderRadius: 20, elevation: 3 },
  targetEmoji: { fontSize: 80, marginBottom: 10 },
  targetText: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  itemsContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 15, width: '100%' },
  itemCard: { width: width * 0.4, height: 120, borderRadius: 15, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', elevation: 3, borderWidth: 2, borderColor: '#eee' },
  itemEmoji: { fontSize: 50, marginBottom: 8 },
  itemName: { fontSize: 16, fontWeight: '600', color: '#333' },
  correctCard: { borderColor: '#4CAF50', backgroundColor: '#E8F5E9' },
  wrongCard: { borderColor: '#FFB3BA', backgroundColor: '#FFF0F0' },
  errorText: { fontSize: 18, color: '#666' },
});