/* eslint-disable react-hooks/exhaustive-deps */
import { ScrollView } from 'react-native';
import React from 'react';
import { useState, useEffect, useRef, useMemo } from 'react';
import { ToastAndroid, View, Text, Pressable } from 'react-native';
import { FontAwesome5 } from '@react-native-vector-icons/fontawesome5';
import { Food } from '../components/Food';
import styles from '../styles/styles';
import nutritionStyles from '../styles/nutrition';
import {
  FoodItem,
  Meal,
  NutritionDay,
  MainTabParamList,
  RootStackParamList,
  AddFoodPage,
} from '../types';
import Nutrients from '../components/Nutrients';
import { useAppTheme } from '../context/ThemeContext';
import { themes } from '../styles/colors';
import {
  emptyNutritionDay,
  loadNutrition,
  saveNutrition,
} from '../storage/foodRepository';
import { calculateMacroTotals } from '../domain/nutrition';
import { CompositeScreenProps } from '@react-navigation/core';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type NutritionProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Nutrition'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function Nutrition({
  route,
  navigation,
}: NutritionProps): React.JSX.Element {
  const { theme } = useAppTheme();
  const [dayReady, setDayReady] = useState(false);
  const [goalsReloadKey, setGoalsReloadKey] = useState(0);
  const [food, setFood] = useState(emptyNutritionDay);
  const totals = useMemo(() => calculateMacroTotals(food), [food]);
  const loadVersion = useRef(0);
  const changingDate = useRef(false);
  const removingFood = useRef(false);
  const [date, setDate] = useState<string>(
    route.params?.date || new Date().toDateString(),
  );
  useEffect(() => {
    const reload = () => load(date);
    reload();
    const unsubscribe = navigation.addListener?.('focus', () => {
      reload();
      setGoalsReloadKey(current => current + 1);
    });
    return () => {
      loadVersion.current += 1;
      unsubscribe?.();
    };
  }, [navigation, date]);

  async function load(date: string) {
    const version = ++loadVersion.current;
    setDayReady(false);
    try {
      const loaded = await loadNutrition(date);
      if (version !== loadVersion.current) return;
      setFood(loaded);
      setDayReady(true);
    } catch (error) {
      if (version === loadVersion.current) setDayReady(false);
      console.error(`Failed to load nutrition for ${date}`, error);
    }
  }

  async function changeDate(value: number) {
    if (!dayReady || changingDate.current) return;
    changingDate.current = true;
    const version = ++loadVersion.current;
    try {
      let newDate = new Date(date);
      newDate.setDate(newDate.getDate() + value);
      const newDateString = newDate.toDateString();
      const newFood = await loadNutrition(newDateString);
      if (version !== loadVersion.current) return;
      setFood(newFood);
      setDate(newDateString);
      setDayReady(true);
    } catch (error) {
      console.error(`Failed to load nutrition for the next date`, error);
    } finally {
      changingDate.current = false;
    }
  }

  /**
   * Removes a specific item from a given section of the food object.
   *
   * @param {object} item - The item to be removed from the section.
   * @param {string} section - The section from which the item is to be removed.
   */
  async function removeFood(item: FoodItem, section: Meal) {
    if (!dayReady || removingFood.current || changingDate.current) return;
    removingFood.current = true;
    let meal = food[section];
    meal = meal?.filter((cur: FoodItem) => item.UUID !== cur.UUID);
    let cur: NutritionDay = {
      Breakfast: [...food.Breakfast],
      Lunch: [...food.Lunch],
      Dinner: [...food.Dinner],
      Snacks: [...food.Snacks],
    };
    cur[`${section}`] = [...meal];
    try {
      await saveNutrition(date, cur);
      setFood(cur);
    } catch (error) {
      console.error(`Failed to save nutrition for ${date}`, error);
    } finally {
      removingFood.current = false;
    }
  }

  /**
   * Calculates the total number of calories based on the given protein, carbs, and fat values.
   *
   * @return {number} The total number of calories.
   */
  function getCalCount() {
    let count = 0;
    count += totals.protein * 4;
    count += totals.carbs * 4;
    count += totals.fat * 9;
    return count.toFixed(2);
  }

  /**
   * Opens the edit page for a specific food item.
   *
   * @param {Object} food - The food item to be edited.
   * @param {string} meal - The meal category of the food item.
   */
  function openEdit(food: FoodItem, meal: string) {
    navigation.navigate('AddFood', {
      page: 'edit' as AddFoodPage,
      food: { ...food },
      meal: meal as Meal,
      isNew: false,
      date: date,
      isCustom: false,
    });
  }

  return (
    <View
      style={[
        nutritionStyles.screen,
        { backgroundColor: themes[theme].background },
      ]}
    >
      <ScrollView contentContainerStyle={nutritionStyles.content}>
        <Text style={nutritionStyles.title}>Nutrition</Text>
        <View style={nutritionStyles.dateNavigation}>
          <Pressable
            testID="Previous Day"
            accessibilityRole="button"
            accessibilityLabel="Previous day"
            style={nutritionStyles.dateButton}
            onPress={() => changeDate(-1)}
          >
            <FontAwesome5
              name="chevron-left"
              size={17}
              iconStyle="solid"
              color={styles.colors.text}
            />
          </Pressable>
          <Text style={nutritionStyles.dateText}>{date}</Text>
          <Pressable
            testID="Next Day"
            accessibilityRole="button"
            accessibilityLabel="Next day"
            style={nutritionStyles.dateButton}
            onPress={() => changeDate(1)}
          >
            <FontAwesome5
              name="chevron-right"
              size={17}
              iconStyle="solid"
              color={styles.colors.text}
            />
          </Pressable>
        </View>
        <View style={nutritionStyles.summary}>
          <Nutrients
            Protein={totals.protein}
            Fat={totals.fat}
            Carbs={totals.carbs}
            reloadKey={goalsReloadKey}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              ToastAndroid.show(
                'Calories: ' + getCalCount(),
                ToastAndroid.SHORT,
              )
            }
            style={nutritionStyles.caloriesButton}
          >
            <Text style={nutritionStyles.caloriesText}>Show Calories</Text>
          </Pressable>
        </View>
        {food &&
          Object.keys(food).map((meal, i) => {
            const info: FoodItem[] = food[meal as Meal];
            return (
              <Food
                meal={meal as Meal}
                foods={[...info]}
                key={i}
                remove={removeFood}
                edit={openEdit}
              />
            );
          })}
      </ScrollView>
      <Pressable
        testID="Add Food"
        accessibilityRole="button"
        accessibilityLabel="Add food"
        style={nutritionStyles.fab}
        onPress={() =>
          navigation.navigate('AddFood', {
            page: 'search' as AddFoodPage,
            isNew: true,
            date,
            isCustom: false,
            food: {},
          })
        }
      >
        <FontAwesome5
          name="plus"
          iconStyle="solid"
          color={styles.colors.background}
          size={22}
        />
      </Pressable>
    </View>
  );
}
