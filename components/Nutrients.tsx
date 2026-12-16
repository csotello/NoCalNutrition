import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import styles from '../styles/styles';
import {
  DEFAULT_NUTRIENT_GOALS,
  loadNutrientGoals,
  type NutrientGoals,
} from '../storage/foodRepository';

type NutrientName = 'Protein' | 'Fat' | 'Carbs';

interface NutrientProps extends Record<NutrientName, number> {
  reloadKey?: number;
}

export function Nutrients(props: NutrientProps) {
  const nutrientColors: Record<NutrientName, string> = {
    Protein: styles.colors.protein,
    Fat: styles.colors.fat,
    Carbs: styles.colors.carbs,
  };
  const [goals, setGoals] = useState<NutrientGoals>(DEFAULT_NUTRIENT_GOALS);

  useEffect(() => {
    let active = true;
    loadNutrientGoals()
      .then(savedGoals => {
        if (active) setGoals(savedGoals);
      })
      .catch(error => {
        console.error('Failed to load nutrient goals', error);
        if (active) setGoals(DEFAULT_NUTRIENT_GOALS);
      });

    return () => {
      active = false;
    };
  }, [props.reloadKey]);

  function nutrient(name: NutrientName) {
    const goal = Number(goals[name]);
    const current = Number(props[name]) || 0;
    const progress = goal > 0 ? Math.min((current / goal) * 100, 100) : 0;
    const color = nutrientColors[name];
    return (
      <View style={styles.nutrientRow} key={name}>
        <Text style={styles.nutrientLabel}>
          {name}  {current} / {goals[name]}
        </Text>
        <View
          style={styles.nutrientTrack}
          accessible
          accessibilityLabel={`${name}: ${current} grams of ${goals[name]} gram goal`}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: progress }}
        >
          <View
            style={{ width: `${progress}%`, height: '100%', backgroundColor: color }}
          />
        </View>
      </View>
    );
  }

  return (
    <View>
      {nutrient('Protein')}
      {nutrient('Fat')}
      {nutrient('Carbs')}
    </View>
  );
}

export default Nutrients;
