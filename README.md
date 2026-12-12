# HavaTakip
Yol rotası icin hava takip uygulaması

Başlangıç, varış ve kalkış zamanını alır; rotanın her noktası için **oraya varılacak saatteki**
hava tahminini harita üzerinde gösterir. Expo (React Native + TypeScript) ile iOS ve Android
için geliştirilir.

## Kurulum

Gereken: Node.js ve telefonda [Expo Go](https://expo.dev/go).

```bash
npm install
npm start
```

Terminaldeki QR kodu telefonla okutun (iOS: Kamera, Android: Expo Go).
Telefon ve bilgisayar aynı Wi-Fi ağında olmalıdır.

Proje Expo SDK 58 kullanır. Expo Go "incompatible" hatası verirse mağazadaki sürüm
SDK 58'i desteklemiyordur; o durumda `npm run web` ile tarayıcıda çalıştırın veya
[development build](https://docs.expo.dev/develop/development-builds/introduction/) kullanın.

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm start` | Geliştirme sunucusunu başlatır |
| `npm run web` | Uygulamayı tarayıcıda açar |
| `npm run typecheck` | TypeScript kontrolü (ilk kez `npm start` çalıştırdıktan sonra) |
| `npx expo install <paket>` | SDK ile uyumlu paket ekler (`npm install <paket>` yerine) |
| `npm test` | Link çözme, zaman ve hava mantığının testleri |
| `npm run lint` | Kod kontrolü |

## Servisler ve API anahtarları

Uygulama anahtarsız çalışır. Anahtar eklemek için `.env.example` dosyasını `.env` olarak kopyalayın.

| İş | Servis |
| --- | --- |
| Rota | `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY` varsa Google (trafik dahil); yoksa veya hata verirse OSRM |
| Harita | iOS: Apple Haritalar, Android: Google Haritalar, web: OpenStreetMap |
| Yer arama | Photon (OpenStreetMap) |
| Hava | Open-Meteo |

OSRM, Photon ve Open-Meteo'nun ücretsiz sunucuları geliştirme ve düşük kullanım içindir;
uygulamayı yayınlamadan önce kullanım koşullarına bakın.

## Google Haritalar'dan rota paylaşma

Google Haritalar'da yol tarifini açın, **Paylaş** deyip HavaTakip'i seçin. Paylaş menüsünde
görünmek Expo Go'da mümkün değildir, [development build](https://docs.expo.dev/develop/development-builds/introduction/)
gerekir. Expo Go'da linki kopyalayıp formdaki kutuya yapıştırın.

Linkten duraklar ve geçiş noktaları alınır, rota yeniden hesaplanır. Haritalar'da seçilen
alternatif yol linkte geçiş noktası olarak yer almıyorsa farklı bir yol çıkabilir.

Android development build'de harita için `GOOGLE_MAPS_ANDROID_API_KEY` gerekir.

## Dil

Türkçe ve İngilizce. İlk açılışta telefonun dili kullanılır; üstteki **TR / EN** düğmesiyle
değişir ve seçim hatırlanır. Metinler `src/lib/strings.ts` dosyasındadır.

## Widget

Ana ekran widget'i son planlanan yolculuğu ve yol üzerindeki havayı gösterir. iOS'ta yolculuk
ilerledikçe geçilen noktalar düşer; Android'de uygulamada yeni sonuç açılana kadar aynı kalır.
Tahmin yalnızca uygulamada yolculuk yeniden hesaplanınca yenilenir.

Widget Expo Go'da çalışmaz, development build gerekir.

## Logo

Kaynak `assets/logo/pin.svg`; `assets/images/` altındaki ikonlar bundan üretilmiştir.

## Klasörler

- `src/app/`: ekranlar (Expo Router; her dosya bir ekran)
- `src/lib/`: rota, hava, link çözme ve zaman hesabı (arayüzden bağımsız)
- `src/components/`: ortak bileşenler
- `src/widgets/`: ana ekran widget'i (iOS ve Android)
- `src/hooks/`, `src/constants/`: hook'lar ve tema
- `assets/`: ikon ve görseller
- `tests/`: testler
- `app.json`, `app.config.js`: uygulama ayarları
