import { useEffect, useState } from 'react';
import React from 'react';
import { Button, HStack, Input, InputField } from '@gluestack-ui/themed';
import { Text, ScrollView } from 'react-native';
import styles from '../styles/styles';
import {
  DEFAULT_NUTRIENT_GOALS,
  loadNutrientGoals,
  saveNutrientGoals,
  type NutrientGoals,
} from '../storage/foodRepository';

interface GoalsProps {
  setVisible: (visible: boolean) => void;
}

function Goals(props: GoalsProps) {
  const [goals, setGoals] = useState<NutrientGoals>(DEFAULT_NUTRIENT_GOALS);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    loadNutrientGoals()
      .then(savedGoals => {
        if (active) setGoals(savedGoals);
      })
      .catch(error => {
        console.error('Failed to load nutrient goals', error);
        if (active) setGoals(DEFAULT_NUTRIENT_GOALS);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  async function update() {
    try {
      await saveNutrientGoals(goals);
      setSaveError('');
      props.setVisible(false);
    } catch (error) {
      console.error('Failed to save nutrient goals', error);
      setSaveError('Could not save goals. Please try again.');
    }
  }

  function handleInput(name: keyof NutrientGoals, value: string) {
    value = value.replaceAll(/[^0-9.]/g, '');
    setGoals(current => ({ ...current, [name]: value }));
  }

  function displayInput(nutrient: keyof NutrientGoals) {
    return (
      <HStack key={nutrient} space="xl" paddingBottom={20} style={styles.row}>
        <Text style={[styles.fieldLabel, styles.typography.whiteText]}>
          {nutrient}
        </Text>
        <Input width={'35%'} position="absolute" right={0} style={styles.field}>
          <InputField
            value={goals[nutrient]}
            style={styles.field}
            keyboardType="numeric"
            isDisabled={!loaded}
            onChangeText={txt => {
              handleInput(nutrient, txt);
            }}
          />
        </Input>
      </HStack>
    );
  }

  return (
    <ScrollView>
      {displayInput('Protein')}
      {displayInput('Carbs')}
      {displayInput('Fat')}
      {!!saveError && (
        <Text style={{ color: styles.colors.danger }}>{saveError}</Text>
      )}
      <Button
        onPress={update}
        isDisabled={!loaded}
        marginTop={20}
        style={styles.dialogs.confirm}
      >
        <Text style={styles.buttonText}>Update</Text>
      </Button>
    </ScrollView>
  );
}

export default Goals;
