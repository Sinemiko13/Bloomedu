import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, SafeAreaView, PanResponder, TouchableOpacity } from 'react-native';
import Tts from 'react-native-tts';
import { useRoute } from '@react-navigation/native';
import { createGameCompletionHandler } from '../../../../utils/gameNavigation';
import { sendGameResult } from '../../../../config/api';

const { width } = Dimensions.get('window');

// Organize edilecek nesneler
const ORGANIZABLE_ITEMS = [
  // Kırmızı nesneler
  { id: 'red1', color: 'red', colorName: 'RED', colorCode: '#FF6B6B', emoji: '👕', name: 'Red Shirt' },
  { id: 'red2', color: 'red', colorName: 'RED', colorCode: '#FF6B6B', emoji: '🚗', name: 'Red Car' },
  { id: 'red3', color: 'red', colorName: 'RED', colorCode: '#FF6B6B', emoji: '🍎', name: 'Red Apple' },
  { id: 'red4', color: 'red', colorName: 'RED', colorCode: '#FF6B6B', emoji: '📚', name: 'Red Book' },
  
  // Mavi nesneler
  { id: 'blue1', color: 'blue', colorName: 'BLUE', colorCode: '#4DABF7', emoji: '👔', name: 'Blue Shirt' },
  { id: 'blue2', color: 'blue', colorName: 'BLUE', colorCode: '#4DABF7', emoji: '🚙', name: 'Blue Car' },
  { id: 'blue3', color: 'blue', colorName: 'BLUE', colorCode: '#4DABF7', emoji: '📘', name: 'Blue Book' },
  { id: 'blue4', color: 'blue', colorName: 'BLUE', colorCode: '#4DABF7', emoji: '🧢', name: 'Blue Cap' },
  
  // Sarı nesneler
  { id: 'yellow1', color: 'yellow', colorName: 'YELLOW', colorCode: '#FFD43B', emoji: '🍌', name: 'Banana' },
  { id: 'yellow2', color: 'yellow', colorName: 'YELLOW', colorCode: '#FFD43B', emoji: '🌼', name: 'Yellow Flower' },
  { id: 'yellow3', color: 'yellow', colorName: 'YELLOW', colorCode: '#FFD43B', emoji: '⭐', name: 'Star' },
  { id: 'yellow4', color: 'yellow', colorName: 'YELLOW', colorCode: '#FFD43B', emoji: '🧸', name: 'Yellow Bear' },
  
  // Yeşil nesneler
  { id: 'green1', color: 'green', colorName: 'GREEN', colorCode: '#51CF66', emoji: '🥦', name: 'Broccoli' },
  { id: 'green2', color: 'green', colorName: 'GREEN', colorCode: '#51CF66', emoji: '🪴', name: 'Plant' },
  { id: 'green3', color: 'green', colorName: 'GREEN', colorCode: '#51CF66', emoji: '📗', name: 'Green Book' },
  { id: 'green4', color: 'green', colorName: 'GREEN', colorCode: '#51CF66', emoji: '🍏', name: 'Green Apple' },
];

const BOX_COLORS = [
  { id: 'red', name: 'RED', code: '#FF6B6B' },
  { id: 'blue', name: 'BLUE', code: '#4DABF7' },
  { id: 'yellow', name: 'YELLOW', code: '#FFD43B' },
  { id: 'green', name: 'GREEN', code: '#51CF66' },
];

const ITEMS_PER_ROUND = 8;
const MAX_ROUNDS = 5;

