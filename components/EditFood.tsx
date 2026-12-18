/* eslint-disable react-hooks/exhaustive-deps */
import {
  Button,
  Input,
  Select,
  ChevronDownIcon,
  HStack,
  InputField,
  VStack,
  SelectIcon,
  SelectBackdrop,
  SelectItem,
  SelectContent,
  SelectPortal,
  SelectDragIndicator,
  SelectDragIndicatorWrapper,
  SelectTrigger,
  SelectInput,
} from '@gluestack-ui/themed';
import uuid from 'uuid-random';
import React from 'react';
import { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import FontAwesome5 from '@react-native-vector-icons/fontawesome5';
import { convertCustomFood } from '../utils';
import { loadCustomFoods, saveCustomFoods } from '../storage/foodRepository';
import { FoodItem, Meal } from '../types';
import styles from '../styles/styles';
import editFoodStyles from '../styles/editFood';

interface EditFoodProps {
  food: FoodItem;
  isNew: boolean;
  isCustom: boolean;
  meal: Meal;
  add: (food: FoodItem, meal: Meal) => Promise<void>;
  edit: (food: FoodItem, meal: Meal) => Promise<void>;
  editCustom: (food: FoodItem) => Promise<void>;
}

export function EditFood(props: EditFoodProps): React.JSX.Element {
  const [servings, setServings] = useState({
    servingSize: props.food.servingSize || 0,
    servings: props.food.servings || '1',
    servingSizeUnit: props.food.servingSizeUnit || 'g',
  });
  const [descriptors, setDescriptors] = useState({
    brandName: props.food.brandName || '',
    description: props.food.description || '',
    additionalDescriptions: props.food.additionalDescriptions || '',
    category: props.food.category || '',
  });
  const [nutrients, setNutrients] = useState<{ [key: string]: number }>({
    protein: 0,
    carbs: 0,
    fat: 0,
    sodium: 0,
    cholesterol: 0,
    fiber: 0,
    sugar: 0,
    saturatedFat: 0,
  });
  const [meal, setMeal] = useState<Meal>(props.meal || 'Breakfast');
  const [dropdown, setDropdown] = useState(false);
  const [saveError, setSaveError] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (dropdown) scrollRef.current?.scrollToEnd({ animated: true });
  }, [dropdown]);

  useEffect(() => {
    var cur = { ...nutrients };
    props.food.foodNutrients?.map((nutrient: Nutrient, _: number) => {
      switch (nutrient.nutrientName) {
        case 'Protein':
          cur.protein = Number(nutrient.value);
          break;
        case 'Carbohydrate, by difference':
          cur.carbs = Number(nutrient.value);
          break;
        case 'Total lipid (fat)':
          cur.fat = Number(nutrient.value);
          break;
        case 'Sugars, total including NLEA':
        case 'Total Sugars':
          cur.sugar = Number(nutrient.value);
          break;
        case 'Fiber, total dietary':
          cur.fiber = Number(nutrient.value);
          break;
        case 'Sodium, Na':
          cur.sodium = Number(nutrient.value);
          break;
        case 'Cholesterol':
          cur.cholesterol = Number(nutrient.value);
          break;
        case 'Fatty acids, total saturated':
          cur.saturatedFat = Number(nutrient.value);
          break;
        default:
          break;
      }
    });
    setNutrients({ ...cur });
  }, [props.food]);

  /**
   * Adds or edits food item with current input
   */
  async function addFood() {
    let newFood = {
      ...props.food,
      foodNutrients: props.food.foodNutrients?.map(nutrient => ({
        ...nutrient,
      })),
    };
    newFood.servingSize = servings.servingSize;
    newFood.servingSizeUnit = servings.servingSizeUnit;
    newFood.servings = servings.servings.toString();
    newFood.brandName = descriptors.brandName;
    newFood.description = descriptors.description;
    newFood.additionalDescriptions = descriptors.additionalDescriptions;
    newFood.category = descriptors.category;
    newFood.foodNutrients?.map((nutrient: Nutrient, _: number) => {
      switch (nutrient.nutrientName) {
        case 'Protein':
          console.log('Protein: ', nutrients.protein);
          nutrient.value = nutrients.protein;
          break;
        case 'Carbohydrate, by difference':
          console.log('Carbohydrate, by difference: ', nutrients.carbs);
          nutrient.value = nutrients.carbs;
          break;
        case 'Total lipid (fat)':
          console.log('Total lipid (fat): ', nutrients.fat);
          nutrient.value = nutrients.fat;
          break;
        case 'Sugars, total including NLEA':
          console.log('Sugars, total including NLEA: ', nutrients.sugar);
          nutrient.value = nutrients.sugar;
          break;
        case 'Fiber, total dietary':
          console.log('Fiber, total dietary: ', nutrients.fiber);
          nutrient.value = nutrients.fiber;
          break;
        case 'Sodium, Na':
          nutrient.value = nutrients.sodium;
          break;
        case 'Cholesterol':
          nutrient.value = nutrients.cholesterol;
          break;
        case 'Fatty acids, total saturated':
          nutrient.value = nutrients.saturatedFat;
          break;
        default:
          break;
      }
    });
    console.log(props.isNew ? 'New' : 'Edit');
    console.log(props.isCustom ? 'Custom' : 'Normal');
    if (props.isNew) {
      if (props.isCustom && !props.food.UUID) {
        let custom = convertCustomFood({
          ...nutrients,
          ...descriptors,
          ...servings,
        });
        newFood = custom;
        console.log('Converted' + JSON.stringify(newFood));
        await createCustom(newFood);
      }
      await props.add({ ...newFood }, meal);
    } else {
      if (props.isCustom) {
        await props.editCustom({ ...newFood });
        return;
      }
      await props.edit({ ...newFood }, meal);
    }
  }

  /**
   * Creates a custom food
   *
   * @param {object} newFood - new food to create
   */
  async function createCustom(newFood: FoodItem) {
    newFood.UUID = uuid();
    console.log('Create');
    console.log(newFood);
    const current = await loadCustomFoods();
    await saveCustomFoods([...current, newFood]);
  }

  /**
   * Renders a provided nutrient
   *
   * @param {object} nutrient - nutrient to display
   */
  function displayNutrient(nutrient: Nutrient) {
    return (
      <HStack alignItems={'center'} style={editFoodStyles.nutrientEditor}>
        <Text style={styles.typography.whiteText}>{nutrient}: </Text>
        <VStack alignItems="center" pl={2} pr={2}>
          <FontAwesome5
            name="caret-up"
            size={20}
            iconStyle="solid"
            color={styles.colors.white}
            onPress={() => {
              let cur: { [key: string]: number } = { ...nutrients };
              cur[nutrient.toLowerCase()] += 1;
              setNutrients({ ...cur });
            }}
          />
          <HStack>
            <Input width={55} style={styles.field}>
              <InputField
                color={styles.colors.white}
                keyboardType={'numeric'}
                value={nutrients[nutrient.toLowerCase()].toString()}
                onChangeText={(text: string) => {
                  let cur: { [key: string]: number } = { ...nutrients };
                  cur[nutrient.toLowerCase()] =
                    Number(parseFloat(text).toPrecision(4)) || 0;
                  setNutrients({ ...cur });
                }}
              />
            </Input>
          </HStack>
          <FontAwesome5
            name="caret-down"
            size={20}
            iconStyle="solid"
            color={styles.colors.white}
            onPress={() => {
              let cur: { [key: string]: number } = { ...nutrients };
              cur[nutrient.toLowerCase()] -= 1;
              setNutrients({ ...cur });
            }}
          />
        </VStack>
        <Text
          style={[
            { fontSize: 15, alignSelf: 'center' },
            styles.typography.whiteText,
          ]}
        >
          g
        </Text>
      </HStack>
    );
  }

  const displayAdditionalNutrients = (nutrient: string, unit: string) => {
    let title = nutrient.charAt(0).toUpperCase() + nutrient.slice(1);
    if (title.includes('Sugar')) title = 'Total Sugars';
    return (
      <View style={editFoodStyles.additionalRow}>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              { textAlignVertical: 'center' },
              styles.typography.whiteText,
            ]}
          >
            {title}
          </Text>
        </View>
        <View
          style={{
            width: '30%',
            justifyContent: 'flex-end',
            marginLeft: 5,
            marginRight: 5,
          }}
        >
          <Input justifyContent="flex-end" style={styles.field}>
            <InputField
              w={'30%'}
              keyboardType="number-pad"
              color={styles.colors.white}
              value={nutrients[nutrient]?.toString()}
              onChangeText={txt =>
                setNutrients({ ...nutrients, [nutrient]: Number(txt) || 0 })
              }
            />
          </Input>
        </View>
        <Text
          style={[
            { marginLeft: 5, marginRight: 5, fontSize: 15 },
            styles.typography.whiteText,
          ]}
        >
          {unit}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={editFoodStyles.content}
      >
        <VStack style={[editFoodStyles.section, { marginBottom: 14 }]}>
          <Text style={[styles.fieldLabel, styles.typography.whiteText]}>
            Brand Name
          </Text>
          <Input style={styles.field}>
            <InputField
              color={styles.colors.white}
              value={descriptors.brandName}
              onChangeText={text =>
                setDescriptors({ ...descriptors, brandName: text })
              }
            />
          </Input>
          <Text style={[styles.fieldLabel, styles.typography.whiteText]}>
            Description
          </Text>
          <Input style={styles.field}>
            <InputField
              color={styles.colors.white}
              value={descriptors.description}
              onChangeText={text =>
                setDescriptors({ ...descriptors, description: text })
              }
            />
          </Input>
          <Text style={[styles.fieldLabel, styles.typography.whiteText]}>
            Additional Description
          </Text>
          <Input style={styles.field}>
            <InputField
              color={styles.colors.white}
              value={descriptors.additionalDescriptions}
              onChangeText={text =>
                setDescriptors({ ...descriptors, additionalDescriptions: text })
              }
            />
          </Input>
          <Text style={[styles.fieldLabel, styles.typography.whiteText]}>
            Category
          </Text>
          <Input style={styles.field}>
            <InputField
              color={styles.colors.white}
              value={descriptors.category}
              onChangeText={text =>
                setDescriptors({ ...descriptors, category: text })
              }
            />
          </Input>
          <Text style={[styles.fieldLabel, styles.typography.whiteText]}>
            Meal
          </Text>
          <Select
            selectedValue={meal}
            defaultValue="Breakfast"
            onValueChange={itemValue => setMeal(itemValue as Meal)}
          >
            <SelectTrigger variant="outline" style={editFoodStyles.select}>
              <SelectInput style={{ color: styles.colors.white }} />
              <SelectIcon>
                <ChevronDownIcon size={'sm'} color={styles.colors.white} />
              </SelectIcon>
            </SelectTrigger>
            <SelectPortal>
              <SelectBackdrop />
              <SelectContent>
                <SelectDragIndicatorWrapper>
                  <SelectDragIndicator />
                </SelectDragIndicatorWrapper>
                <SelectItem label="Breakfast" value="Breakfast" />
                <SelectItem label="Lunch" value="Lunch" />
                <SelectItem label="Dinner" value="Dinner" />
                <SelectItem label="Snacks" value="Snacks" />
              </SelectContent>
            </SelectPortal>
          </Select>
          <Text style={[styles.fieldLabel, styles.typography.whiteText]}>
            Serving Size
          </Text>
          <HStack style={editFoodStyles.servingRow}>
            <Input width={60} style={styles.field}>
              <InputField
                color={styles.colors.white}
                value={servings.servingSize.toString()}
                onChangeText={text =>
                  setServings({ ...servings, servingSize: Number(text) || 0 })
                }
              />
            </Input>
            <Select
              w={100}
              h={10}
              selectedValue={servings.servingSizeUnit}
              onValueChange={itemValue =>
                setServings({ ...servings, servingSizeUnit: itemValue })
              }
            >
              <SelectTrigger
                variant="outline"
                style={{ ...editFoodStyles.select, width: 70 }}
              >
                <SelectInput style={{ color: styles.colors.white }} />
                <SelectIcon>
                  <ChevronDownIcon size={'sm'} color={styles.colors.white} />
                </SelectIcon>
              </SelectTrigger>
              <SelectPortal>
                <SelectBackdrop />
                <SelectContent>
                  <SelectDragIndicatorWrapper>
                    <SelectDragIndicator />
                  </SelectDragIndicatorWrapper>
                  <Select.Item label="g" value="g" />
                  <Select.Item label="ml" value="ml" />
                  <Select.Item label="lbs" value="lbs" />
                  <Select.Item label="oz" value="oz" />
                </SelectContent>
              </SelectPortal>
            </Select>
          </HStack>
          <Text style={styles.typography.whiteText}>Number of servings</Text>
          <Input h={'10%'} style={styles.field}>
            <InputField
              color={styles.colors.white}
              value={servings.servings.toString()}
              onChangeText={text =>
                setServings({ ...servings, servings: text || '0' })
              }
            />
          </Input>
        </VStack>
        <HStack justifyContent="space-evenly" style={editFoodStyles.nutrients}>
          {displayNutrient('Protein')}
          {displayNutrient('Fat')}
          {displayNutrient('Carbs')}
        </HStack>
        <VStack style={{ marginBottom: 20 }}>
          <Pressable
            onPress={() => {
              setDropdown(!dropdown);
            }}
          >
            <HStack style={editFoodStyles.additionalToggle}>
              <Text style={styles.typography.whiteText}>
                Additional Nutrients
              </Text>
              <FontAwesome5 name="caret-down" iconStyle="solid" size={20} />
            </HStack>
          </Pressable>
          {dropdown && (
            <View style={editFoodStyles.additionalList}>
              {displayAdditionalNutrients('saturatedFat', 'g')}
              {displayAdditionalNutrients('cholesterol', 'mg')}
              {displayAdditionalNutrients('sodium', 'mg')}
              {displayAdditionalNutrients('fiber', 'g')}
              {displayAdditionalNutrients('sugar', 'g')}
            </View>
          )}
          {!!saveError && (
            <Text style={editFoodStyles.saveError}>{saveError}</Text>
          )}
          <Button
            style={editFoodStyles.saveButton}
            onPress={async () => {
              try {
                await addFood();
                setSaveError('');
              } catch (error) {
                console.error('Failed to save food', error);
                setSaveError('Could not save. Please try again.');
              }
            }}
            variant="link"
            testID="SaveButton"
          >
            <Text style={styles.buttonText}>
              {props.isNew ? 'Add' : 'Apply'}
            </Text>
          </Button>
        </VStack>
      </ScrollView>
    </View>
  );
}
