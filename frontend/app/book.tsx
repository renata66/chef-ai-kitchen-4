import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { colors, spacing, radius, font, display, body, shadow } from "@/src/theme";
import { useLang } from "@/src/LangContext";
import LanguagePicker from "@/src/components/LanguagePicker";
import { getFamilyRecipes, duplicateSheet } from "@/src/api";
import { getMyRecipes, saveMyRecipe, MyRecipe } from "@/src/myrecipes";

type Fam = { id: string; slug: string; dish_name: string; category: string; total_time: string };

export default function RecipeBook() {
  const { t, lang } = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [family, setFamily] = useState<Fam[]>([]);
  const [mine, setMine] = useState<MyRecipe[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([getFamilyRecipes(lang), getMyRecipes()])
      .then(([f, m]) => { setFamily(f.recipes || []); setMine(m); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [lang]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const q = query.trim().toLowerCase();
  const famFiltered = family.filter((r) => r.dish_name?.toLowerCase().includes(q));
  const mineFiltered = mine.filter((r) => r.name?.toLowerCase().includes(q));

  const onDuplicate = async (id: string) => {
    if (busy) return;
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const doc = await duplicateSheet(id);
      await saveMyRecipe({ id: doc.id, name: doc.sheet.dish_name, category: doc.sheet.category, lang: doc.language, ts: Date.now() });
      router.push(`/sheet?id=${doc.id}`);
    } catch {} finally { setBusy(false); }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="back-button" onPress={() => router.back()} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("recipeBook")}</Text>
        <LanguagePicker />
      </View>

      <View style={styles.searchWrap}>
        <Feather name="search" size={16} color={colors.muted} />
        <TextInput testID="recipe-search" style={styles.search} value={query} onChangeText={setQuery} placeholder={t("search")} placeholderTextColor={colors.muted} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing["2xl"] }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing["2xl"], gap: spacing.md }} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>{t("demoRecipes")}</Text>
          {famFiltered.map((r) => (
            <View key={r.id} style={styles.card} testID={`family-recipe-${r.slug}`}>
              <Pressable style={{ flex: 1 }} onPress={() => router.push(`/sheet?id=${r.id}`)}>
                <View style={styles.heritagePill}><Feather name="bookmark" size={11} color={colors.onBrandTertiary} /><Text style={styles.heritageText}>{t("familyBadge")}</Text></View>
                <Text style={styles.name}>{r.dish_name}</Text>
                <Text style={styles.meta}>{r.category} · {r.total_time}</Text>
              </Pressable>
              <Pressable testID={`duplicate-${r.slug}`} style={styles.dupBtn} onPress={() => onDuplicate(r.id)}>
                <Feather name="copy" size={16} color={colors.brand} />
              </Pressable>
            </View>
          ))}

          <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>{t("newCreations")}</Text>
          {mineFiltered.length === 0 ? (
            <Text style={styles.empty}>{t("noSaved")}</Text>
          ) : (
            mineFiltered.map((r) => (
              <View key={r.id} style={styles.card} testID={`my-recipe-${r.id}`}>
                <Pressable style={{ flex: 1 }} onPress={() => router.push(`/sheet?id=${r.id}`)}>
                  <Text style={styles.name}>{r.name}</Text>
                  <Text style={styles.meta}>{r.category || ""}</Text>
                </Pressable>
                <Pressable testID={`duplicate-my-${r.id}`} style={styles.dupBtn} onPress={() => onDuplicate(r.id)}>
                  <Feather name="copy" size={16} color={colors.brand} />
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  headerTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm, margin: spacing.lg, marginBottom: 0, paddingHorizontal: spacing.md, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  search: { flex: 1, fontFamily: body, fontSize: font.base, color: colors.onSurface },
  sectionTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  card: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.md, ...shadow },
  heritagePill: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", backgroundColor: colors.brandTertiary, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill, marginBottom: spacing.sm },
  heritageText: { fontFamily: body, fontSize: 11, fontWeight: "700", color: colors.onBrandTertiary },
  name: { fontFamily: display, fontSize: font.lg, fontWeight: "700", color: colors.onSurface },
  meta: { fontFamily: body, fontSize: font.sm, color: colors.muted, marginTop: 4 },
  dupBtn: { width: 44, height: 44, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.brand, alignItems: "center", justifyContent: "center" },
  empty: { fontFamily: body, fontSize: font.base, color: colors.muted, fontStyle: "italic" },
});
