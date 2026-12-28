import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, height, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers';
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
  const colors = { good: '#2E8B57', caution: '#E08A00', danger: '#D32F2F', unknown: '#7A7F87' };
  const dark = environment.colorScheme === 'dark';
  const text = dark ? '#FFFFFF' : '#000000';
  const secondary = dark ? '#B0B4BA' : '#60646C';
  return (
    <Column modifiers={[fillMaxSize(), background(dark ? '#1C1D20' : '#FFFFFF'), paddingAll(14)]}>
      <Text color={text} maxLines={1} style={{ fontSize: 16, fontWeight: 'bold' }}>
        {props.title}
      </Text>
      <Text color={secondary} style={{ fontSize: 12 }}>
        {props.subtitle}
      </Text>
      {props.status ? (
        <Text color={colors[props.severity]} maxLines={1} style={{ fontSize: 14, fontWeight: 'bold' }}>
          {props.status}
        </Text>
      ) : null}
      <Spacer modifiers={[height(8)]} />
      <Row>
        {props.rows.slice(0, 4).map((row, i) => (
          <Column key={i} modifiers={[width(60)]}>
            <Text color={secondary} style={{ fontSize: 12 }}>
              {row.time}
            </Text>
            <Text color={colors[row.severity]} style={{ fontSize: 15, fontWeight: 'bold' }}>
              {`${row.icon} ${row.temperature}`}
            </Text>
          </Column>
        ))}
      </Row>
      {props.updated ? (
        <Text color={secondary} maxLines={1} style={{ fontSize: 11 }}>
          {props.updated}
        </Text>
      ) : null}
    </Column>
  );
}

export default createWidget('TripWidget', TripWidget, EMPTY_WIDGET);
