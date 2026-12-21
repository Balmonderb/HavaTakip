# HavaTakip
Yol rotası icin hava takip uygulaması

Başlangıç, varış ve kalkış zamanını alır; rotanın her noktası için **oraya varılacak saatteki**
hava tahminini harita üzerinde gösterir. Expo (React Native + TypeScript) ile iOS ve Android
için geliştirilir.

## Kurulum

Gereken: Node.js 22.18+ (bkz. `.nvmrc`) ve telefonda [Expo Go](https://expo.dev/go).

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
| `npm test` | Link çözme, zaman, hava ve sesli giriş mantığının testleri |
| `npm run lint` | Kod kontrolü |

## Servisler ve API anahtarları

Uygulama anahtarsız çalışır. Anahtar eklemek için `.env.example` dosyasını `.env` olarak kopyalayın.

| İş | Servis |
| --- | --- |
| Rota | iPhone'da önce Apple Haritalar (MapKit, ücretsiz, anahtarsız); o olmazsa ya da iPhone dışında `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY` varsa Google; ikisi de olmazsa OSRM |
| Harita | iOS: Apple Haritalar, Android: Google Haritalar, web: OpenStreetMap |
| Yer arama | Photon (OpenStreetMap) |
| Hava | Open-Meteo |

OSRM, Photon ve Open-Meteo'nun ücretsiz sunucuları geliştirme ve düşük kullanım içindir;
uygulamayı yayınlamadan önce kullanım koşullarına bakın.

## Haritalar'dan rota paylaşma

Google Haritalar'da ya da Apple Haritalar'da yol tarifini açın, **Paylaş** deyip HavaTakip'i
seçin. Paylaş menüsünde görünmek Expo Go'da mümkün değildir, [development build](https://docs.expo.dev/develop/development-builds/introduction/)
gerekir. Expo Go'da linki kopyalayıp formdaki kutuya yapıştırın.

Linkte yolun kendisi değil yalnızca duraklar, geçiş noktaları ve "ücretli yol / otoyol /
feribot kullanma" tercihleri bulunur; yol HavaTakip'te yeniden hesaplanır:

- **iPhone (varsayılan, ücretsiz):** rota Apple Haritalar'ın motoruyla (MapKit) duraktan durağa
  hesaplanır. Apple Haritalar'da planlanan yolla aynı ya da çok yakın olur; linkte adıyla geçen
  duraklar Apple'ın aramasıyla bulunur, ücretli yol ve otoyoldan kaçınma uygulanır. Kod:
  `modules/apple-routing` (Swift, yalnızca iOS). Expo Go'da yoktur, development build gerekir.
- **Google anahtarıyla:** rota Google'dan alınır, Google Haritalar'daki yolla aynı ya da çok
  yakın olur. iPhone'da yalnızca Apple rota veremezse kullanılır (ücretli istek sayısı az kalsın
  diye); Android ve web'de anahtar varsa ilk seçenektir.
- **Android, Expo Go ve web (OSRM):** duraklardan geçilir ama aradaki yol farklı olabilir. OSRM'in
  ücretsiz sunucusu kaçınma tercihlerini desteklemez.

Sıra her zaman Apple → Google → OSRM'dir; bunun iki yan etkisi var. iPhone'da Google anahtarı
da varsa, gerçekten yol olmayan bir rotada (ör. denizle ayrılmış iki nokta) hata saklanmadığı
için kullanıcı plan bölümünde her yeni çeyrek saate geçtiğinde bir Apple, bir ücretli Google ve
bir OSRM isteği atılır. Linkten gelen "feribot kullanma" tercihi Apple'da uygulanamaz ve düşer;
arayüz bunu zaten gösterir. Android ve web etkilenmez: anahtar varsa Google, yoksa OSRM kullanılır.

Haritalar'da seçilen alternatif yol linkte geçiş noktası olarak yer almıyorsa yine farklı bir
yol çıkabilir; aynı yolu istiyorsanız yolu sürükleyerek bir geçiş noktası ekleyin.

