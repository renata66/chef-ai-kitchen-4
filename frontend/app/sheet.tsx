import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { colors, spacing, radius, font, display, body, shadow } from "@/src/theme";
import { useLang } from "@/src/LangContext";
import { LANGS } from "@/src/i18n";
import { localizeSheet, createShare, generateSheet, Sheet } from "@/src/api";
import { saveMyRecipe } from "@/src/myrecipes";
import { DISH_IMAGES, BRAND, DISH_IMAGE_FILE } from "@/src/dishImages";
import CoversInput from "@/src/components/CoversInput";

const BUFFET_FACTOR = 0.675;

const round = (n: number) => (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10);
const eur = (n: number) => `€${n.toFixed(2)}`;

function Accordion({ title, icon, children, testID }: any) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.card}>
      <Pressable testID={testID} style={styles.accHead} onPress={() => { Haptics.selectionAsync(); setOpen((o) => !o); }}>
        <View style={styles.rowCenter}>
          <Feather name={icon} size={18} color={colors.brand} />
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
        <Feather name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
      </Pressable>
      {open && <View style={{ marginTop: spacing.md, gap: spacing.sm }}>{children}</View>}
    </View>
  );
}

function Dots({ n, max }: { n: number; max: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 3 }}>
      {Array.from({ length: max }).map((_, i) => (
        <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i < n ? colors.warning : colors.border }} />
      ))}
    </View>
  );
}

