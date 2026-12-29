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
import { PlatformColor } from 'react-native';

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
  const colors = { good: '#2E8B57', caution: '#E08A00', danger: '#D32F2F', unknown: '#7A7F87' };
  const small = environment.widgetFamily === 'systemSmall';
  return (
    <VStack
      alignment="leading"
      spacing={4}
      modifiers={[
        containerBackground(PlatformColor('systemBackground'), 'widget'),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
      ]}>
      <Text modifiers={[font({ size: 15, weight: 'bold' }), lineLimit(1), minimumScaleFactor(0.7)]}>
        {props.title}
      </Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle('#7A7F87')]}>{props.subtitle}</Text>
      {props.status ? (
        <Text
          modifiers={[
            font({ size: 13, weight: 'semibold' }),
            foregroundStyle(colors[props.severity]),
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
            <Text key={i} modifiers={[font({ size: 14, weight: 'medium' })]}>
              {`${row.time}  ${row.icon} ${row.temperature}`}
            </Text>
          ))}
        </VStack>
      ) : (
        <HStack spacing={0}>
          {props.rows.map((row, i) => (
            <VStack key={i} spacing={2} modifiers={[frame({ maxWidth: Infinity })]}>
              <Text modifiers={[font({ size: 11 }), foregroundStyle('#7A7F87')]}>{row.time}</Text>
              <Text modifiers={[font({ size: 20 })]}>{row.icon}</Text>
              <Text
                modifiers={[
                  font({ size: 13, weight: 'semibold' }),
                  foregroundStyle(colors[row.severity]),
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
            foregroundStyle('#7A7F87'),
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