const HomeOrganizerLevel3 = ({ navigation }: any) => {
  const route = useRoute();
  const { child, gameSequence, currentGameIndex, categoryTitle }: any = route.params || {};

  const [availableItems, setAvailableItems] = useState<any[]>([]);
  const [organizedItems, setOrganizedItems] = useState<Record<string, string[]>>({
    red: [],
    blue: [],
    yellow: [],
    green: [],
  });
  const [currentRound, setCurrentRound] = useState(1);
  const [gameFinished, setGameFinished] = useState(false);

  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const gameStartTimeRef = useRef<number>(Date.now());

  const boxLayouts = useRef<Record<string, { x: number; y: number; width: number; height: number }>>({});
  const boxScaleAnims = useRef<Record<string, Animated.Value>>({
    red: new Animated.Value(1),
    blue: new Animated.Value(1),
    yellow: new Animated.Value(1),
    green: new Animated.Value(1),
  }).current;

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
    // Her renkten 2 nesne seç
    const shuffled = [...ORGANIZABLE_ITEMS].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, ITEMS_PER_ROUND);
    setAvailableItems(selected);
    setOrganizedItems({ red: [], blue: [], yellow: [], green: [] });

    setTimeout(() => {
      Tts.speak('Organize items by color. Put each item in the matching color box.');
    }, 500);
  };

  const checkRoundComplete = () => {
    const totalOrganized = Object.values(organizedItems).reduce((sum, arr) => sum + arr.length, 0);
    
    if (totalOrganized === availableItems.length) {
      // Tüm nesneler organize edildi - doğruluk kontrolü
      let allCorrect = true;
      Object.entries(organizedItems).forEach(([boxColor, itemIds]) => {
        itemIds.forEach(itemId => {
          const item = ORGANIZABLE_ITEMS.find(i => i.id === itemId);
          if (item && item.color !== boxColor) {
            allCorrect = false;
          }
        });
      });

      if (allCorrect) {
        setScore(s => s + 1);
        Tts.speak('Perfect! All items are organized correctly.');

        // Başarı animasyonu
        Object.values(boxScaleAnims).forEach(anim => {
          Animated.sequence([
            Animated.spring(anim, { toValue: 1.2, useNativeDriver: true }),
            Animated.spring(anim, { toValue: 1, useNativeDriver: true }),
          ]).start();
        });

        setTimeout(() => {
          if (currentRound >= MAX_ROUNDS) {
            finalizeGame();
          } else {
            setCurrentRound(r => r + 1);
            startNewRound();
          }
        }, 2000);
      } else {
        setWrongCount(w => w + 1);
        Tts.speak('Some items are in wrong boxes. Try again!');
        // Yanlış yerleştirilenleri geri al
        const corrected = { red: [], blue: [], yellow: [], green: [] };
        Object.entries(organizedItems).forEach(([boxColor, itemIds]) => {
          itemIds.forEach(itemId => {
            const item = ORGANIZABLE_ITEMS.find(i => i.id === itemId);
            if (item && item.color === boxColor) {
              corrected[boxColor as keyof typeof corrected].push(itemId);
            }
          });
        });
        setOrganizedItems(corrected);
        // Yanlış yerleştirilenleri tekrar availableItems'a ekle
        const misplacedIds = Object.values(organizedItems).flat().filter(id => {
          const item = ORGANIZABLE_ITEMS.find(i => i.id === id);
          const boxColor = Object.entries(organizedItems).find(([, ids]) => ids.includes(id))?.[0];
          return item && item.color !== boxColor;
        });
        setAvailableItems(prev => [...prev, ...misplacedIds.map(id => ORGANIZABLE_ITEMS.find(i => i.id === id)).filter(Boolean) as any[]]);
      }
    }
  };

  useEffect(() => {
    checkRoundComplete();
  }, [organizedItems]);

  const handleItemDrop = (itemId: string, boxColor: string) => {
    const item = ORGANIZABLE_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    if (item.color === boxColor) {
      // Doğru kutu!
      setOrganizedItems(prev => ({
        ...prev,
        [boxColor]: [...prev[boxColor as keyof typeof prev], itemId],
      }));
      setAvailableItems(prev => prev.filter(i => i.id !== itemId));
      
      Animated.sequence([
        Animated.spring(boxScaleAnims[boxColor], { toValue: 1.15, useNativeDriver: true }),
        Animated.spring(boxScaleAnims[boxColor], { toValue: 1, useNativeDriver: true }),
      ]).start();

      Tts.speak(`Good! ${item.colorName} item in ${item.colorName} box.`);
    } else {
      // Yanlış kutu
      setWrongCount(w => w + 1);
      Tts.speak('Wrong color box. Try again!');
      
      Animated.sequence([
        Animated.timing(boxScaleAnims[boxColor], { toValue: 0.95, duration: 100, useNativeDriver: true }),
        Animated.spring(boxScaleAnims[boxColor], { toValue: 1, useNativeDriver: true }),
      ]).start();
    }
  };

  const finalizeGame = async () => {
    if (!child?.id) return;

    const duration = Math.round((Date.now() - gameStartTimeRef.current) / 1000);

    try {
      await sendGameResult({
        childId: child.id,
        gameName: 'HomeOrganizerLevel3',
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

  const DraggableItem = ({ item }: { item: any }) => {
    const pan = useRef(new Animated.ValueXY()).current;
    const scale = useRef(new Animated.Value(1)).current;
    const isOrganized = !availableItems.find(i => i.id === item.id);

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isOrganized,
        onPanResponderGrant: () => {
          Animated.spring(scale, { toValue: 1.2, useNativeDriver: false }).start();
        },
        onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
        onPanResponderRelease: (e, gesture) => {
          const { moveX, moveY } = gesture;

          Animated.spring(scale, { toValue: 1, useNativeDriver: false }).start();

          // Hangi kutuya bırakıldı?
          let droppedInBox = false;
          Object.entries(boxLayouts.current).forEach(([boxColor, layout]) => {
            if (moveX > layout.x && moveX < layout.x + layout.width &&
                moveY > layout.y && moveY < layout.y + layout.height) {
              handleItemDrop(item.id, boxColor);
              droppedInBox = true;
            }
          });

          if (!droppedInBox) {
            Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
          } else {
            pan.setValue({ x: 0, y: 0 });
          }
        },
      })
    ).current;

    if (isOrganized) return null;

    const animatedStyle = {
      transform: [
        { translateX: pan.x },
        { translateY: pan.y },
        { scale: scale },
      ],
    };

    return (
      <Animated.View {...panResponder.panHandlers} style={[styles.itemCard, animatedStyle]}>
        <Text style={styles.itemEmoji}>{item.emoji}</Text>
      </Animated.View>
    );
  };

  if (gameFinished) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.finishContainer}>
          <Text style={styles.finishEmoji}>🏠✨</Text>
          <Text style={styles.finishText}>Perfect Organization!</Text>
          <Text style={styles.finishScore}>Score: {score}/{MAX_ROUNDS}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.roundText}>Round {currentRound}/{MAX_ROUNDS}</Text>
        <Text style={styles.instructionText}>Organize items by color</Text>
      </View>

      <View style={styles.gameArea}>
        {/* Nesneler alanı */}
        <View style={styles.itemsArea}>
          {availableItems.map((item) => (
            <DraggableItem key={item.id} item={item} />
          ))}
        </View>

        {/* Kutular */}
        <View style={styles.boxesArea}>
          {BOX_COLORS.map((box) => {
            const itemsInBox = organizedItems[box.id] || [];
            return (
              <View
                key={box.id}
                style={styles.boxContainer}
                onLayout={(e) => {
                  boxLayouts.current[box.id] = e.nativeEvent.layout;
                }}
              >
                <Text style={styles.boxLabel}>{box.name}</Text>
                <Animated.View
                  style={[
                    styles.colorBox,
                    { backgroundColor: box.code },
                    { transform: [{ scale: boxScaleAnims[box.id] }] },
                  ]}
                >
                  <View style={styles.boxContent}>
                    {itemsInBox.map((itemId) => {
                      const item = ORGANIZABLE_ITEMS.find(i => i.id === itemId);
                      return item ? (
                        <Text key={itemId} style={styles.boxItemEmoji}>{item.emoji}</Text>
                      ) : null;
                    })}
                  </View>
                </Animated.View>
              </View>
            );
          })}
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
    backgroundColor: '#51CF66',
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
  instructionText: {
    fontSize: 20,
    color: '#FFF',
    fontWeight: '700',
  },
  gameArea: {
    flex: 1,
    padding: 15,
  },
  itemsArea: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    paddingVertical: 15,
    marginBottom: 20,
    minHeight: 120,
  },
  itemCard: {
    width: 70,
    height: 70,
    borderRadius: 15,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  itemEmoji: {
    fontSize: 40,
  },
  boxesArea: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
  },
  boxContainer: {
    width: width * 0.42,
    alignItems: 'center',
    marginBottom: 20,
  },
  boxLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2D3748',
    marginBottom: 8,
  },
  colorBox: {
    width: '100%',
    minHeight: 140,
    borderRadius: 15,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  boxContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  boxItemEmoji: {
    fontSize: 32,
    margin: 4,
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
    color: '#51CF66',
    fontWeight: '600',
  },
});

export default HomeOrganizerLevel3;
