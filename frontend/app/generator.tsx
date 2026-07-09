import React, { useEffect, useRef, useState } from "react";
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { colors, spacing, radius, font, display, body, shadow } from "@/src/theme";
import { useLang } from "@/src/LangContext";
import { generateSheet } from "@/src/api";
import { useSpeech } from "@/src/useSpeech";
import CoversInput from "@/src/components/CoversInput";

const ALLERGENS = ["Gluten", "Crustaceans", "Eggs", "Fish", "Peanuts", "Soybeans", "Milk", "Nuts", "Celery", "Mustard", "Sesame", "Sulphites", "Lupin", "Molluscs"];

function MicButton({ listening, onPress }: { listening: boolean; onPress: () => void }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!listening) { pulse.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.22, duration: 550, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 550, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);
  return (
    <Pressable testID="mic-button" onPress={onPress} style={styles.micBtn} hitSlop={8}>
      <Animated.View style={[styles.micInner, listening && styles.micInnerActive, { transform: [{ scale: pulse }] }]}>
        <Feather name={listening ? "square" : "mic"} size={16} color={listening ? colors.onBrand : colors.brand} />
      </Animated.View>
    </Pressable>
  );
}

function Segmented({ options, value, onChange, testID }: { options: { k: string; label: string }[]; value: string; onChange: (v: string) => void; testID: string }) {
  return (
    <View style={styles.segmented} testID={testID}>
      {options.map((o) => (
        <Pressable key={o.k} testID={`${testID}-${o.k}`} onPress={() => { Haptics.selectionAsync(); onChange(o.k); }} style={[styles.segment, value === o.k && styles.segmentActive]}>
          <Text numberOfLines={2} adjustsFontSizeToFit style={[styles.segmentText, value === o.k && styles.segmentTextActive]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Generator() {
  const { t, lang } = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const fromIngredients = mode === "ingredients";
  const speech = useSpeech(lang);

  const [dish, setDish] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [covers, setCovers] = useState(4);
  const [service, setService] = useState("plated");
  const [context, setContext] = useState("restaurant");
  const [cost, setCost] = useState(30);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleAllergen = (a: string) => {    Haptics.selectionAsync();
    setAllergens((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a]));
  };

  const toggleMic = (current: string, setter: (v: string) => void) => {
    Haptics.selectionAsync();
    if (speech.listening) speech.stop();
    else speech.start(current, setter);
  };

  const onGenerate = async () => {
    if (fromIngredients && !ingredients.trim()) { setError(t("ingredientsLabel")); return; }
    if (!fromIngredients && !dish.trim()) { setError(t("dishLabel")); return; }
    setError("");
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const doc = await generateSheet({
        dish: fromIngredients ? "" : dish.trim(),
        ingredients_text: fromIngredients ? ingredients.trim() : "",
        covers, service_type: service, context, target_food_cost: cost, allergens_to_avoid: allergens, language: lang,
      });
      router.push(`/sheet?id=${doc.id}`);
    } catch (e: any) {
      setError(e.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="back-button" onPress={() => router.back()} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>{fromIngredients ? t("ingredientsMode") : t("generatorTitle")}</Text>
        <View style={{ width: 22 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={insets.top + 40}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 120 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.sub}>{fromIngredients ? t("ingredientsSub") : t("generatorSub")}</Text>

          {fromIngredients ? (
            <>
              <Text style={styles.label}>{t("ingredientsLabel")}</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  testID="ingredients-input"
                  style={[styles.input, { minHeight: 90 }, speech.supported && styles.inputWithMic]}
                  value={ingredients}
                  onChangeText={setIngredients}
                  placeholder={t("ingredientsPh")}
                  placeholderTextColor={colors.muted}
                  multiline
                />
                {speech.supported ? (
                  <MicButton listening={speech.listening} onPress={() => toggleMic(ingredients, setIngredients)} />
                ) : null}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.label}>{t("dishLabel")}</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  testID="dish-input"
                  style={[styles.input, speech.supported && styles.inputWithMic]}
                  value={dish}
                  onChangeText={setDish}
                  placeholder={t("dishPh")}
                  placeholderTextColor={colors.muted}
                  multiline
                />
                {speech.supported ? (
                  <MicButton listening={speech.listening} onPress={() => toggleMic(dish, setDish)} />
                ) : null}
              </View>
            </>
          )}
          {speech.supported && speech.listening ? (
            <View style={styles.listeningRow} testID="listening-indicator">
              <View style={styles.listeningDot} />
              <Text style={styles.listeningText}>{t("listening")}</Text>
            </View>
          ) : null}

          <View style={styles.rowBetween}>
            <Text style={styles.label}>{t("coversLabel")}</Text>
            <View style={{ marginTop: spacing.lg }}>
              <CoversInput value={covers} onChange={setCovers} testID="covers" />
            </View>
          </View>

          <Text style={styles.label}>{t("serviceType")}</Text>
          <Segmented testID="service-type" value={service} onChange={setService} options={[{ k: "plated", label: t("plated") }, { k: "buffet", label: t("buffet") }, { k: "finger food", label: t("finger") }]} />

          <Text style={styles.label}>{t("contextLabel")}</Text>
          <Segmented testID="context" value={context} onChange={setContext} options={[{ k: "restaurant", label: t("restaurant") }, { k: "banqueting", label: t("banqueting") }, { k: "catering", label: t("catering") }]} />

          <View style={styles.rowBetween}>
            <Text style={styles.label}>{t("targetCost")}</Text>
            <Text style={styles.costValue} testID="cost-value">{cost}%</Text>
          </View>
          <View style={styles.costRow}>
            {[20, 25, 30, 35, 40].map((c) => (
              <Pressable key={c} testID={`cost-${c}`} onPress={() => { Haptics.selectionAsync(); setCost(c); }} style={[styles.costChip, cost === c && styles.costChipActive]}>
                <Text style={[styles.costChipText, cost === c && styles.costChipTextActive]}>{c}%</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{t("allergensAvoid")}</Text>
          <View style={styles.chipWrap}>
            {ALLERGENS.map((a) => (
              <Pressable key={a} testID={`allergen-${a}`} onPress={() => toggleAllergen(a)} style={[styles.chip, allergens.includes(a) && styles.chipActive]}>
                <Text style={[styles.chipText, allergens.includes(a) && styles.chipTextActive]}>{a}</Text>
              </Pressable>
            ))}
          </View>

          {error ? <Text style={styles.error} testID="error-text">{error}</Text> : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <Pressable testID="generate-button" style={[styles.generateBtn, loading && { opacity: 0.7 }]} onPress={onGenerate} disabled={loading}>
            <Feather name={loading ? "loader" : "cpu"} size={18} color={colors.onBrand} />
            <Text style={styles.generateText}>{loading ? t("generating") : (fromIngredients ? t("generateFromIngredients") : t("generate"))}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  headerTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  sub: { fontFamily: body, fontSize: font.base, color: colors.onSurfaceTertiary, marginBottom: spacing.lg, lineHeight: 20 },
  label: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.sm, marginTop: spacing.lg },
  input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontFamily: body, fontSize: font.lg, color: colors.onSurface, minHeight: 56 },
  inputWrap: { position: "relative" },
  inputWithMic: { paddingRight: 56 },
  micBtn: { position: "absolute", right: 8, top: 8 },
  micInner: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: colors.brand, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  micInnerActive: { backgroundColor: colors.error, borderColor: colors.error },
  listeningRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: spacing.sm },
  listeningDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.error },
  listeningText: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.error },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepper: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.lg },
  stepBtn: { width: 40, height: 40, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.brand, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSecondary },
  stepValue: { fontFamily: body, fontSize: font.xl, fontWeight: "800", color: colors.onSurface, minWidth: 28, textAlign: "center" },
  segmented: { flexDirection: "row", backgroundColor: colors.surfaceTertiary, borderRadius: radius.md, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 42, paddingVertical: 6, paddingHorizontal: 4, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  segmentActive: { backgroundColor: colors.brand },
  segmentText: { fontFamily: body, fontSize: font.sm, fontWeight: "700", color: colors.onSurfaceTertiary, textAlign: "center" },
  segmentTextActive: { color: colors.onBrand },
  costValue: { fontFamily: body, fontSize: font.xl, fontWeight: "800", color: colors.brand, marginTop: spacing.lg },
  costRow: { flexDirection: "row", gap: spacing.sm },
  costChip: { flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSecondary },
  costChipActive: { backgroundColor: colors.brandSecondary, borderColor: colors.brandSecondary },
  costChipText: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.onSurfaceTertiary },
  costChipTextActive: { color: colors.onBrandSecondary },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, height: 38, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSecondary },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontFamily: body, fontSize: font.sm, fontWeight: "600", color: colors.onSurfaceTertiary },
  chipTextActive: { color: colors.onBrand },
  error: { fontFamily: body, fontSize: font.base, color: colors.error, marginTop: spacing.lg, fontWeight: "600" },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  generateBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.brand, height: 54, borderRadius: radius.md },
  generateText: { fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onBrand },
});
