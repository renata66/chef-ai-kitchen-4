import React from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, radius, spacing, font, body } from "@/src/theme";

const MIN = 1;
const MAX = 2000;

export default function CoversInput({ value, onChange, testID }: { value: number; onChange: (n: number) => void; testID: string }) {
  const clamp = (n: number) => Math.max(MIN, Math.min(MAX, n));
  return (
    <View style={styles.wrap}>
      <Pressable testID={`${testID}-minus`} style={styles.btn} onPress={() => { Haptics.selectionAsync(); onChange(clamp(value - 1)); }}>
        <Feather name="minus" size={16} color={colors.brand} />
      </Pressable>
      <TextInput
        testID={`${testID}-input`}
        style={styles.input}
        value={String(value)}
        keyboardType="number-pad"
        selectTextOnFocus
        maxLength={4}
        onChangeText={(v) => {
          const digits = v.replace(/[^0-9]/g, "");
          onChange(digits === "" ? MIN : clamp(parseInt(digits, 10)));
        }}
      />
      <Pressable testID={`${testID}-plus`} style={styles.btn} onPress={() => { Haptics.selectionAsync(); onChange(clamp(value + 1)); }}>
        <Feather name="plus" size={16} color={colors.brand} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  btn: { width: 40, height: 40, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.brand, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSecondary },
  input: { minWidth: 56, height: 40, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, textAlign: "center", fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onSurface, paddingHorizontal: 4 },
});
