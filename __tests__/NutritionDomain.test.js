import {
  calculateMacroCalories,
  calculateMacroTotals,
} from '../domain/nutrition';
import { foodForEditing, mapNutrients, withEditedNutrients } from '../domain/food';

function emptyNutritionDay() {
  return { Breakfast: [], Lunch: [], Dinner: [], Snacks: [] };
}

it('aggregates macros across meals and applies each food serving count', () => {
  const nutrition = emptyNutritionDay();
  nutrition.Breakfast.push({
    servings: '2',
    foodNutrients: [
      { nutrientName: 'Protein', value: 3 },
      { nutrientName: 'Carbohydrate, by difference', value: 4 },
      { nutrientName: 'Total lipid (fat)', value: 1 },
    ],
  });
  nutrition.Lunch.push({
    servings: '0.5',
    foodNutrients: [
      { nutrientName: 'Protein', value: 2 },
      { nutrientName: 'Total lipid (fat)', value: 8 },
    ],
  });

  const totals = calculateMacroTotals(nutrition);

  expect(totals).toEqual({ protein: 7, carbs: 8, fat: 6 });
  expect(calculateMacroCalories(totals)).toBe(114);
});

it('treats missing serving counts as one and missing nutrients as zero', () => {
  const nutrition = emptyNutritionDay();
  nutrition.Dinner.push({
    foodNutrients: [{ nutrientName: 'Protein', value: 2.34 }],
  });

  expect(calculateMacroTotals(nutrition)).toEqual({
    protein: 2.3,
    carbs: 0,
    fat: 0,
  });
});

it('ignores invalid nutrient values and invalid or negative serving counts', () => {
  const nutrition = emptyNutritionDay();
  nutrition.Breakfast.push({
    servings: 'not a number',
    foodNutrients: [{ nutrientName: 'Protein', value: 5 }],
  });
  nutrition.Lunch.push({
    servings: '-1',
    foodNutrients: [{ nutrientName: 'Total lipid (fat)', value: 9 }],
  });
  nutrition.Dinner.push({
    servings: '1',
    foodNutrients: [{ nutrientName: 'Protein', value: NaN }],
  });

  expect(calculateMacroTotals(nutrition)).toEqual({
    protein: 0,
    carbs: 0,
    fat: 0,
  });
});

it('scales USDA values to one serving exactly once before multiplying servings', () => {
  const source = {
    fdcId: 123,
    servingSize: 30,
    servingSizeUnit: 'G',
    servings: 2,
    foodNutrients: [{ nutrientName: 'Protein', value: 10 }],
  };
  const serving = foodForEditing(source);
  expect(serving.foodNutrients[0].value).toBe(3);
  expect(foodForEditing(serving)).toEqual(serving);
  const day = emptyNutritionDay();
  day.Breakfast.push(serving);
  expect(calculateMacroTotals(day).protein).toBe(6);
  expect(source.foodNutrients[0].value).toBe(10);
});

it('preserves custom values and writes missing edited nutrients', () => {
  const source = { servingSize: 30, servingSizeUnit: 'g', foodNutrients: [
    { nutrientName: ' total sugars ', value: 2 },
    { nutrientName: 'Vitamin C', value: 5 },
  ] };
  expect(foodForEditing(source)).toEqual(source);
  const values = Object.fromEntries(
    Object.entries(mapNutrients(source.foodNutrients)).map(([key, value]) => [key, value.value]),
  );
  values.sodium = 125;
  const saved = withEditedNutrients(source.foodNutrients, values);
  expect(mapNutrients(saved).sodium.value).toBe(125);
  expect(mapNutrients(saved).sugar.value).toBe(2);
  expect(saved).toContainEqual({ nutrientName: 'Vitamin C', value: 5 });
});
