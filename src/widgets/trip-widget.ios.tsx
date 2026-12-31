import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

// Goreli yol sart: derlemede bos durumu widget'a gomen adim (expo-widgets layout registry) `@/`
// takma adini cozmez, bos modul koyar; widget uygulama hic acilmadan verisiz kalirdi.
import { EMPTY_WIDGET, type TripWidgetProps } from '../lib/widget-data';

function TripWidget(received: TripWidgetProps, environment: WidgetEnvironment) {
  'widget';
  // Yalnizca bu fonksiyonun govdesi widget'a tasinir; sabitler burada tanimlanmali.
  // Veri hic gelmediyse bos durum cizilir; metinler EMPTY_WIDGET ile ayni (testte karsilastirilir).
  const props: TripWidgetProps = received?.rows
    ? received
    : {
        title: 'HavaTakip',
        subtitle: 'Bir yolculuk planlayın\nPlan a trip',
        status: '',
        severity: 'unknown',
        rows: [],
        updated: '',
      };
  // colors.ts ile ayni degerler (testte karsilastirilir).
  const light = {
    text: '#33204F',
    textSecondary: '#6B5A78',
    backgroundElement: '#FFFFFF',
    good: '#1F7A4A',
    caution: '#A34A06',
    danger: '#C62828',
    unknown: '#6B5A78',
  };
  const dark = {
    text: '#FFFFFF',
    textSecondary: '#B9AFC4',
    backgroundElement: '#2B1D38',
    good: '#6FCF97',
    caution: '#FF9F5A',
    danger: '#FF8A80',
    unknown: '#B9AFC4',
  };
  const theme = environment.colorScheme === 'dark' ? dark : light;
  // Isaret derece bilgisinden secilir: eski surumun kaydettigi yolculukta ayri bir alan olmaz.
  const signs = { good: '', caution: '⚠️ ', danger: '🛑 ', unknown: '' };
  const small = environment.widgetFamily === 'systemSmall';
  return (
    <VStack
      alignment="leading"
      spacing={4}
      modifiers={[
        containerBackground(theme.backgroundElement, 'widget'),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
      ]}>
      <Text
        modifiers={[
          font({ size: 15, weight: 'bold' }),
          foregroundStyle(theme.text),
          lineLimit(1),
          minimumScaleFactor(0.7),
        ]}>
        {props.title}
      </Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(theme.textSecondary)]}>{props.subtitle}</Text>
      {props.status ? (
        <Text
          modifiers={[
            font({ size: 13, weight: 'semibold' }),
            foregroundStyle(theme[props.severity]),
            lineLimit(1),
            minimumScaleFactor(0.7),
          ]}>
          {props.status}
        </Text>
      ) : null}
      <Spacer minLength={0} />
      {small ? (
        <VStack alignment="leading" spacing={2}>
          {props.rows.slice(0, 2).map((row, i) => (
            <Text key={i} modifiers={[font({ size: 14, weight: 'medium' }), foregroundStyle(theme.text)]}>
              {`${row.time}  ${row.icon} ${row.temperature}`}
            </Text>
          ))}
        </VStack>
      ) : (
        <HStack spacing={0}>
          {props.rows.map((row, i) => (
            <VStack key={i} spacing={2} modifiers={[frame({ maxWidth: Infinity })]}>
              <Text
                modifiers={[
                  font({ size: 11 }),
                  foregroundStyle(theme.textSecondary),
                  lineLimit(1),
                  minimumScaleFactor(0.7),
                ]}>
                {`${signs[row.severity]}${row.time}`}
              </Text>
              <Text modifiers={[font({ size: 20 }), foregroundStyle(theme.text)]}>{row.icon}</Text>
              <Text
                modifiers={[
                  font({ size: 13, weight: 'semibold' }),
                  foregroundStyle(theme[row.severity]),
                ]}>
                {row.temperature}
              </Text>
            </VStack>
          ))}
        </HStack>
      )}
      {props.updated ? (
        <Text
          modifiers={[
            font({ size: 10 }),
            foregroundStyle(theme.textSecondary),
            lineLimit(1),
            minimumScaleFactor(0.7),
          ]}>
          {props.updated}
        </Text>
      ) : null}
    </VStack>
  );
}

export default createWidget('TripWidget', TripWidget, EMPTY_WIDGET);
