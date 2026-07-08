import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import { colors, spacing, radius, font, display, body, shadow } from "@/src/theme";
import { useLang } from "@/src/LangContext";
import { checkAllergens, EU_ALLERGENS } from "@/src/api";

const SHORT: Record<string, string> = {
  "Cereals containing gluten": "Gluten", "Crustaceans": "Crust.", "Eggs": "Eggs", "Fish": "Fish",
  "Peanuts": "Peanut", "Soybeans": "Soy", "Milk": "Milk", "Nuts": "Nuts", "Celery": "Celery",
  "Mustard": "Mustard", "Sesame seeds": "Sesame", "Sulphur dioxide and sulphites": "Sulph.",
  "Lupin": "Lupin", "Molluscs": "Mollusc",
};

type Dish = { name: string; ingredients: string[]; allergens: string[]; cross_contamination: string[] };

export default function AllergenChecker() {
  const { t } = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [dishes, setDishes] = useState<Dish[] | null>(null);
  const [error, setError] = useState("");

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true); setError(""); setDishes(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await checkAllergens(text.trim(), "en");
      setDishes(res.dishes || []);
    } catch (e: any) { setError(e.message || "Failed"); } finally { setLoading(false); }
  };

  const onPrint = async () => {
    if (!dishes) return;
    const head = EU_ALLERGENS.map((a) => `<th>${SHORT[a]}</th>`).join("");
    const rows = dishes.map((d) => `<tr><td>${d.name}</td>${EU_ALLERGENS.map((a) => `<td style="text-align:center">${d.allergens.includes(a) ? "●" : ""}</td>`).join("")}</tr>`).join("");
    await Print.printAsync({ html: `<html><head><meta charset="utf-8"/><style>body{font-family:Georgia,serif;color:#2C2A28;padding:20px}h1{color:#A64B2A}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #ccc;padding:5px}th{background:#F0EBE1}.disc{margin-top:16px;font-size:11px;color:#B83A2E}</style></head><body><h1>Allergen matrix — Chef AI</h1><table><tr><th>Dish</th>${head}</tr>${rows}</table><p class="disc">${t("disclaimer")}</p></body></html>` });
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="back-button" onPress={() => router.back()} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("allergenChecker")}</Text>
        <View style={{ width: 22 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={insets.top + 40}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing["2xl"], gap: spacing.md }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.disclaimer} testID="allergen-disclaimer">
            <Feather name="info" size={15} color={colors.error} />
            <Text style={styles.disclaimerText}>{t("disclaimer")}</Text>
          </View>

          <Text style={styles.label}>{t("allergenInput")}</Text>
          <TextInput
            testID="allergen-input"
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={t("allergenPlaceholder")}
            placeholderTextColor={colors.muted}
            multiline
          />

          <Pressable testID="check-allergens-button" style={[styles.checkBtn, loading && { opacity: 0.7 }]} onPress={run} disabled={loading}>
            <Feather name={loading ? "loader" : "search"} size={18} color={colors.onBrand} />
            <Text style={styles.checkText}>{loading ? t("analyzing") : t("checkAllergens")}</Text>
          </Pressable>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {loading ? <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.md }} /> : null}

          {dishes && dishes.map((d, i) => (
            <View key={i} style={styles.card} testID={`allergen-dish-${i}`}>
              <Text style={styles.dishName}>{d.name}</Text>
              <Text style={styles.subLabel}>{t("detected")}</Text>
              {d.allergens.length ? (
                <View style={styles.chipWrap}>
                  {d.allergens.map((a, j) => (
                    <View key={j} style={styles.allergenChip}><Feather name="alert-circle" size={12} color={colors.error} /><Text style={styles.allergenChipText}>{SHORT[a] || a}</Text></View>
                  ))}
                </View>
              ) : <Text style={styles.muted}>{t("noAllergens")}</Text>}
              {d.cross_contamination?.length ? (
                <>
                  <Text style={[styles.subLabel, { marginTop: spacing.md }]}>{t("crossContamination")}</Text>
                  {d.cross_contamination.map((c, j) => (
                    <View key={j} style={styles.crossRow}><Feather name="alert-triangle" size={13} color={colors.warning} /><Text style={styles.crossText}>{c}</Text></View>
                  ))}
                </>
              ) : null}
            </View>
          ))}

          {dishes && dishes.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>{t("allergenMatrix")}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator style={styles.matrixWrap}>
                <View>
                  <View style={styles.matrixHeadRow}>
                    <Text style={[styles.matrixCell, styles.matrixDishCell, styles.matrixHeadText]}>Dish</Text>
                    {EU_ALLERGENS.map((a) => <Text key={a} style={[styles.matrixCell, styles.matrixHeadText]}>{SHORT[a]}</Text>)}
                  </View>
                  {dishes.map((d, i) => (
                    <View key={i} style={styles.matrixRow}>
                      <Text style={[styles.matrixCell, styles.matrixDishCell]} numberOfLines={1}>{d.name}</Text>
                      {EU_ALLERGENS.map((a) => (
                        <Text key={a} style={[styles.matrixCell, styles.matrixMark]}>{d.allergens.includes(a) ? "●" : ""}</Text>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>

              <Pressable testID="allergen-print" style={styles.printBtn} onPress={onPrint}>
                <Feather name="printer" size={18} color={colors.onBrand} />
                <Text style={styles.checkText}>{t("print")}</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const CELL = 58;
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  headerTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  disclaimer: { flexDirection: "row", gap: spacing.sm, backgroundColor: "#F7E4E1", padding: spacing.md, borderRadius: radius.md },
  disclaimerText: { fontFamily: body, fontSize: font.sm, color: colors.error, flex: 1, lineHeight: 18, fontWeight: "600" },
  label: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.onSurface },
  input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, fontFamily: body, fontSize: font.base, color: colors.onSurface, minHeight: 130, textAlignVertical: "top" },
  checkBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.brand, height: 52, borderRadius: radius.md },
  checkText: { fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onBrand },
  error: { fontFamily: body, fontSize: font.base, color: colors.error, fontWeight: "600" },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  dishName: { fontFamily: display, fontSize: font.lg, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.sm },
  subLabel: { fontFamily: body, fontSize: font.sm, fontWeight: "800", color: colors.brand, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: spacing.sm },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  allergenChip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#F7E4E1", paddingHorizontal: spacing.md, height: 32, borderRadius: radius.pill },
  allergenChipText: { fontFamily: body, fontSize: font.sm, fontWeight: "600", color: colors.error },
  muted: { fontFamily: body, fontSize: font.base, color: colors.muted },
  crossRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, marginBottom: spacing.xs },
  crossText: { fontFamily: body, fontSize: font.base, color: colors.onSurface, flex: 1, lineHeight: 20 },
  sectionTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface, marginTop: spacing.sm },
  matrixWrap: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary },
  matrixHeadRow: { flexDirection: "row", backgroundColor: colors.surfaceTertiary },
  matrixRow: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.divider },
  matrixCell: { width: CELL, paddingVertical: spacing.sm, paddingHorizontal: 4, fontFamily: body, fontSize: 11, color: colors.onSurface, textAlign: "center", borderRightWidth: 1, borderRightColor: colors.divider },
  matrixDishCell: { width: 130, textAlign: "left", fontWeight: "700" },
  matrixHeadText: { fontWeight: "800", color: colors.onSurfaceTertiary },
  matrixMark: { color: colors.error, fontSize: 14, fontWeight: "800" },
  printBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.brandSecondary, height: 52, borderRadius: radius.md, marginTop: spacing.sm },
});