### Google Routes API anahtarı alma

1. [Google Cloud Console](https://console.cloud.google.com/)'da bir proje oluşturun ve faturalandırma
   hesabı bağlayın (aylık ücretsiz kullanım payı vardır).
2. **APIs & Services > Library** bölümünde **Routes API**'yi etkinleştirin.
3. **APIs & Services > Credentials > Create credentials > API key** ile anahtar oluşturun.
   Anahtarı düzenleyip **API restrictions** altında yalnızca **Routes API**'yi seçin;
   **Quotas** bölümünden günlük istek sınırı koyun.
4. Anahtarı `.env` dosyasına `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY=...` olarak yazın ve geliştirme
   sunucusunu yeniden başlatın.

`EXPO_PUBLIC_` değerleri uygulamanın içine gömülür; uygulamayı yayınlarsanız anahtar
okunabilir. Bu yüzden kısıtlamayı yapın ve Cloud Console'da bütçe uyarısı kurun.

Android development build'de harita için `GOOGLE_MAPS_ANDROID_API_KEY` gerekir.

## Dil

İngilizce ve Türkçe. İlk açılışta telefonun dil sırasındaki ilk desteklenen dil, hiçbiri yoksa
İngilizce kullanılır. Üstteki **EN | TR** anahtarından değişir ve seçim hatırlanır; eski bir
sürümden kalan desteklenmeyen bir dil tercihi yok sayılır. Metinler `src/lib/strings.ts`
altındadır; yeni bir metin eklenince iki dile de eklenmelidir (TypeScript eksik olanı gösterir).

## Sesli giriş

Başlangıç ve varış kutularının sağ ucundaki mikrofon simgesine dokunup yeri söyleyebilirsiniz; söylenen
metin kutuya yazılır ve arama, yazılmış gibi çalışır (listeden yine yer seçilir). Tekrar dokununca
dinleme durur; aynı anda yalnızca bir kutu dinler. Tanıma dili uygulama dilini izler
(Türkçe: `tr-TR`, İngilizce: `en-US`); dinlerken dil değişirse, listeden ya da son aramalardan
bir yer seçilirse veya sonuç ekranına geçilirse dinleme kesilir.

- **İzinler:** mikrofon (iOS ve Android) ve iOS'ta konuşma tanıma. İzin yalnızca mikrofona ilk
  dokunuşta istenir; reddedilirse kutuya yazmaya devam edilir, izin telefonun Ayarlar'ından verilir.
  iOS izin açıklamaları `languages/en.json` ve `languages/tr.json` içindedir (telefonun diline göre
  gösterilir); `app.json` içindeki `expo-speech-recognition` eklentisindeki İngilizce metin
  varsayılandır. Değişiklikten sonra yeni bir development build gerekir.
- **Gizlilik:** ses, telefonun tanıma servisine (iOS: Apple, Android: genellikle Google; web'de
  tarayıcının servisine, ör. Chrome'da Google) gider ve internet üzerinden işlenebilir; uygulama
  sesi kaydetmez. Yayından önce App Store gizlilik etiketi ve Play veri güvenliği formu buna göre
  doldurulmalıdır.
- **Nerede çalışır:** paket yerel kod içerir; Expo Go'da yoktur, development build gerekir
  (`npx expo run:ios|android` ya da `eas build --profile development`). Expo Go'da, tanıma
  servisi olmayan Android cihazlarda (ör. Google uygulaması olmayan emülatör) ve Web Speech
  API'yi desteklemeyen tarayıcılarda (ör. Firefox) mikrofon simgesi görünmez.

## Son aramalar

Son 3 yolculuk (yerler, ara duraklar ve kaçınma tercihleri) telefonda saklanır ve formun altında
listelenir; birine dokununca form dolar, kalkış zamanı yeniden seçilir.

## Daha iyi kalkış önerisi

Sonuç ekranı aynı rotada seçilen kalkışın 3 saat öncesi ve sonrası arasındaki yarım saatlik
kalkışları dener. Tehlikeli ya da dikkat gerektiren nokta sayısı azalan bir saat varsa altta bir
balon önerir; dokununca o saatle yeniden planlanır. Ek istek atılmaz, tahmin baştan geniş indirilir.

## Geri bildirim

Sağ alttaki 💬 balonu öneri ya da hata mesajını uygulama içinde alır ve ekranda form göstermeden
bir Google Formuna gönderir (mesaj, tür, uygulama sürümü, tarih). Kurulum:

1. [forms.google.com](https://forms.google.com)'da yeni, boş bir form oluşturun (ör. "HavaTakip geri bildirim").
2. Dört soru ekleyin, hepsi **Kısa yanıt** türünde ve sırası önemsiz: `Mesaj`, `Tür`, `Sürüm`, `Tarih`.
   Mesaj uzun olabileceği için `Mesaj` sorusunu **Paragraf** yapabilirsiniz. Hiçbirini zorunlu yapmayın.
3. **Ayarlar > Yanıtlar** bölümünde **E-posta adreslerini topla** kapalı olsun ve
   **Oturum açmayı gerektir / 1 yanıtla sınırla** seçilmesin; uygulama oturum açmadan gönderir.
4. Sağ üstteki **⋮** menüsünden **Önceden doldurulmuş bağlantı al**'ı seçin. Açılan formda
   alanlara tam olarak şunları yazın: Mesaj → `MESSAGE`, Tür → `TYPE`, Sürüm → `VERSION`,
   Tarih → `DATE`. **Bağlantı al**, sonra **Bağlantıyı kopyala** deyin.
5. Kopyalanan bağlantıyı `.env` dosyasına yazın:
   `EXPO_PUBLIC_FEEDBACK_FORM_URL=https://docs.google.com/forms/d/e/.../viewform?usp=pp_url&entry...`
   Uygulama bu bağlantıdan form kimliğini ve alanların `entry.` numaralarını kendisi çıkarır,
   gönderimi `.../formResponse` adresine yapar.
6. Geliştirme sunucusunu yeniden başlatın. Gelen mesajlar formun **Yanıtlar** sekmesinde
   görünür; **E-Tablolar'da bağla** ile bir Google Sheet'e de akıtabilirsiniz.

Formun **Yayınla** durumunda olduğundan emin olun (yeni Google Forms'ta yanıt almak için
yayınlamak gerekir). Bağlantı uygulamanın içine gömülür; formu herkes doldurabilir, bu yüzden
form yalnızca geri bildirim için kullanılmalı.

## Widget

Ana ekran widget'i son planlanan yolculuğu ve yol üzerindeki havayı gösterir. iOS'ta yolculuk
ilerledikçe geçilen noktalar düşer; Android'de uygulamada yeni sonuç açılana kadar aynı kalır.
Tahmin yalnızca uygulamada yolculuk yeniden hesaplanınca yenilenir.

Widget Expo Go'da çalışmaz, development build gerekir.

## iPhone'a kurma (Xcode)

Widget ve paylaş menüsü için uygulamanın Expo Go yerine doğrudan telefona kurulması gerekir.

1. App Store'dan Xcode'u (26.4+) kurun, bir kez açıp iOS bileşenlerini indirin. `brew install cocoapods`.
2. Xcode > Settings > Accounts bölümünden Apple hesabınızı ekleyin.
3. Takım kimliğinizi `.env` dosyasına `APPLE_TEAM_ID=...` olarak yazın.
4. iPhone'u kabloyla bağlayın, Geliştirici Modu'nu açın ve `npm run ios:phone` çalıştırın.

`app.json` değişirse `ios/` klasörünü silip yeniden kurun; klasör her seferinde baştan üretilir.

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
