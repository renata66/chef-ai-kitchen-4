import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { colors, spacing, radius, font, display, body, shadow } from "@/src/theme";
import { useLang } from "@/src/LangContext";
import LanguagePicker from "@/src/components/LanguagePicker";
import { getMeta } from "@/src/api";
import { BRAND } from "@/src/dishImages";

const STORY_STRIP = [
  { img: BRAND.exterior, cap: "La bottega, Verona" },
  { img: BRAND.counter, cap: "Il banco" },
  { img: BRAND.erminio, cap: "1935" },
];

export default function Landing() {
  const { t, rtl } = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [demos, setDemos] = useState<{ slug: string; dish: string }[]>([]);

  useEffect(() => {
    getMeta().then((m) => setDemos(m.demo_recipes)).catch(() => {});
  }, []);

  const openDemo = (slug: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/sheet?demo=${slug}`);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image source={BRAND.cover} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
          <LinearGradient colors={["rgba(44,42,40,0.15)", "rgba(44,42,40,0.55)", "rgba(44,42,40,0.92)"]} style={StyleSheet.absoluteFill} />
          <View style={[styles.heroTop, { paddingTop: insets.top + spacing.sm }]}>
            <View style={styles.brandRow}>
              <Feather name="award" size={18} color={colors.onSurfaceInverse} />
              <Text style={styles.brandMark}>CHEF AI</Text>
            </View>
            <LanguagePicker dark />
          </View>
          <View style={[styles.heroContent, rtl && { alignItems: "flex-end" }]}>
            <Text style={styles.heroKicker}>VERONA · 1935</Text>
            <Text style={[styles.heroTitle, rtl && styles.rtlText]}>{t("heroTitle")}</Text>
            <Text style={[styles.tagline, rtl && styles.rtlText]}>{t("tagline")}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={[styles.story, rtl && styles.rtlText]}>{t("story1")}</Text>
          <Text style={[styles.story, rtl && styles.rtlText]}>{t("story2")}</Text>
          <Text style={[styles.story, rtl && styles.rtlText]}>{t("story3")}</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripRow}>
            {STORY_STRIP.map((s, i) => (
              <View key={i} style={styles.stripCard}>
                <Image source={s.img} style={styles.stripImg} contentFit="cover" transition={200} />
                <Text style={styles.stripCap}>{s.cap}</Text>
              </View>
            ))}
          </ScrollView>

          <View style={styles.unescoCard} testID="unesco-card">
            <View style={styles.unescoBadge}>
              <Feather name="globe" size={14} color={colors.onBrandSecondary} />
              <Text style={styles.unescoBadgeText}>UNESCO 2025</Text>
            </View>
            <Text style={[styles.unescoText, rtl && styles.rtlText]}>{t("unesco")}</Text>
          </View>

          <Text style={styles.sectionTitle}>{t("yourRecipes")}</Text>
          <View style={styles.modeRow}>
            <Pressable testID="mode-have-dish" style={styles.modeCard} onPress={() => { Haptics.selectionAsync(); router.push("/generator"); }}>
              <View style={styles.modeIcon}><Feather name="edit-3" size={20} color={colors.onBrand} /></View>
              <Text style={styles.modeTitle}>{t("haveDish")}</Text>
              <Text style={styles.modeSub}>{t("haveDishSub")}</Text>
            </Pressable>
            <Pressable testID="mode-have-ingredients" style={styles.modeCard} onPress={() => { Haptics.selectionAsync(); router.push("/generator?mode=ingredients"); }}>
              <View style={[styles.modeIcon, { backgroundColor: colors.brandSecondary }]}><Feather name="shopping-bag" size={20} color={colors.onBrandSecondary} /></View>
              <Text style={styles.modeTitle}>{t("haveIngredients")}</Text>
              <Text style={styles.modeSub}>{t("haveIngredientsSub")}</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>{t("demoRecipes")}</Text>
          {demos.length === 0 ? (
            <ActivityIndicator color={colors.brand} style={{ marginVertical: spacing.lg }} />
          ) : (
            <View style={styles.demoGrid}>
              {demos.map((d) => (
                <Pressable key={d.slug} testID={`demo-recipe-${d.slug}`} style={styles.demoCard} onPress={() => openDemo(d.slug)}>
                  <View style={styles.heritagePill}>
                    <Feather name="bookmark" size={11} color={colors.onBrandTertiary} />
                    <Text style={styles.heritagePillText}>{t("familyBadge")}</Text>
                  </View>
                  <Text style={styles.demoName}>{d.dish}</Text>
                  <View style={styles.demoLink}>
                    <Text style={styles.demoLinkText}>{t("tryDemo")}</Text>
                    <Feather name="arrow-right" size={14} color={colors.brand} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={styles.sectionTitle}>{t("tools")}</Text>
          <View style={styles.toolsRow}>
            <Pressable testID="nav-recipe-book" style={styles.toolCard} onPress={() => { Haptics.selectionAsync(); router.push("/book"); }}>
              <Feather name="book-open" size={20} color={colors.brand} />
              <Text style={styles.toolText}>{t("recipeBook")}</Text>
            </Pressable>
            <Pressable testID="nav-event-mode" style={styles.toolCard} onPress={() => { Haptics.selectionAsync(); router.push("/event"); }}>
              <Feather name="calendar" size={20} color={colors.brand} />
              <Text style={styles.toolText}>{t("eventMode")}</Text>
            </Pressable>
            <Pressable testID="nav-allergen-checker" style={styles.toolCard} onPress={() => { Haptics.selectionAsync(); router.push("/allergen"); }}>
              <Feather name="alert-octagon" size={20} color={colors.brand} />
              <Text style={styles.toolText}>{t("allergenChecker")}</Text>
            </Pressable>
          </View>

          <Text style={styles.footer} testID="landing-footer">{t("footer")}</Text>
        </View>
      </ScrollView>

      <View style={[styles.ctaBar, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable testID="try-demo-button" style={styles.ctaPrimary} onPress={() => openDemo("ravioli-amarone")}>
          <Feather name="play-circle" size={18} color={colors.onBrand} />
          <Text style={styles.ctaPrimaryText}>{t("tryDemo")}</Text>
        </Pressable>
        <Pressable testID="create-new-button" style={styles.ctaSecondary} onPress={() => router.push("/generator")}>
          <Feather name="edit-3" size={18} color={colors.brand} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  hero: { height: 460, justifyContent: "space-between" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandMark: { fontFamily: body, fontSize: font.base, fontWeight: "800", letterSpacing: 3, color: colors.onSurfaceInverse },
  heroContent: { padding: spacing.xl, paddingBottom: spacing["2xl"] },
  heroKicker: { fontFamily: body, fontSize: font.sm, letterSpacing: 3, fontWeight: "700", color: colors.brandTertiary, marginBottom: spacing.sm },
  heroTitle: { fontFamily: display, fontSize: 42, lineHeight: 46, fontWeight: "700", color: colors.onSurfaceInverse },
  tagline: { fontFamily: body, fontSize: font.lg, color: colors.brandTertiary, marginTop: spacing.md },
  body: { padding: spacing.xl, gap: spacing.md },
  story: { fontFamily: body, fontSize: font.lg, lineHeight: 26, color: colors.onSurfaceTertiary },
  unescoCard: { backgroundColor: colors.surfaceInverse, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.md, gap: spacing.md },
  unescoBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.brandSecondary, alignSelf: "flex-start", paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  unescoBadgeText: { fontFamily: body, fontSize: font.sm, fontWeight: "800", color: colors.onBrandSecondary, letterSpacing: 1 },
  unescoText: { fontFamily: body, fontSize: font.base, lineHeight: 22, color: colors.onSurfaceInverse },
  sectionTitle: { fontFamily: display, fontSize: font["2xl"], fontWeight: "700", color: colors.onSurface, marginTop: spacing.lg },
  demoGrid: { gap: spacing.md },
  demoCard: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadow, gap: spacing.sm },
  heritagePill: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", backgroundColor: colors.brandTertiary, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill },
  heritagePillText: { fontFamily: body, fontSize: 11, fontWeight: "700", color: colors.onBrandTertiary, letterSpacing: 0.5 },
  demoName: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  demoLink: { flexDirection: "row", alignItems: "center", gap: 6 },
  demoLinkText: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.brand },
  toolsRow: { flexDirection: "row", gap: spacing.sm },
  modeRow: { flexDirection: "row", gap: spacing.md },
  modeCard: { flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.sm, ...shadow },
  modeIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  modeTitle: { fontFamily: display, fontSize: font.lg, fontWeight: "700", color: colors.onSurface },
  modeSub: { fontFamily: body, fontSize: font.sm, color: colors.onSurfaceTertiary, lineHeight: 18 },
  toolCard: { flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: spacing.lg, paddingHorizontal: spacing.sm, alignItems: "center", gap: spacing.sm, ...shadow },
  toolText: { fontFamily: body, fontSize: font.sm, fontWeight: "700", color: colors.onSurface, textAlign: "center" },
  footer: { fontFamily: body, fontSize: font.sm, color: colors.muted, textAlign: "center", lineHeight: 20, marginTop: spacing.xl, marginBottom: spacing.md },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  stripRow: { gap: spacing.sm, paddingVertical: spacing.xs },
  stripCard: { width: 150 },
  stripImg: { width: 150, height: 100, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary },
  stripCap: { fontFamily: body, fontSize: 11, color: colors.muted, marginTop: 6, fontWeight: "600" },
  ctaBar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  ctaPrimary: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.brand, height: 54, borderRadius: radius.md },
  ctaPrimaryText: { fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onBrand },
  ctaSecondary: { width: 54, height: 54, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.brand, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSecondary },
});
