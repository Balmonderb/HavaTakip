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
| `npm test` | Link çözme, zaman ve hava mantığının testleri |
| `npm run lint` | Kod kontrolü |

## Servisler ve API anahtarları

Uygulama anahtarsız çalışır. Anahtar eklemek için `.env.example` dosyasını `.env` olarak kopyalayın.

| İş | Servis |
| --- | --- |
| Rota | iPhone'da önce Apple Haritalar (MapKit, ücretsiz, anahtarsız); o olmazsa ya da iPhone dışında `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY` varsa Google; ikisi de olmazsa OSRM |
| Harita | iOS: Apple Haritalar, Android: Google Haritalar, web: OpenStreetMap |
| Yer arama | Photon (OpenStreetMap); metin, siz yazarken gönderilir |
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

Türkçe, İngilizce ve İspanyolca. İlk açılışta telefonun dil
sırasındaki ilk desteklenen dil, hiçbiri yoksa İngilizce kullanılır. Üstteki dil düğmesinden
(**TR ▾**) değişir ve seçim hatırlanır. Metinler `src/lib/strings.ts` (Türkçe, İngilizce) ve
`src/lib/locales/` (İspanyolca) altındadır; yeni bir metin eklenince her dile de eklenmelidir
(TypeScript eksik olanı gösterir). Daha önce kaldırılan bir dili (Arapça, Fransızca, Hintçe, Çince)
seçmiş kullanıcıda, yeniden seçim yapana kadar dil ilk açılıştaki gibi belirlenir.

## Son aramalar

Son 3 yolculuk (yerler, ara duraklar ve kaçınma tercihleri) telefonda saklanır ve formun altında
listelenir; birine dokununca form dolar, kalkış zamanı yeniden seçilir.

Başlığın yanındaki **Geçmişi temizle**, onay aldıktan sonra bu listeyi siler ve widget'ı boşaltır;
dil seçimi kalır, rehber yeniden açılmaz. Düğme, yalnızca widget'ta yolculuk varken de görünür.

## Gizlilik

Gizlilik politikası, uygulamanın hangi veriyi hangi servise gönderdiğini ve cihazda ne sakladığını anlatır:
[Türkçe](https://balmonderb.github.io/HavaTakip/privacy/tr/),
[İngilizce](https://balmonderb.github.io/HavaTakip/privacy/en/). Uygulamada plan ekranının en altındaki
**Gizlilik politikası** bağlantısı açar; İspanyolcada İngilizce sayfa açılır.

- Sayfalar `docs/site/privacy/` altındadır. `main` dalında değişince `.github/workflows/pages.yml`
  yayımlar; bunun için depo ayarlarında Pages kaynağı **GitHub Actions** olmalıdır.
- Adres depo adını içerir ve uygulamaya gömülüdür (`src/lib/privacy.ts`); depo adı değişirse
  yüklü uygulamalardaki bağlantı bozulur.
- Uygulamanın kendi istekleri çerez kullanmaz. iOS ve Android'de uygulamanın adını ve sürümünü taşır.
- Uygulamanın gönderdiği ya da sakladığı veri değişirse politika iki dilde de güncellenmelidir;
  `tests/data-inventory.test.ts` çoğu değişikliği yakalar.

## Daha iyi kalkış önerisi

Sonuç ekranı aynı rotada seçilen kalkışın 3 saat öncesi ve sonrası arasındaki yarım saatlik
kalkışları dener. Tehlikeli ya da dikkat gerektiren nokta sayısı azalan bir saat varsa altta bir
balon önerir; dokununca o saatle yeniden planlanır. Ek istek atılmaz, tahmin baştan geniş indirilir.

## Geri bildirim

Sağ alttaki 💬 balonu öneri ya da hata mesajını uygulama içinde alır ve ekranda form göstermeden
bir Google Formuna gönderir: mesaj, tür, tarih ve `Sürüm` alanında uygulama sürümüyle birlikte telefonun
işletim sisteminin adı ve sürümü. Kurulum:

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
ilerledikçe geçilen noktalar düşer; Android'de uygulamada yeni sonuç açılana ya da geçmiş temizlenene
kadar aynı kalır.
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

## Geliştirme süreci

Koddaki, ayarlardaki ve belgelerdeki her değişiklik Claude Code ile tek bir geliştirme sürecinden
geçer: `/sdlc <istek>` yazın; yönetici oturum isteği gereksinim, tasarım, geliştirme, test, inceleme
ve belge aşamalarından uzman ajanlarla geçirir ve her aşamayı bir kalite kapısıyla denetler.
Kullanım: [docs/sdlc/README.md](docs/sdlc/README.md), kurallar: [docs/sdlc/workflow.md](docs/sdlc/workflow.md),
proje bilgisi: `docs/knowledge/`.

## Klasörler

- `src/app/`: ekranlar (Expo Router; her dosya bir ekran)
- `src/lib/`: rota, hava, link çözme ve zaman hesabı (arayüzden bağımsız)
- `src/components/`: ortak bileşenler
- `src/widgets/`: ana ekran widget'i (iOS ve Android)
- `src/hooks/`, `src/constants/`: hook'lar ve tema
- `assets/`: ikon ve görseller
- `tests/`: testler
- `app.json`, `app.config.js`: uygulama ayarları
- `docs/`: ürün belgeleri, proje bilgisi (`docs/knowledge/`), geliştirme süreci (`docs/sdlc/`) ve
  yayımlanan gizlilik politikası (`docs/site/`)
- `.claude/`: Claude Code ajanları, becerileri ve kancaları
