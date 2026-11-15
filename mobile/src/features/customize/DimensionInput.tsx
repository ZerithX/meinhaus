import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/components/ui";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}

/** Stepper sederhana (tanpa dependensi slider native). */
export function DimensionInput({ label, value, min, max, step = 5, onChange }: Props) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={styles.btn} onPress={() => set(value - step)} accessibilityLabel={`Kurangi ${label}`}>
        <Text style={styles.btnText}>−</Text>
      </Pressable>
      <Text style={styles.value}>{value} cm</Text>
      <Pressable style={styles.btn} onPress={() => set(value + step)} accessibilityLabel={`Tambah ${label}`}>
        <Text style={styles.btnText}>+</Text>
      </Pressable>
      <Text style={styles.range}>{min}–{max}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  label: { width: 64, color: colors.fg },
  btn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  btnText: { fontSize: 20, color: colors.fg },
  value: { width: 64, textAlign: "center", fontWeight: "600", color: colors.fg },
  range: { color: colors.muted, fontSize: 12 },
});
