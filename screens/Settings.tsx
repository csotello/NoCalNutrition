import { useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Text,
  Pressable,
  ScrollView,
  Switch,
  View,
} from 'react-native';
import React from 'react';
import { PRIVACY_POLICY_URL } from '@env';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogCloseButton,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogBody,
  Heading,
} from '@gluestack-ui/themed';
import { saveCustomFoods } from '../storage/foodRepository';
import styles from '../styles/styles';
import Goals from '../components/Goals';
import FoodCategories from '../components/FoodCategories';
import FontAwesome5 from '@react-native-vector-icons/fontawesome5';
import { useAppTheme } from '../context/ThemeContext';
export function Settings() {
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState('');
  const cancelRef = useRef(null);
  const { theme, toggleTheme } = useAppTheme();

  async function openPrivacyPolicy() {
    const url = PRIVACY_POLICY_URL?.trim();
    if (!url || !/^https:\/\//i.test(url)) {
      Alert.alert(
        'Privacy policy unavailable',
        'A valid HTTPS privacy policy URL has not been configured.',
      );
      return;
    }

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Unable to open link', 'Please try again later.');
    }
  }

  return (
    <ScrollView
      style={styles.settings.screen}
      contentContainerStyle={{ paddingBottom: 28 }}
    >
      <Text style={styles.screenHeading}>Settings</Text>
      <View style={styles.settings.themeToggle}>
        <Text style={styles.settings.actionText}>Light Theme</Text>
        <Switch
          value={theme === 'light'}
          onValueChange={toggleTheme}
          trackColor={{
            false: styles.colors.border,
            true: styles.colors.accentSoft,
          }}
          thumbColor={styles.colors.text}
          accessibilityLabel="Light theme"
        />
      </View>
      <Pressable
        style={styles.settings.action}
        onPress={() => {
          setVisible(true);
          setSelected('catagories');
        }}
      >
        <Text style={styles.settings.actionText}>Customize Catagories</Text>
      </Pressable>
      <Pressable
        style={styles.settings.action}
        onPress={() => {
          setVisible(true);
          setSelected('goals');
        }}
      >
        <Text style={styles.settings.actionText}>Set Goals</Text>
      </Pressable>
      <Pressable
        style={styles.settings.action}
        accessibilityRole="link"
        onPress={openPrivacyPolicy}
      >
        <Text style={styles.settings.actionText}>Privacy Policy</Text>
      </Pressable>
      <Pressable
        style={styles.settings.action}
        onPress={() =>
          saveCustomFoods([]).catch(error =>
            console.error('Failed to reset custom foods', error),
          )
        }
      >
        <Text style={styles.settings.actionText}>Reset Custom</Text>
      </Pressable>
      <AlertDialog
        isOpen={visible}
        onClose={() => setVisible(false)}
        leastDestructiveRef={cancelRef}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent h={'80%'} style={styles.dialogs.content}>
          <AlertDialogHeader>
            <Heading size="lg" style={styles.dialogs.heading}>
              {selected === 'catagories' ? 'Catagories' : 'Set Nutrient Goals'}
            </Heading>
            <AlertDialogCloseButton
              ref={cancelRef}
              bgColor={styles.colors.surfaceRaised}
              style={{ alignContent: 'center' }}
            >
              <FontAwesome5
                name="times"
                iconStyle="solid"
                size={16}
                color={styles.colors.textMuted}
              />
            </AlertDialogCloseButton>
          </AlertDialogHeader>
          <AlertDialogBody>
            {selected === 'goals' ? (
              <Goals setVisible={setVisible} />
            ) : (
              <FoodCategories />
            )}
          </AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>
    </ScrollView>
  );
}
