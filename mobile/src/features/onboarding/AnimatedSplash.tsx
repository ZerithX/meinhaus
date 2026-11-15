// Splash beranimasi (Figma: section "01 · Splash (Hi-Fi)", frame 219:3 → 220:24 → 352:308 → 348:264).
// Urutan: 01 Memuat (meteran ditarik 0 → 1000 cm + garis progres terisi)
//         02 Siap → 03 Tarik Meteran (meteran kembali & hilang)
//         04 Logo Naik (identitas naik & memudar, overlay hilang → layar di bawahnya terlihat).
// Logo RUMAKU (mark + wordmark) diganti lockup meinhaus dari Logo_meinhaus.jpg.
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { fonts, palette } from "@/theme";

const assets = {
  tekstur: require("../../../assets/onboarding/tekstur-kayu.svg"),
  zonaBersih: require("../../../assets/onboarding/zona-bersih-identitas.svg"),
  tick: require("../../../assets/onboarding/meteran-tick.svg"),
  ujung: require("../../../assets/onboarding/ujung-meteran.svg"),
  logo: require("../../../assets/brand/logo-meinhaus.png"),
};

// Pita meteran di desain: 3652 px, angka tiap 20 cm (posisi "left" persis dari Figma).
const TAPE_WIDTH = 3652;
const LABEL_LEFTS = [
  4, 68, 140, 212, 284, 343, 426, 497, 569, 642, 702, 785, 857, 929, 1001, 1062, 1145, 1216, 1288, 1360,
  1422, 1505, 1576, 1648, 1720, 1782, 1865, 1936, 2009, 2081, 2142, 2225, 2296, 2368, 2441, 2503, 2585,
  2657, 2729, 2801, 2862, 2945, 3016, 3089, 3161, 3222, 3305, 3376, 3448, 3521, 3579,
];
const label = (i: number) => {
  const v = i * 20;
  if (v === 0) return "0";
  return v % 100 === 0 ? `${v} cm` : String(v);
};

// Lockup logo meinhaus (rasio file 1398×1037).
const LOGO_W = 170;
const LOGO_H = (LOGO_W * 1037) / 1398;

export function AnimatedSplash({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const sy = height / 852; // skala vertikal relatif frame Figma 393×852

  const pull = useRef(new Animated.Value(0)).current;      // 0 → 1: meteran ditarik
  const retract = useRef(new Animated.Value(0)).current;   // 0 → 1: meteran ditarik balik
  const rise = useRef(new Animated.Value(0)).current;      // 0 → 1: logo naik
  const fadeOut = useRef(new Animated.Value(1)).current;   // overlay

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.timing(pull, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.delay(250),
      Animated.timing(retract, { toValue: 1, duration: 350, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(rise, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(fadeOut, { toValue: 0, duration: 450, delay: 150, useNativeDriver: true }),
      ]),
    ]);
    anim.start(({ finished }) => finished && onFinish());
    return () => anim.stop();
  }, [pull, retract, rise, fadeOut, onFinish]);

  const tapeX = pull.interpolate({ inputRange: [0, 1], outputRange: [0, -(TAPE_WIDTH - width)] });
  const tapeRetractX = retract.interpolate({ inputRange: [0, 1], outputRange: [0, width] });
  const rulerOpacity = retract.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  // garis progres terisi dari kiri: geser bar selebar layar dari -width ke 0
  const progressX = pull.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] });
  const identityY = rise.interpolate({ inputRange: [0, 1], outputRange: [0, -120] });
  const identityOpacity = rise.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fadeOut }]} pointerEvents="auto"
                   accessibilityLabel="Memuat meinhaus">
      <Image source={assets.tekstur} style={StyleSheet.absoluteFill} contentFit="fill" />

      {/* Zona bersih di belakang meteran (blur 22 di Figma → gradien lembut) */}
      <LinearGradient
        colors={["rgba(255,253,250,0)", "rgba(255,253,250,0.9)", "rgba(255,253,250,0.9)", "rgba(255,253,250,0)"]}
        style={{ position: "absolute", left: 0, right: 0, top: 610 * sy, height: 140 * sy }}
      />

      {/* Identitas */}
      <Animated.View style={[styles.identity, { top: 285 * sy, transform: [{ translateY: identityY }], opacity: identityOpacity }]}>
        <Image source={assets.zonaBersih} style={styles.cleanZone} contentFit="fill" />
        <Image source={assets.logo} style={{ width: LOGO_W, height: LOGO_H }} contentFit="contain"
               accessibilityLabel="meinhaus" />
        <Text style={styles.tagline}>Impikan, visualisasikan, realisasikan.</Text>
      </Animated.View>

      {/* Meteran (progres) */}
      <Animated.View style={[styles.ruler, { top: 640 * sy, opacity: rulerOpacity, transform: [{ translateX: tapeRetractX }] }]}>
        <View style={[styles.window, { width }]}>
          <Animated.View style={[styles.tape, { transform: [{ translateX: tapeX }] }]}>
            <Image source={assets.tick} style={{ width: 3644, height: 14 }} contentFit="fill" />
            {LABEL_LEFTS.map((left, i) => (
              <Text key={left} style={[styles.tapeLabel, { left }]}>{label(i)}</Text>
            ))}
            <Image source={assets.ujung} style={styles.hook} contentFit="fill" />
          </Animated.View>
        </View>
        <View style={[styles.track, { width }]}>
          <Animated.View style={[styles.fill, { width, transform: [{ translateX: progressX }] }]} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: palette.bg, zIndex: 100, elevation: 100, overflow: "hidden" },
  identity: { position: "absolute", left: 0, right: 0, alignItems: "center", gap: 12 },
  cleanZone: { position: "absolute", width: 544, height: 474, top: -144, alignSelf: "center" },
  tagline: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: palette.inkMuted, textAlign: "center" },
  ruler: { position: "absolute", left: 0, right: 0, gap: 8 },
  window: { height: 38, overflow: "hidden" },
  tape: { position: "absolute", left: 0, top: 0, width: TAPE_WIDTH, height: 38 },
  tapeLabel: {
    position: "absolute", top: 22, fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: palette.inkMuted,
  },
  hook: { position: "absolute", left: 3637, top: -3, width: 16, height: 44 },
  track: { height: 4, backgroundColor: palette.border, overflow: "hidden" },
  fill: { height: 4, backgroundColor: palette.primary },
});
