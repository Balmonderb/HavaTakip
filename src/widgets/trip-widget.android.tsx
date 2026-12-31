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
  return (
    <Column modifiers={[fillMaxSize(), background(theme.backgroundElement), paddingAll(14)]}>
      <Text color={theme.text} maxLines={1} style={{ fontSize: 16, fontWeight: 'bold' }}>
        {props.title}
      </Text>
      <Text color={theme.textSecondary} style={{ fontSize: 12 }}>
        {props.subtitle}
      </Text>
      {props.status ? (
        <Text color={theme[props.severity]} maxLines={1} style={{ fontSize: 14, fontWeight: 'bold' }}>
          {props.status}
        </Text>
      ) : null}
      <Spacer modifiers={[height(8)]} />
      <Row>
        {props.rows.slice(0, 4).map((row, i) => (
          <Column key={i} modifiers={[width(60)]}>
            <Text color={theme.textSecondary} style={{ fontSize: 12 }}>
              {`${signs[row.severity]}${row.time}`}
            </Text>
            <Text color={theme[row.severity]} style={{ fontSize: 15, fontWeight: 'bold' }}>
              {`${row.icon} ${row.temperature}`}
            </Text>
          </Column>
        ))}
      </Row>
      {props.updated ? (
        <Text color={theme.textSecondary} maxLines={1} style={{ fontSize: 11 }}>
          {props.updated}
        </Text>
      ) : null}
    </Column>
  );
}

export default createWidget('TripWidget', TripWidget, EMPTY_WIDGET);
