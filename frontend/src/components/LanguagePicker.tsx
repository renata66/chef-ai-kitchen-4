import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, radius, spacing, font, body } from "@/src/theme";
import { LANGS } from "@/src/i18n";
import { useLang } from "@/src/LangContext";

export default function LanguagePicker({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const current = LANGS.find((l) => l.code === lang);

  return (
    <>
      <Pressable
        testID="language-selector-button"
        onPress={() => {
          Haptics.selectionAsync();
          setOpen(true);
        }}
        style={[styles.trigger, dark && { backgroundColor: "rgba(255,255,255,0.16)" }]}
      >
        <Feather name="globe" size={16} color={dark ? colors.onSurfaceInverse : colors.onSurface} />
        <Text style={[styles.triggerText, dark && { color: colors.onSurfaceInverse }]}>
          {current?.code.toUpperCase()}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.title}>{t("chooseLanguage")}</Text>
            <ScrollView style={{ maxHeight: 380 }}>
              {LANGS.map((l) => (
                <Pressable
                  key={l.code}
                  testID={`language-option-${l.code}`}
                  style={[styles.row, l.code === lang && styles.rowActive]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setLang(l.code);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.rowText, l.code === lang && styles.rowTextActive]}>{l.label}</Text>
                  {l.code === lang && <Feather name="check" size={18} color={colors.brand} />}
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary },
  triggerText: { fontFamily: body, fontSize: font.sm, fontWeight: "700", color: colors.onSurface },
  backdrop: { flex: 1, backgroundColor: "rgba(44,42,40,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.surfaceSecondary, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing["2xl"] },
  title: { fontFamily: body, fontSize: font.lg, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderRadius: radius.md },
  rowActive: { backgroundColor: colors.brandTertiary },
  rowText: { fontFamily: body, fontSize: font.lg, color: colors.onSurface },
  rowTextActive: { color: colors.onBrandTertiary, fontWeight: "700" },
});