export default function SheetView() {
  const { t, rtl, lang: appLang, setLang } = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; demo?: string }>();

  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [targetCost, setTargetCost] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [contentLang, setContentLang] = useState("en");
  const [translating, setTranslating] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [genParams, setGenParams] = useState<any>(null);
  const [regenerating, setRegenerating] = useState(false);

  const [basePortions, setBasePortions] = useState(4);
  const [covers, setCovers] = useState(4);
  const [service, setService] = useState("plated");
  const [overrides, setOverrides] = useState<Record<number, number>>({});

  const loadedKey = useRef<string>("");

  const loadLang = async (targetLang: string, isSwitch: boolean) => {
    if (isSwitch) setTranslating(true); else setLoading(true);
    setError("");
    try {
      const doc = await localizeSheet(
        params.demo ? { demo_slug: params.demo, language: targetLang } : { id: params.id as string, language: targetLang },
      );
      setSheet(doc.sheet);
      setBasePortions(doc.sheet.portions || 4);
      if (!isSwitch) {
        setCovers(doc.sheet.portions || 4);
        setService(doc.sheet.service_type || "plated");
        setOverrides({});
      }
      setTargetCost(doc.params?.target_food_cost || 30);
      setGenParams(doc.params || null);
      setContentLang(doc.language || targetLang);
      if (!params.demo && doc.id) {
        saveMyRecipe({ id: doc.id, name: doc.sheet.dish_name, category: doc.sheet.category, lang: doc.language, ts: Date.now() });
      }
    } catch (e: any) {
      setError(e.message || "Failed to load");
    } finally {
      setLoading(false);
      setTranslating(false);
    }
  };

  useEffect(() => {
    const key = (params.demo as string) || (params.id as string) || "";
    const fresh = key !== loadedKey.current;
    loadedKey.current = key;
    loadLang(appLang, !fresh && !!sheet);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, params.demo, appLang]);

  const factor = useMemo(() => {
    const svc = service === "buffet" ? BUFFET_FACTOR : 1;
    return (covers / basePortions) * svc;
  }, [covers, basePortions, service]);

  const scaled = useMemo(() => {
    if (!sheet) return null;
    const ingredients = sheet.ingredients.map((ing, i) => {
      const baseCost = overrides[i] ?? ing.cost;
      return { ...ing, _qty: round(ing.quantity * factor), _cost: baseCost * factor };
    });
    const total = ingredients.reduce((s, x) => s + x._cost, 0);
    const perPortion = covers > 0 ? total / covers : 0;
    const price = targetCost > 0 ? perPortion / (targetCost / 100) : 0;
    return { ingredients, total, perPortion, price };
  }, [sheet, factor, overrides, covers, targetCost]);

  const nonLinear = useMemo(() => (sheet ? sheet.ingredients.filter((i) => i.non_linear) : []), [sheet]);

  const onTranslate = (code: string) => {
    setLangOpen(false);
    if (code === appLang) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLang(code); // global — triggers the effect to re-localize this sheet
  };

  const onPrint = async () => {
    if (!sheet || !scaled) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await Print.printAsync({ html: buildHtml(sheet, scaled, covers, service, targetCost) });
  };

  const buildResolved = (): Sheet => ({
    ...(sheet as Sheet),
    portions: covers,
    service_type: service,
    ingredients: scaled!.ingredients.map((i) => ({ ...i, quantity: i._qty, cost: Number(i._cost.toFixed(2)) })),
    cost: { ...(sheet as Sheet).cost, cost_per_portion: Number(scaled!.perPortion.toFixed(2)), food_cost_percent: targetCost, suggested_price: Number(scaled!.price.toFixed(2)) },
  });

  const fromIngredients = !!genParams?.ingredients_text;

  const onProposeAnother = async () => {
    if (!fromIngredients || !sheet) return;
    setRegenerating(true);
    setError("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const exclude = [...(genParams.exclude_dishes || []), sheet.dish_name].filter(Boolean);
      const doc = await generateSheet({
        dish: "",
        ingredients_text: genParams.ingredients_text,
        exclude_dishes: exclude,
        covers: genParams.covers || covers,
        service_type: genParams.service_type || "plated",
        context: genParams.context || "restaurant",
        target_food_cost: genParams.target_food_cost || targetCost,
        allergens_to_avoid: genParams.allergens_to_avoid || [],
        language: appLang,
      });
      router.replace(`/sheet?id=${doc.id}`);
    } catch (e: any) {
      setError(e.message || "Failed");
    } finally {
      setRegenerating(false);
    }
  };

  const onShare = async () => {    if (!sheet || !scaled) return;
    setSharing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const image = params.demo ? DISH_IMAGE_FILE[params.demo as string] : undefined;
      const url = await createShare({ sheet: buildResolved(), language: contentLang, covers, service_type: service, target_food_cost: targetCost, image });
      if (Platform.OS === "web") {
        try { await (navigator as any).clipboard?.writeText(url); } catch {}
        (window as any).open?.(url, "_blank");
      } else {
        await Share.share({ message: `${sheet.dish_name} — Chef AI\n${url}`, url });
      }
    } catch (e: any) {
      setError(e.message || "Share failed");
    } finally {
      setSharing(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={styles.loadingText}>{params.demo ? t("generating") : t("generating")}</Text>
      </View>
    );
  }

  if (error || !sheet || !scaled) {
    return (
      <View style={styles.center}>
        <Feather name="alert-triangle" size={40} color={colors.error} />
        <Text style={styles.errorText}>{error || "No sheet"}</Text>
        <Pressable testID="retry-button" style={styles.retryBtn} onPress={() => router.replace(params.demo ? `/sheet?demo=${params.demo}` : `/sheet?id=${params.id}`)}>
          <Text style={styles.retryText}>{t("retry")}</Text>
        </Pressable>
      </View>
    );
  }

  const alignText = rtl ? { textAlign: "right" as const, writingDirection: "rtl" as const } : {};
  const currentLangLabel = LANGS.find((l) => l.code === appLang)?.code.toUpperCase() || "EN";
  const heroImg = params.demo && DISH_IMAGES[params.demo as string] ? DISH_IMAGES[params.demo as string] : BRAND.exterior;
  const CAT_KEY: Record<string, string> = { starter: "catStarter", first: "catFirst", main: "catMain", dessert: "catDessert", "finger food": "catFinger" };
  const catRaw = (sheet.category || "").toLowerCase();
  const categoryLabel = CAT_KEY[catRaw] ? t(CAT_KEY[catRaw]) : sheet.category;

  return (
    <View style={styles.container}>
      {/* Sticky header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="back-button" onPress={() => router.back()} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable testID="translate-button" style={styles.headerPill} onPress={() => { Haptics.selectionAsync(); setLangOpen(true); }}>
            <Feather name="globe" size={15} color={colors.onSurface} />
            <Text style={styles.headerPillText}>{currentLangLabel}</Text>
          </Pressable>
          <Pressable testID="share-button" style={styles.iconPill} onPress={onShare} disabled={sharing}>
            <Feather name={sharing ? "loader" : "share-2"} size={16} color={colors.onSurface} />
          </Pressable>
          <Pressable testID="print-button" style={styles.printBtn} onPress={onPrint}>
            <Feather name="printer" size={16} color={colors.onBrand} />
            <Text style={styles.printText}>{t("print")}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing["2xl"] }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <Image source={heroImg} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          <LinearGradient colors={["rgba(44,42,40,0.1)", "rgba(44,42,40,0.85)"]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroText}>
            <Text style={styles.category}>{categoryLabel?.toUpperCase()}</Text>
            <Text style={styles.dishTitle}>{sheet.dish_name}</Text>
          </View>
        </View>

        <View style={styles.bodyPad}>
          {/* "Why this dish" + propose another (ingredients mode) */}
          {fromIngredients && (sheet.proposed_reason || true) ? (
            <View style={styles.proposeCard} testID="propose-card">
              {sheet.proposed_reason ? (
                <>
                  <Text style={styles.proposeLabel}>{t("whyThisDish")}</Text>
                  <Text style={[styles.proposeReason, alignText]}>{sheet.proposed_reason}</Text>
                </>
              ) : null}
              <Pressable testID="propose-another-button" style={[styles.proposeBtn, regenerating && { opacity: 0.6 }]} onPress={onProposeAnother} disabled={regenerating}>
                <Feather name="refresh-cw" size={15} color={colors.brand} />
                <Text style={styles.proposeBtnText}>{t("proposeAnother")}</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Stat cards */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>{t("difficulty")}</Text>
              <Dots n={sheet.execution_difficulty?.level || 0} max={5} />
              <Text style={styles.statReason}>{sheet.execution_difficulty?.reason}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>{t("sourcing")}</Text>
              <Dots n={sheet.sourcing_difficulty || 0} max={4} />
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>{t("totalTime")}</Text>
              <Text style={styles.statBig}>{sheet.total_time}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>{t("portions")}</Text>
              <Text style={styles.statBig}>{covers}</Text>
            </View>
          </ScrollView>

          {/* Live rescale */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("rescale")}</Text>
            <View style={[styles.rowBetween, { marginTop: spacing.md }]}>
              <Text style={styles.label}>{t("coversLabel")}</Text>
              <CoversInput value={covers} onChange={setCovers} testID="rescale" />
            </View>
            <View style={styles.segmented}>
              {[{ k: "plated", label: t("plated") }, { k: "buffet", label: t("buffet") }, { k: "finger food", label: t("finger") }].map((o) => (
                <Pressable key={o.k} testID={`rescale-service-${o.k}`} onPress={() => { Haptics.selectionAsync(); setService(o.k); }} style={[styles.segment, service === o.k && styles.segmentActive]}>
                  <Text style={[styles.segmentText, service === o.k && styles.segmentTextActive]}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
            {service === "buffet" && (
              <View style={styles.infoBanner} testID="buffet-banner">
                <Feather name="info" size={14} color={colors.brandSecondary} />
                <Text style={styles.infoText}>Buffet portions reduced ~32.5% (rule applied).</Text>
              </View>
            )}
          </View>

          {/* Non-linear warning */}
          {nonLinear.length > 0 && (
            <View style={styles.warnBanner} testID="nonlinear-warning">
              <Feather name="alert-triangle" size={16} color={colors.warning} />
              <Text style={styles.warnText}>{t("nonLinearWarn")}: {nonLinear.map((i) => i.name).join(", ")}</Text>
            </View>
          )}

          {/* Ingredients */}
          <Text style={styles.sectionTitle}>{t("ingredients")}</Text>
          <Text style={styles.editHint}>{t("editHint")}</Text>
          <View style={styles.card}>
            {scaled.ingredients.map((ing, i) => (
              <View key={i} style={[styles.ingRow, i > 0 && styles.ingBorder]} testID={`ingredient-${i}`}>
                <View style={styles.ingNameCol}>
                  <Text style={[styles.ingName, alignText]}>{ing.name}{ing.non_linear ? "  ⚠︎" : ""}</Text>
                  <View style={styles.ingMeta}>
                    <Dots n={ing.sourcing_difficulty} max={4} />
                    {ing.alternative ? <Text style={styles.altText}>↳ {ing.alternative}</Text> : null}
                  </View>
                </View>
                <Text style={styles.ingQty}>{ing._qty} {ing.unit}</Text>
                <View style={styles.costCell}>
                  <Text style={styles.eurSign}>€</Text>
                  <TextInput
                    testID={`ingredient-cost-${i}`}
                    style={styles.costInput}
                    value={ing._cost.toFixed(2)}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    onChangeText={(v) => {
                      const num = parseFloat(v.replace(",", "."));
                      if (!isNaN(num) && factor > 0) setOverrides((p) => ({ ...p, [i]: num / factor }));
                    }}
                  />
                </View>
              </View>
            ))}
          </View>

          {/* Cost summary */}
          <View style={[styles.card, styles.costCard]}>
            <View style={styles.costItem}>
              <Text style={styles.costItemLabel}>{t("costPerPortion")}</Text>
              <Text style={styles.costItemValue} testID="cost-per-portion">{eur(scaled.perPortion)}</Text>
            </View>
            <View style={styles.costDivider} />
            <View style={styles.costItem}>
              <Text style={styles.costItemLabel}>{t("foodCost")}</Text>
              <Text style={styles.costItemValue}>{targetCost}%</Text>
            </View>
            <View style={styles.costDivider} />
            <View style={styles.costItem}>
              <Text style={styles.costItemLabel}>{t("sellingPrice")}</Text>
              <Text style={[styles.costItemValue, { color: colors.brand }]} testID="selling-price">{eur(scaled.price)}</Text>
            </View>
          </View>

          {/* Allergens */}
          <Text style={styles.sectionTitle}>{t("allergensPresent")}</Text>
          {sheet.allergens?.length ? (
            <View style={styles.allergenWrap}>
              {sheet.allergens.map((a, i) => (
                <View key={i} style={styles.allergenChip} testID={`allergen-chip-${i}`}>
                  <Feather name="alert-circle" size={12} color={colors.error} />
                  <Text style={styles.allergenText}>{a}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.muted}>{t("noAllergens")}</Text>
          )}

          {/* Method */}
          <Text style={styles.sectionTitle}>{t("method")}</Text>
          <View style={styles.card}>
            <Text style={styles.subHead}>{t("miseEnPlace")}</Text>
            {sheet.method?.mise_en_place?.map((m, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={styles.bullet} />
                <Text style={[styles.stepText, alignText]}>{m}</Text>
              </View>
            ))}
            <Text style={[styles.subHead, { marginTop: spacing.md }]}>{t("cooking")}</Text>
            {sheet.method?.cooking?.map((c, i) => (
              <View key={i} style={styles.cookStep} testID={`cook-step-${i}`}>
                <Text style={styles.stepIndex}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepText, alignText]}>{c.step}</Text>
                  <View style={styles.cookMeta}>
                    {!!c.temperature && <View style={styles.metaPill}><Feather name="thermometer" size={11} color={colors.brandSecondary} /><Text style={styles.metaPillText}>{c.temperature}</Text></View>}
                    {!!c.time && <View style={styles.metaPill}><Feather name="clock" size={11} color={colors.brandSecondary} /><Text style={styles.metaPillText}>{c.time}</Text></View>}
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Equipment accordion */}
          <Accordion title={t("equipment")} icon="tool" testID="equipment-accordion">
            <Text style={styles.subHead}>{t("fixedKitchen")}</Text>
            {sheet.equipment?.fixed?.map((e, i) => <Text key={i} style={styles.listItem}>• {e}</Text>)}
            <Text style={[styles.subHead, { marginTop: spacing.sm }]}>{t("mobileCatering")}</Text>
            {sheet.equipment?.mobile?.map((e, i) => <Text key={i} style={styles.listItem}>• {e}</Text>)}
          </Accordion>

          {/* HACCP accordion */}
          <Accordion title={t("haccp")} icon="shield" testID="haccp-accordion">
            <Text style={styles.haccpLine}><Text style={styles.haccpKey}>{t("coreTemp")}: </Text>{sheet.haccp?.core_temp}</Text>
            <Text style={styles.haccpLine}><Text style={styles.haccpKey}>{t("blastChill")}: </Text>{sheet.haccp?.blast_chill ? t("yes") : t("no")} {sheet.haccp?.blast_chill_note ? `— ${sheet.haccp.blast_chill_note}` : ""}</Text>
            <Text style={styles.haccpLine}><Text style={styles.haccpKey}>{t("storage")}: </Text>{sheet.haccp?.storage} ({sheet.haccp?.storage_duration})</Text>
            <Text style={styles.haccpLine}><Text style={styles.haccpKey}>{t("regeneration")}: </Text>{sheet.haccp?.regeneration}</Text>
          </Accordion>

          {/* Execution */}
          <Text style={styles.sectionTitle}>{t("executionSec")}</Text>
          <View style={styles.card}>
            <Text style={styles.subHead}>{t("platingSvc")}</Text>
            <Text style={[styles.bodyText, alignText]}>{sheet.execution?.plated}</Text>
            <Text style={[styles.subHead, { marginTop: spacing.md }]}>{t("buffetSvc")}</Text>
            <Text style={[styles.bodyText, alignText]}>{sheet.execution?.buffet?.container}</Text>
            <View style={styles.holdRow}>
              <View style={styles.holdPill}><Feather name="box" size={12} color={colors.brandSecondary} /><Text style={styles.holdText}>{sheet.execution?.buffet?.holding}</Text></View>
              <View style={styles.holdPill}><Feather name="clock" size={12} color={colors.brandSecondary} /><Text style={styles.holdText}>{sheet.execution?.buffet?.max_exposure}</Text></View>
            </View>
          </View>

          {/* Prep plan */}
          {sheet.prep_plan?.length ? (
            <>
              <Text style={styles.sectionTitle}>{t("prepPlan")}</Text>
              <View style={styles.card}>
                {sheet.prep_plan.map((p, i) => (
                  <View key={i} style={styles.stepRow}><View style={styles.bullet} /><Text style={[styles.stepText, alignText]}>{p}</Text></View>
                ))}
              </View>
            </>
          ) : null}

          {/* Rules applied */}
          {sheet.rules_applied?.length ? (
            <View style={[styles.card, { backgroundColor: colors.surfaceTertiary }]}>
              <View style={styles.rowCenter}><Feather name="check-circle" size={16} color={colors.success} /><Text style={styles.cardTitle}>{t("rulesApplied")}</Text></View>
              {sheet.rules_applied.map((r, i) => (
                <View key={i} style={styles.stepRow}><Feather name="check" size={14} color={colors.success} /><Text style={[styles.stepText, alignText]}>{r}</Text></View>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Translating overlay */}
      {(translating || regenerating) && (
        <View style={styles.overlay} testID="translating-overlay">
          <ActivityIndicator size="large" color={colors.onSurfaceInverse} />
          <Text style={styles.overlayText}>{regenerating ? t("generating") : t("translating")}</Text>
        </View>
      )}

      {/* Language modal for content translation */}
      <Modal visible={langOpen} transparent animationType="fade" onRequestClose={() => setLangOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLangOpen(false)}>
          <Pressable style={styles.langSheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.langTitle}>{t("translate")}</Text>
            <ScrollView style={{ maxHeight: 380 }}>
              {LANGS.map((l) => (
                <Pressable key={l.code} testID={`content-lang-${l.code}`} style={[styles.langRow, l.code === appLang && styles.langRowActive]} onPress={() => onTranslate(l.code)}>
                  <Text style={[styles.langRowText, l.code === appLang && { fontWeight: "700", color: colors.brand }]}>{l.label}</Text>
                  {l.code === appLang && <Feather name="check" size={18} color={colors.brand} />}
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function buildHtml(sheet: Sheet, scaled: any, covers: number, service: string, targetCost: number) {
  const ing = scaled.ingredients.map((i: any) => `<tr><td>${i.name}${i.non_linear ? " ⚠" : ""}</td><td>${i._qty} ${i.unit}</td><td>€${i._cost.toFixed(2)}</td></tr>`).join("");
  const cook = sheet.method?.cooking?.map((c: any, n: number) => `<li><b>${n + 1}.</b> ${c.step} <i>${c.temperature || ""} ${c.time || ""}</i></li>`).join("") || "";
  const mise = sheet.method?.mise_en_place?.map((m) => `<li>${m}</li>`).join("") || "";
  return `<html><head><meta charset="utf-8"/><style>
    body{font-family:Georgia,serif;color:#2C2A28;padding:28px;line-height:1.45}
    h1{font-size:26px;margin:0}h2{font-size:15px;border-bottom:2px solid #A64B2A;padding-bottom:4px;margin-top:22px;color:#A64B2A;text-transform:uppercase;letter-spacing:1px}
    .meta{color:#606F49;font-size:13px;margin-top:4px}
    table{width:100%;border-collapse:collapse;font-size:13px}td{padding:6px 4px;border-bottom:1px solid #E0D7CD}
    ul,ol{padding-left:18px;font-size:13px}li{margin-bottom:5px}
    .box{background:#F0EBE1;padding:10px 14px;border-radius:8px;font-size:13px;margin-top:8px}
    .cost{font-size:15px;font-weight:bold}</style></head><body>
    <h1>${sheet.dish_name}</h1>
    <div class="meta">${sheet.category?.toUpperCase()} · ${covers} covers · ${service} · ${sheet.total_time}</div>
    <h2>Ingredients</h2><table>${ing}</table>
    <div class="box cost">Cost/portion €${scaled.perPortion.toFixed(2)} · Food cost ${targetCost}% · Price €${scaled.price.toFixed(2)}</div>
    ${sheet.allergens?.length ? `<h2>Allergens</h2><p>${sheet.allergens.join(", ")}</p>` : ""}
    <h2>Mise en place</h2><ul>${mise}</ul>
    <h2>Method</h2><ol style="list-style:none;padding-left:0">${cook}</ol>
    <h2>HACCP</h2><div class="box">Core temp: ${sheet.haccp?.core_temp} · Blast chill: ${sheet.haccp?.blast_chill ? "Yes" : "No"} · Storage: ${sheet.haccp?.storage} (${sheet.haccp?.storage_duration}) · Regeneration: ${sheet.haccp?.regeneration}</div>
    <h2>Execution — Plated</h2><p>${sheet.execution?.plated || ""}</p>
    <h2>Execution — Buffet</h2><p>${sheet.execution?.buffet?.container || ""} · ${sheet.execution?.buffet?.holding || ""} · ${sheet.execution?.buffet?.max_exposure || ""}</p>
    </body></html>`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl, backgroundColor: colors.surface },
  loadingText: { fontFamily: body, fontSize: font.base, color: colors.onSurfaceTertiary },
  errorText: { fontFamily: body, fontSize: font.lg, color: colors.onSurface, textAlign: "center" },
  retryBtn: { backgroundColor: colors.brand, paddingHorizontal: spacing.xl, height: 48, borderRadius: radius.md, justifyContent: "center" },
  retryText: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.onBrand },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, zIndex: 10 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  headerPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary },
  headerPillText: { fontFamily: body, fontSize: font.sm, fontWeight: "700", color: colors.onSurface },
  iconPill: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" },
  printBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, backgroundColor: colors.brand },
  printText: { fontFamily: body, fontSize: font.sm, fontWeight: "700", color: colors.onBrand },
  hero: { height: 200, justifyContent: "flex-end" },
  heroText: { padding: spacing.lg },
  category: { fontFamily: body, fontSize: font.sm, fontWeight: "700", letterSpacing: 2, color: colors.brandTertiary },
  dishTitle: { fontFamily: display, fontSize: font["3xl"], fontWeight: "700", color: colors.onSurfaceInverse, marginTop: 4 },
  bodyPad: { padding: spacing.lg, gap: spacing.md },
  proposeCard: { backgroundColor: colors.surfaceTertiary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  proposeLabel: { fontFamily: body, fontSize: font.sm, fontWeight: "800", color: colors.brandSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  proposeReason: { fontFamily: body, fontSize: font.base, color: colors.onSurface, lineHeight: 21, fontStyle: "italic" },
  proposeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 46, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.brand, backgroundColor: colors.surface, marginTop: spacing.xs },
  proposeBtnText: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.brand },
  statRow: { gap: spacing.md, paddingRight: spacing.lg },
  statCard: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, minWidth: 120, gap: 6 },
  statLabel: { fontFamily: body, fontSize: font.sm, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  statReason: { fontFamily: body, fontSize: 11, color: colors.onSurfaceTertiary, maxWidth: 150 },
  statBig: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontFamily: body, fontSize: font.lg, fontWeight: "700", color: colors.onSurface },
  accHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  label: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.onSurface },
  stepper: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  stepBtn: { width: 36, height: 36, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.brand, alignItems: "center", justifyContent: "center" },
  stepValue: { fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onSurface, minWidth: 24, textAlign: "center" },
  segmented: { flexDirection: "row", backgroundColor: colors.surfaceTertiary, borderRadius: radius.md, padding: 4, gap: 4, marginTop: spacing.md },
  segment: { flex: 1, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  segmentActive: { backgroundColor: colors.brand },
  segmentText: { fontFamily: body, fontSize: font.sm, fontWeight: "700", color: colors.onSurfaceTertiary },
  segmentTextActive: { color: colors.onBrand },
  infoBanner: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.md, backgroundColor: colors.brandTertiary, padding: spacing.sm, borderRadius: radius.sm },
  infoText: { fontFamily: body, fontSize: font.sm, color: colors.onBrandTertiary, flex: 1 },
  warnBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FBEEDD", padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.warning },
  warnText: { fontFamily: body, fontSize: font.sm, color: "#8A5A1B", flex: 1, fontWeight: "600" },
  sectionTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface, marginTop: spacing.sm },
  editHint: { fontFamily: body, fontSize: font.sm, color: colors.muted, marginTop: -spacing.xs },
  ingRow: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.md, gap: spacing.sm },
  ingBorder: { borderTopWidth: 1, borderTopColor: colors.divider },
  ingNameCol: { flex: 1, minWidth: 120, paddingRight: spacing.sm },
  ingName: { fontFamily: body, fontSize: font.base, fontWeight: "600", color: colors.onSurface, flexWrap: "wrap" },
  ingMeta: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 4 },
  altText: { fontFamily: body, fontSize: 11, color: colors.brandSecondary, fontStyle: "italic", flexShrink: 1 },
  ingQty: { fontFamily: body, fontSize: font.base, fontWeight: "600", color: colors.onSurfaceTertiary, width: 54, flexShrink: 0, textAlign: "right" },
  costCell: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", backgroundColor: colors.surfaceTertiary, borderRadius: radius.sm, paddingHorizontal: 6, width: 72, flexShrink: 0 },
  eurSign: { fontFamily: body, fontSize: font.sm, color: colors.muted },
  costInput: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.brand, paddingVertical: 6, width: 48, flexShrink: 0, textAlign: "right" },
  costCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surfaceInverse },
  costItem: { flex: 1, alignItems: "center", gap: 4 },
  costItemLabel: { fontFamily: body, fontSize: 11, color: colors.brandTertiary, textAlign: "center" },
  costItemValue: { fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onSurfaceInverse },
  costDivider: { width: 1, height: 36, backgroundColor: "rgba(255,255,255,0.15)" },
  allergenWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  allergenChip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#F7E4E1", paddingHorizontal: spacing.md, height: 34, borderRadius: radius.pill },
  allergenText: { fontFamily: body, fontSize: font.sm, fontWeight: "600", color: colors.error },
  muted: { fontFamily: body, fontSize: font.base, color: colors.muted },
  subHead: { fontFamily: body, fontSize: font.sm, fontWeight: "800", color: colors.brand, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: spacing.sm },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, marginBottom: spacing.sm },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brandSecondary, marginTop: 7 },
  stepText: { fontFamily: body, fontSize: font.base, color: colors.onSurface, flex: 1, lineHeight: 21 },
  cookStep: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  stepIndex: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.brand, minWidth: 22 },
  cookMeta: { flexDirection: "row", gap: spacing.sm, marginTop: 6, flexWrap: "wrap" },
  metaPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.surfaceTertiary, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill },
  metaPillText: { fontFamily: body, fontSize: 11, fontWeight: "700", color: colors.brandSecondary },
  listItem: { fontFamily: body, fontSize: font.base, color: colors.onSurface, lineHeight: 22 },
  haccpLine: { fontFamily: body, fontSize: font.base, color: colors.onSurface, lineHeight: 22 },
  haccpKey: { fontWeight: "800", color: colors.brand },
  bodyText: { fontFamily: body, fontSize: font.base, color: colors.onSurface, lineHeight: 22 },
  holdRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  holdPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.surfaceTertiary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  holdText: { fontFamily: body, fontSize: font.sm, fontWeight: "600", color: colors.brandSecondary },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(44,42,40,0.75)", alignItems: "center", justifyContent: "center", gap: spacing.md },
  overlayText: { fontFamily: body, fontSize: font.lg, color: colors.onSurfaceInverse, fontWeight: "600" },
  backdrop: { flex: 1, backgroundColor: "rgba(44,42,40,0.45)", justifyContent: "flex-end" },
  langSheet: { backgroundColor: colors.surfaceSecondary, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing["2xl"] },
  langTitle: { fontFamily: body, fontSize: font.lg, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md },
  langRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderRadius: radius.md },
  langRowActive: { backgroundColor: colors.brandTertiary },
  langRowText: { fontFamily: body, fontSize: font.lg, color: colors.onSurface },
});
