import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import { colors, spacing, radius, font, display, body, shadow } from "@/src/theme";
import { useLang } from "@/src/LangContext";
import { getFamilyRecipes, getSheet } from "@/src/api";
import { getMyRecipes } from "@/src/myrecipes";
import CoversInput from "@/src/components/CoversInput";

type Item = { id: string; name: string };

export default function EventMode() {
  const { t } = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [building, setBuilding] = useState(false);
  const [plan, setPlan] = useState<any>(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([getFamilyRecipes("en"), getMyRecipes()])
      .then(([f, m]) => {
        const list: Item[] = [
          ...f.recipes.map((r: any) => ({ id: r.id, name: r.dish_name })),
          ...m.map((r) => ({ id: r.id, name: r.name })),
        ];
        const seen = new Set<string>();
        setItems(list.filter((i) => (seen.has(i.id) ? false : seen.add(i.id))));
      })
      .finally(() => setLoading(false));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = (id: string) => {
    Haptics.selectionAsync();
    setSelected((p) => {
      const next = { ...p };
      if (next[id] != null) delete next[id];
      else next[id] = 20;
      return next;
    });
    setPlan(null);
  };

  const selectedIds = Object.keys(selected);

  const build = async () => {
    if (selectedIds.length === 0) return;
    setBuilding(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const docs = await Promise.all(selectedIds.map((id) => getSheet(id)));
      const shopping: Record<string, { name: string; qty: number; unit: string; cost: number }> = {};
      const equipment = new Set<string>();
      const timeline: { dish: string; steps: string[] }[] = [];
      let total = 0;

      docs.forEach((doc, idx) => {
        const s = doc.sheet;
        const covers = selected[selectedIds[idx]];
        const factor = covers / (s.portions || 1);
        (s.ingredients || []).forEach((ing: any) => {
          const key = `${ing.name.toLowerCase()}|${ing.unit}`;
          if (!shopping[key]) shopping[key] = { name: ing.name, unit: ing.unit, qty: 0, cost: 0 };
          shopping[key].qty += (ing.quantity || 0) * factor;
          shopping[key].cost += (ing.cost || 0) * factor;
        });
        [...(s.equipment?.fixed || []), ...(s.equipment?.mobile || [])].forEach((e: string) => equipment.add(e));
        const steps = (s.prep_plan && s.prep_plan.length ? s.prep_plan : s.method?.mise_en_place) || [];
        timeline.push({ dish: s.dish_name, steps });
        total += (s.cost?.cost_per_portion || 0) * covers;
      });

      const shoppingList = Object.values(shopping).map((x) => ({ ...x, qty: Math.round(x.qty * 10) / 10, cost: Math.round(x.cost * 100) / 100 }));
      setPlan({ shoppingList, equipment: Array.from(equipment), timeline, total: Math.round(total * 100) / 100, covers: selected });
    } catch {} finally { setBuilding(false); }
  };

  const onPrint = async () => {
    if (!plan) return;
    const sl = plan.shoppingList.map((x: any) => `<tr><td>${x.name}</td><td>${x.qty} ${x.unit}</td><td>€${x.cost.toFixed(2)}</td></tr>`).join("");
    const eq = plan.equipment.map((e: string) => `<li>${e}</li>`).join("");
    const tl = plan.timeline.map((t: any) => `<h3>${t.dish}</h3><ul>${t.steps.map((s: string) => `<li>${s}</li>`).join("")}</ul>`).join("");
    await Print.printAsync({ html: `<html><head><meta charset="utf-8"/><style>body{font-family:Georgia,serif;color:#2C2A28;padding:24px}h1{color:#A64B2A}h2{border-bottom:2px solid #A64B2A;color:#A64B2A;text-transform:uppercase;font-size:14px;letter-spacing:1px;margin-top:20px}table{width:100%;border-collapse:collapse;font-size:13px}td{padding:6px;border-bottom:1px solid #ddd}.total{background:#F0EBE1;padding:10px;border-radius:8px;font-weight:bold}</style></head><body><h1>Event plan — Chef AI</h1><h2>Shopping list</h2><table>${sl}</table><div class="total">Total event cost: €${plan.total.toFixed(2)}</div><h2>Equipment</h2><ul>${eq}</ul><h2>Prep timeline</h2>${tl}</body></html>` });
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="back-button" onPress={() => router.back()} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("eventMode")}</Text>
        <View style={{ width: 22 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing["2xl"] }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 100, gap: spacing.md }} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>{t("selectSheets")}</Text>
          {items.length === 0 ? <Text style={styles.empty}>{t("emptyEvent")}</Text> : items.map((it) => {
            const on = selected[it.id] != null;
            return (
              <View key={it.id} style={[styles.card, on && styles.cardOn]} testID={`event-item-${it.id}`}>
                <Pressable style={styles.rowCenter} onPress={() => toggle(it.id)}>
                  <Feather name={on ? "check-square" : "square"} size={20} color={on ? colors.brand : colors.muted} />
                  <Text style={styles.name} numberOfLines={2}>{it.name}</Text>
                </Pressable>
                {on && (
                  <View style={styles.coversRow}>
                    <Text style={styles.coversLabel}>{t("eventCovers")}</Text>
                    <CoversInput value={selected[it.id]} onChange={(n) => { setSelected((p) => ({ ...p, [it.id]: n })); setPlan(null); }} testID={`event-covers-${it.id}`} />
                  </View>
                )}
              </View>
            );
          })}

          {plan && (
            <View style={{ gap: spacing.md }} testID="event-plan">
              <View style={styles.totalCard}>
                <Text style={styles.totalLabel}>{t("totalEventCost")}</Text>
                <Text style={styles.totalValue} testID="event-total">€{plan.total.toFixed(2)}</Text>
              </View>

              <Text style={styles.sectionTitle}>{t("shoppingList")}</Text>
              <View style={styles.panel}>
                {plan.shoppingList.map((x: any, i: number) => (
                  <View key={i} style={styles.slRow}>
                    <Text style={styles.slName}>{x.name}</Text>
                    <Text style={styles.slQty}>{x.qty} {x.unit}</Text>
                    <Text style={styles.slCost}>€{x.cost.toFixed(2)}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>{t("equipmentChecklist")}</Text>
              <View style={styles.panel}>
                {plan.equipment.map((e: string, i: number) => (
                  <View key={i} style={styles.checkRow}><Feather name="square" size={16} color={colors.brandSecondary} /><Text style={styles.checkText}>{e}</Text></View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>{t("prepTimeline")}</Text>
              <View style={styles.panel}>
                {plan.timeline.map((tl: any, i: number) => (
                  <View key={i} style={{ marginBottom: spacing.md }}>
                    <Text style={styles.tlDish}>{tl.dish}</Text>
                    {tl.steps.map((s: string, j: number) => (
                      <View key={j} style={styles.checkRow}><View style={styles.bullet} /><Text style={styles.checkText}>{s}</Text></View>
                    ))}
                  </View>
                ))}
              </View>

              <Pressable testID="event-print" style={styles.printBtn} onPress={onPrint}>
                <Feather name="printer" size={18} color={colors.onBrand} />
                <Text style={styles.printText}>{t("print")}</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      )}

      {selectedIds.length > 0 && !plan && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <Pressable testID="build-event-button" style={[styles.buildBtn, building && { opacity: 0.7 }]} onPress={build} disabled={building}>
            <Feather name={building ? "loader" : "layers"} size={18} color={colors.onBrand} />
            <Text style={styles.buildText}>{building ? "…" : `${t("buildEvent")} (${selectedIds.length})`}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  headerTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  sectionTitle: { fontFamily: display, fontSize: font.xl, fontWeight: "700", color: colors.onSurface },
  empty: { fontFamily: body, fontSize: font.base, color: colors.muted, fontStyle: "italic" },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  cardOn: { borderColor: colors.brand, borderWidth: 1.5 },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  name: { fontFamily: body, fontSize: font.base, fontWeight: "600", color: colors.onSurface, flex: 1 },
  coversRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: spacing.md },
  coversLabel: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.onSurfaceTertiary },
  totalCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surfaceInverse, borderRadius: radius.lg, padding: spacing.lg },
  totalLabel: { fontFamily: body, fontSize: font.base, color: colors.brandTertiary },
  totalValue: { fontFamily: display, fontSize: font["2xl"], fontWeight: "700", color: colors.onSurfaceInverse },
  panel: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  slRow: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider, gap: spacing.sm },
  slName: { fontFamily: body, fontSize: font.base, color: colors.onSurface, flex: 1 },
  slQty: { fontFamily: body, fontSize: font.base, fontWeight: "600", color: colors.onSurfaceTertiary, minWidth: 70, textAlign: "right" },
  slCost: { fontFamily: body, fontSize: font.base, fontWeight: "700", color: colors.brand, minWidth: 62, textAlign: "right" },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, marginBottom: spacing.sm },
  checkText: { fontFamily: body, fontSize: font.base, color: colors.onSurface, flex: 1, lineHeight: 20 },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brandSecondary, marginTop: 7 },
  tlDish: { fontFamily: body, fontSize: font.sm, fontWeight: "800", color: colors.brand, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: spacing.sm },
  printBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.brandSecondary, height: 52, borderRadius: radius.md },
  printText: { fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onBrand },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  buildBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.brand, height: 54, borderRadius: radius.md },
  buildText: { fontFamily: body, fontSize: font.lg, fontWeight: "800", color: colors.onBrand },
});
