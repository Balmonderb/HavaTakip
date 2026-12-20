import { StyleSheet, View, type ColorValue } from 'react-native';

type Props = {
  color: ColorValue;
  /** Dinlerken kapsul dolu cizilir. */
  filled?: boolean;
};

const SIZE = 20;
// Tam sayi: kenarliklar ve sap ayni cihaz piksellerine yuvarlanir.
const STROKE = 2;

/**
 * Ince cizgili mikrofon simgesi: kapsul, U seklinde ayak ve kisa sap. Yazi tipi ya da SVG paketi
 * gerektirmeden iOS, Android ve web'de ayni gorunur; rengi temadan gelir.
 */
export function MicIcon({ color, filled = false }: Props) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.icon}>
      <View style={[styles.capsule, { borderColor: color }, filled && { backgroundColor: color }]} />
      <View style={[styles.stand, { borderColor: color }]} />
      <View style={[styles.stem, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: SIZE, height: SIZE, alignItems: 'center' },
  capsule: { position: 'absolute', top: 1, width: 8, height: 12, borderRadius: 4, borderWidth: STROKE },
  stand: {
    position: 'absolute',
    top: 7,
    width: 14,
    height: 9,
    borderWidth: STROKE,
    borderTopWidth: 0,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
  },
  stem: { position: 'absolute', top: 16, width: STROKE, height: 3 },
});
