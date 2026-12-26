import type { FoodItem, NutrientValues } from './types';
import { mapNutrients, withEditedNutrients } from './domain/food';

/** Convert editor values to a food with nutrients for one serving. */
export function convertCustomFood(food: any): FoodItem {
  const mapped = mapNutrients(food.foodNutrients);
  const values: Record<string, number> = {};
  for (const key of Object.keys(mapped)) {
    values[key] =
      typeof food[key] === 'number' && Number.isFinite(food[key])
        ? food[key]
        : mapped[key].value ?? 0;
  }
  return {
    ...food,
    UUID: food.UUID || '',
    description: food.description || '',
    additionalDescriptions: food.additionalDescriptions || '',
    category: food.category || '',
    brandName: food.brandName || '',
    householdServingFullText: food.householdServingFullText || '',
    servings: food.servings ?? '',
    servingSize: food.servingSize ?? '',
    servingSizeUnit: `${food.servingSizeUnit || ''}`.toUpperCase(),
    nutrientBasis: 'serving',
    foodNutrients: withEditedNutrients(food.foodNutrients, values),
  };
}

export const defaultFood = {
  description: 'Kroger Mexican Cheese',
  householdServingFullText: '1/4 cup',
  servingSize: 28,
  servingSizeUnit: 'G',
  servings: 1,
  foodNutrients: [
    { nutrientName: 'Protein', value: 12 },
    { nutrientName: 'Carbohydrate, by difference', value: 10 },
    { nutrientName: 'Total lipid (fat)', value: 8 },
  ],
};

/** Retrieve the same nutrient values used by the nutrition calculations. */
export function getMainNutrients(food: FoodItem): NutrientValues {
  return mapNutrients(food?.foodNutrients);
}
