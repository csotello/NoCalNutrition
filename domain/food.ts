import type { FoodItem, Nutrient, NutrientValues } from '../types';

export type MainNutrientKey =
  | 'protein'
  | 'carbs'
  | 'fat'
  | 'sugar'
  | 'fiber'
  | 'sodium'
  | 'saturatedFat'
  | 'cholesterol';

const keyByName: Record<string, MainNutrientKey> = {
  protein: 'protein',
  'carbohydrate, by difference': 'carbs',
  'total lipid (fat)': 'fat',
  'sugars, total including nlea': 'sugar',
  'total sugars': 'sugar',
  'fiber, total dietary': 'fiber',
  'sodium, na': 'sodium',
  'fatty acids, total saturated': 'saturatedFat',
  cholesterol: 'cholesterol',
};

const definitions: Record<MainNutrientKey, Nutrient> = {
  protein: { nutrientName: 'Protein', unitName: 'G' },
  carbs: { nutrientName: 'Carbohydrate, by difference', unitName: 'G' },
  fat: { nutrientName: 'Total lipid (fat)', unitName: 'G' },
  sugar: { nutrientName: 'Sugars, total including NLEA', unitName: 'G' },
  fiber: { nutrientName: 'Fiber, total dietary', unitName: 'G' },
  sodium: { nutrientName: 'Sodium, Na', unitName: 'MG' },
  saturatedFat: { nutrientName: 'Fatty acids, total saturated', unitName: 'G' },
  cholesterol: { nutrientName: 'Cholesterol', unitName: 'MG' },
};

function nutrientKey(nutrient: Nutrient): MainNutrientKey | undefined {
  return keyByName[nutrient.nutrientName?.trim().toLowerCase() || ''];
}

export function mapNutrients(
  nutrients: readonly Nutrient[] = [],
): NutrientValues {
  const values: NutrientValues = {
    protein: { value: 0 },
    carbs: { value: 0 },
    fat: { value: 0 },
    sugar: { value: 0 },
    fiber: { value: 0 },
    sodium: { value: 0 },
    saturatedFat: { value: 0 },
    cholesterol: { value: 0 },
  };

  for (const nutrient of nutrients) {
    const key = nutrientKey(nutrient);

    if (key) {
      values[key] = {
        ...nutrient,
        value:
          typeof nutrient.value === 'number' && Number.isFinite(nutrient.value)
            ? nutrient.value
            : 0,
      };
    }
  }

  return values;
}

/** Replace edited nutrients while retaining nutrients outside the editor. */
export function withEditedNutrients(
  original: readonly Nutrient[] = [],
  values: Record<string, number>,
): Nutrient[] {
  const seen = new Set<MainNutrientKey>();
  const result: Nutrient[] = [];
  for (const nutrient of original) {
    const key = nutrientKey(nutrient);
    if (!key) {
      result.push({ ...nutrient });
    } else if (!seen.has(key)) {
      seen.add(key);
      result.push({ ...nutrient, value: values[key] ?? 0 });
    }
  }
  for (const key of Object.keys(definitions) as MainNutrientKey[]) {
    if (!seen.has(key)) {
      result.push({ ...definitions[key], value: values[key] ?? 0 });
    }
  }
  return result;
}

/** USDA search nutrients are per 100 g or ml. Store one serving when known. */
export function foodForEditing(food: FoodItem): FoodItem {
  const size = Number(food.servingSize);
  const unit = food.servingSizeUnit?.trim().toLowerCase();
  if (
    food.nutrientBasis === 'serving' ||
    food.fdcId === undefined ||
    !Number.isFinite(size) ||
    size <= 0 ||
    (unit !== 'g' && unit !== 'ml')
  ) {
    return food;
  }
  return {
    ...food,
    nutrientBasis: 'serving',
    foodNutrients: food.foodNutrients?.map(nutrient => ({
      ...nutrient,
      value:
        typeof nutrient.value === 'number' && Number.isFinite(nutrient.value)
          ? Number(((nutrient.value * size) / 100).toFixed(6))
          : nutrient.value,
    })),
  };
}
