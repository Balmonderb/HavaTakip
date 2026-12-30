# Mimari araştırması: aynı rota, harita, hava ve arama

- Tarih: 2026-12-30 · Durum: araştırma, kod yok · Karar: Baran ve balmonderb
- İsteyen: balmonderb. Sayfalar bu tarihte okundu; bu belge hukuki görüş değildir.

## 1. Kısa sonuç

1. **Yüzde 100 aynı rota garantisi verilemez.** Google ve Apple linklerinde yolun çizgisi yok; yalnızca duraklar ve bazı tercihler var.
2. **En yakın ve kurallara en uygun yol:** linkin geldiği servisle hesaplamak, alternatif yolları göstermek, kullanıcıya "Seçtiğiniz yol bu mu?" diye sormak ve onaylanan yolu kilitlemek.
3. **Bugünkü uygulama bu şartı sağlamıyor.** iPhone'da Google linki de önce Apple ile hesaplanıyor. Android'de Google anahtarı yoksa OSRM kullanılıyor. İkisi de farklı yol verebilir.
4. **iPhone:** Apple linki ve elle yazılan yolculuk Apple ile, Google linki Google ile. Google rotası Apple haritasında gösterilemez; bu ekranda Google haritası gerekir.
5. **Android:** Google harita, rota ve arama; hava için ücretli Open-Meteo. Hava anahtarı için küçük bir sunucu gerekir.
6. **Google Weather ve MET Norway önerilmiyor.** Google'ın şartları ana amacı hava bilgisi olan uygulamaları dışarıda bırakıyor. MET Norway, Türkiye için rüzgâr hamlesi vermiyor.

## 2. Aynı rotayı nasıl sağlarız?

### Linkte ne var?

| Bilgi | Google linki | Apple linki |
| --- | --- | --- |
| Başlangıç, varış, duraklar | Var | Var |
| Sürükleyerek eklenen geçiş noktası | Uzun linkte olabilir (belgelenmemiş biçim) | Belgede yok |
| Ücretli yol ve otoyoldan kaçınma | Var | Var |
| Yolun çizgisi | **Yok** | **Yok** |
| Mesafe ve süre | **Yok** | **Yok** |
| Seçilen alternatif yol | Belgede yok, **telefonda denenmeli** | Belgede yok, **telefonda denenmeli** |

Yol trafiğe ve saate göre de değişir. Aynı servis bile bir saat sonra başka yol önerebilir.

### Seçenekler

| Seçenek | Doğruluk | Kurallara uygun mu? | Sonuç |
| --- | --- | --- | --- |
| **A.** Linkin servisiyle hesapla | İyi; alternatif yol seçildiyse yanlış olabilir | Evet, harita kuralına uyulursa | Temel olarak alın |
| **B.** Kendi servisimizi duraklardan geçir, mesafe ve süreyi karşılaştır | Zayıf; duraklar arasında başka yol çıkabilir | Apple verisiyle Google verisini karıştırmamak gerekir | Linkte mesafe ve süre olmadığı için otomatik karşılaştırma yapılamaz |
| **C.** A + alternatif yollar + kullanıcı onayı + kilit | **En iyi** | Evet, A ile aynı şartlarla | **Önerilen** |
| **D.** Yolun çizgisini Google sayfasından okumak | İyi olabilir | Hayır; Google içeriğini kopyalamayı yasaklıyor | Yapmayın |

### Önerilen akış (C)

1. Linkin hangi uygulamadan geldiğini bul ve o servisten rota iste.
2. Durak yoksa alternatifleri de iste. Google en çok 3 alternatif verir ve bunu yalnızca **ara durak yokken** yapar. Apple da iki nokta arasında alternatif verebilir. Ara durak varsa her bölüm ayrı istenebilir; Google'da bu, istek sayısını artırır.
3. Yolları haritada mesafe ve süreyle göster. Kullanıcı kendi yolunu seçsin.
4. Hiçbiri uymuyorsa: "Haritalar'da yolun üzerine bir durak ekleyip yeniden paylaşın."
5. Onaylanan yolu **kilitle**. Kalkış saati değişince yol değişmesin, yalnızca süre ve hava güncellensin.
6. Servis cevap vermezse **başka servise geçme**, hata göster. Yanlış yol, yanlış hava demektir.

### Google ile hesaplarsak harita kuralı

- Google Routes sonucu haritasız gösterilebilir (Google logosu veya adıyla), ama **Google olmayan bir haritayla birlikte kullanılamaz**. Bu iPhone için de geçerli.
- Apple'da da benzer kural var: Apple harita verisi yalnızca Apple haritasında gösterilir. Bu yüzden Apple'ın aramasında bulunan yer Google haritasında kullanılmamalı.
- Google harita SDK'sı iki platformda da ücretsiz ve sınırsız. Trafik bilgili rota: ayda 5.000 istek ücretsiz, sonra 1.000 istek 10 $.
- Google koordinatları en çok 30 gün saklanabilir. Apple verisi yalnızca geçici saklanabilir. Uygulamadaki "son aramalar" buna göre değişmeli.

**Açık hukuki soru:** Rotadaki noktaları hava servisine göndermek uygun mu? Google, içeriğini "hizmet dışında kullanmak için" çıkarmayı yasaklıyor; Apple da verisini başka amaçla kullanmayı sınırlıyor. Bizim kullanımımız açıkça yazılı değil. **Kod yazmadan önce Google'a ve Apple'a sorulmalı.**

### `maps.app.goo.gl` linkini açabilir miyiz?

- **Açık bir izin bulamadık, açık bir yasak da bulamadık.** Google, robots.txt kurallarına aykırı otomatik erişimi yasaklıyor. Açılan `/maps/dir/` adresleri robots.txt'te serbest.
- Kullanıcının kendi paylaştığı tek linki açıp **yalnızca son adresi okumak** düşük riskli görünüyor.
- Uygulama bugün gerekirse sayfanın içini de okuyor (`src/lib/maps-link.ts`). Bu daha riskli; kaldırılması önerilir.
- Apple'ın robots.txt dosyası `/directions?` adreslerini kapatıyor. Dosya arama robotları için yazılmış, ama Apple'a da sorulmalı.
- Google bu biçimi haber vermeden değiştirebilir. O zaman kullanıcı durakları elle yazabilmeli.

## 3. iPhone

| İş | Öneri | 1.000 kullanıcı / ay | 10.000 kullanıcı / ay | Risk |
| --- | --- | --- | --- | --- |
| Harita | Apple haritası; Google linkinde Google haritası | 0 $ | 0 $ | İki harita aynı ekranda olamaz |
| Rota, Apple linki veya elle yazılan | Apple (MapKit) | 0 $ | 0 $ | Alternatif yol linkte olmayabilir |
| Rota, Google linki | Google Routes | yaklaşık 10 $ | yaklaşık 550 $ | Masraf kullanıcıyla artar |
| Hava | Apple Weather | 0 $ | 0 $ | Rüzgâr hamlesi eksik olabilir; iOS 18 gerekir; üyelikten sonra denenecek |
| Yer arama | Apple araması | 0 $ | 0 $ | Sonuç yalnızca Apple haritasıyla kullanılır |
| Apple üyeliği | Zorunlu, yılda 99 $ | yaklaşık 8 $ | yaklaşık 8 $ | Henüz yok |
| **Toplam** | | **yaklaşık 20 $** | **yaklaşık 560 $** | |

**Google'dan gelen rotada sorun var mı?** Evet: Apple aynı duraklar için başka yol seçebilir. Bu yüzden Google linki Google ile hesaplanmalı.

**Sunucu:** İlk iPhone sürümü için zorunlu değil. Google anahtarı uygulama kimliğine ve kotaya göre sınırlanabilir. Sunucu olursa anahtar daha iyi korunur.

## 4. Android

| İş | Öneri | 1.000 kullanıcı / ay | 10.000 kullanıcı / ay | Risk |
| --- | --- | --- | --- | --- |
| Harita | Google haritası | 0 $ | 0 $ | Anahtar gerekir |
| Rota | Google Routes | yaklaşık 70 $ | yaklaşık 1.110 $ | En büyük masraf |
| Yer arama | Google Places | yaklaşık 40 $ | yaklaşık 720 $ | Her harfte istek atılırsa masraf artar |
| Hava | Open-Meteo, ücretli | yaklaşık 29 $ | yaklaşık 29 $ | Fiyat eski bir duyurudan; satın almadan önce bakılmalı |
| Sunucu | Küçük bir ara sunucu | 0 $ | 0 $ veya birkaç dolar | Bakım ister; D-001 kararı değişir |
| **Toplam** | | **yaklaşık 140 $** | **yaklaşık 1.860 $** | |

Google Play kaydı ayrıca bir kez 25 $.

**Sunucu gerekli mi?** Evet. Open-Meteo anahtarı uygulamanın içine konursa herkes okuyabilir. Aynı sunucu Google isteklerini de sınırlayabilir. Örneğin Cloudflare Workers günde 100.000 isteğe kadar ücretsiz.

**Android'e gelen Apple linki:** Android'de MapKit yok. Apple'ın web haritası (MapKit JS) Android'de çalışıyor ve günde 25.000 servis isteği ücretsiz, ama üyelik, sunucu ve ayrı bir harita ekranı ister. Öneri: ilk Android sürümünde "Bu link Apple Haritalar'dan geldi, yol farklı olabilir" uyarısı, Google alternatifleri ve kullanıcı onayı. **Bu, "aynı rota" şartını tam sağlamaz**; karar sizin (S5).

### Android için hava seçenekleri

| Servis | Aylık ücret | Ticari kullanım | Türkiye için veri | Sunucu | Sonuç |
| --- | --- | --- | --- | --- | --- |
| **Open-Meteo, ücretli** | yaklaşık 29 $ (1 milyon istek) | Evet | Bugünkü kurallar için gereken her alan var | Gerekir | **Önerilen** |
| Apple Weather, web servisi | Üyelikle ayda 500.000 istek, iPhone ile ortak | Evet; şartlar uygulamanın diğer sürümlerini de kapsıyor | Hamle ve kar isteğe bağlı alan; kar miktarı değil, kar yoğunluğu var | Gerekir | İkinci seçenek; testten sonra |
| MET Norway | 0 $ | Evet, reklam ve ücretli uygulama dahil | **Ankara denemesi: hamle yok, saatlik veri yaklaşık 2,5 gün, sonra 6 saatlik.** Kar miktarı ve görüş mesafesi de yok | Önerilir; toplam saniyede 20 istek | Tek başına yetmez |
| Google Weather | 10.000 istek ücretsiz, sonra 1.000 istek 0,15 $ | **Ana amacı hava bilgisi olan uygulamada yasak** | Türkiye listede | Önerilir | Kullanmayın |

MET Norway neden yetmez? Uygulama, hamle verisi eksikse noktaya "iyi" demez. MET Norway ile Türkiye'deki sakin noktalar hep "veri eksik" görünür.

**Daha basit bir seçenek:** ücretli Open-Meteo'yu iki platformda da kullanmak. iPhone ve Android aynı uyarıyı verir, iOS 18 şartı ve yeni Swift kodu gerekmez, planlama 14 gün kalır. Karşılığında iPhone da sunucuya bağlı olur ve ayda yaklaşık 29 $ ödenir. balmonderb iPhone için Apple Weather istedi. Apple Weather testinde çok hamle eksik çıkarsa bu seçenek hazır plan olmalı.

## 5. Para kazanma modeli açık kalsın

"Uygun" = okuduğumuz şartlarda engel bulmadık.

| Servis | Reklam | Abonelik | Tek seferlik ücret | Ücretsiz |
| --- | --- | --- | --- | --- |
| Apple harita, rota, arama | Uygun | Uygun, ama yalnızca harita için ücret alınamaz | Aynı | Uygun |
| Apple Weather | Uygun | **Ham hava verisi için ücret alınamaz**; ondan ürettiğimiz özellikler için alınabilir | Aynı | Uygun |
| Google harita, Routes, Places | Uygun, ama verisi reklam ürünü yapmak için kullanılamaz | Uygun, ama servis yeniden satılamaz | Aynı | Uygun |
| Open-Meteo, ücretli | Uygun | Uygun | Uygun | Uygun |
| Open-Meteo, ücretsiz | **Yasak** | **Yasak** | Ticari ürün sayılır, **uygun değil** | Uygun |
| MET Norway | Uygun | Uygun | Uygun | Uygun |
| OSRM deneme sunucusu | Güvenilmez | **Ücretli bölümde kullanılamaz** | **Aynı** | Az kullanım |
| Photon açık sunucusu | Güvenilmez, yoğun kullanım yavaşlatılır | Aynı | Aynı | Az kullanım |

OSRM satırı eski sunucunun kurallarına dayanıyor; şimdiki sunucunun kuralları ayrıca okunmadı.

**Önerilen servisler dört modeli de açık bırakıyor.** Modeli seçince değişecekler:

| Model | Sonradan ne eklenir? | Dikkat |
| --- | --- | --- |
| Reklam | Reklam SDK'sı, izin ekranı, gizlilik politikası ve mağaza bilgileri | Sürüş sırasında dikkat dağıtmamalı |
| Abonelik | App Store ve Google Play ödemesi, "satın almayı geri yükle" | Sıcaklık gibi ham hava bilgisi ücretsiz kalmalı; örneğin en iyi kalkış saati ücretli olabilir |
| Tek seferlik ücret | Mağaza fiyatı veya uygulama içi satın alma | Gelir bir kez, Google masrafı her ay. Apple Weather kuralı için Apple'a sorulmalı |
| Ücretsiz | Bir şey eklenmez | Masrafı siz ödersiniz; günlük kota şart |

**Bugünden yapılacak hazırlık:**
- Her servis ayrı bir parça olsun, değiştirmek kolay olsun.
- "En iyi kalkış saati" gibi özellikler ham hava bilgisinden ayrı dursun.
- Ücretsiz OSRM, Photon ve Open-Meteo sunucuları mağaza sürümünden çıksın.
- Kullanım şartları sayfası hazırlansın. Google bunu istiyor; Apple da gerçek zamanlı hava yönlendirmesi yapan uygulamalardan özel bir uyarı istiyor.

## 6. Masraf nasıl hesaplandı?

Bunlar **tahmin**, gerçek kullanım verimiz yok:
- Kişi başı ayda 4 yolculuk; yolculuk başına 9 hava noktası ve 3 rota isteği.
- Yolculukların yarısı linkle, yarısı elle. iPhone'da linkle gelenlerin hepsi Google sayıldı (en pahalı durum).
- Elle yazılan her yolculukta 2 yer, her yer için 6 arama isteği.
- Her tablo, bütün kullanıcıların o platformda olduğunu varsayar. Ücretsiz kotalar ortak olduğu için iki tablo doğrudan toplanmaz.
- Vergi ve mağaza komisyonu dahil değil.

**Masrafı en çok azaltan şey yolu kilitlemek.** Yolculuk başına 3 yerine 1 rota isteği olursa, 10.000 kullanıcıda rota masrafı iPhone'da yaklaşık 550 $ yerine 150 $, Android'de 1.110 $ yerine 350 $ olur. Alternatifleri bölüm bölüm istemek ise masrafı artırır.

Apple Weather'da 10.000 kullanıcı ayda yaklaşık 360.000 istek yapar. Lamba her yolculukta ayrı istek atarsa 500.000 sınırı aşılır; o zaman 1 milyon istek ayda 49,99 $.

## 7. Önerilen sıra

1. **Rota testi, şimdi.** Üyelik gerekmez. Yaklaşık 20 gerçek link: yarısı Google, yarısı Apple; içinde alternatif yol, durak ve kaçınma olanlar. Linkte ne kaldığına ve yolun aynı olup olmadığına bakılır. Google rotası için bir deneme anahtarı gerekir.
2. **Google'a ve Apple'a sorular:** rota noktalarını hava servisine göndermek ve kısa link açmak.
3. **Apple üyeliği, sonra hava testi.** Yaklaşık 20 yer, 10 gün: hamle ve kar ne kadar eksik?
4. **Ayrıntılı tasarım ve onay (G2),** #12 ve #17 birleştikten sonra kod.
5. **Önce iPhone, sonra Android.**

## 8. Sorular

| # | Soru | Öneri |
| --- | --- | --- |
| S1 | "Aynı rota" için C seçeneği (aynı servis, alternatifler, kullanıcı onayı, kilit) uygun mu? | Evet |
| S2 | iPhone'da Google linki için Google haritası ve Google masrafı kabul mü? | Evet, günlük kota ile |
| S3 | Android'de hava için ücretli Open-Meteo uygun mu? | Evet |
| S4 | Android için küçük bir sunucu kabul mü? D-001 "sunucu yok" diyor. | Evet |
| S5 | Android'e gelen Apple linki: (a) uyarı ve kullanıcı onayı, (b) Apple web haritası | İlk sürümde (a) |
| S6 | Önce iPhone, sonra Android sırası uygun mu? | Evet |

## 9. Doğrulanmayanlar

- Telefondan paylaşılan linkte seçilen alternatif yolun kalıp kalmadığı.
- Rota noktalarını hava servisine göndermenin Google ve Apple şartlarına uygunluğu.
- Apple Weather'ın Türkiye'de hamle ve karı ne sıklıkla boş bıraktığı.
- Open-Meteo'nun bugünkü fiyatı. 29 $ Open-Meteo'nun kendi duyurusunda geçiyor; duyuru yalnızca arama sonucundan görüldü. Resmî sayfa fiyatı metin olarak göstermiyor.
- Avrupa Ekonomik Alanı'nda fatura adresi olan müşteriler için Google'ın ayrı şartları var; bunlar okunmadı.

## 10. Kaynaklar

- Google: [ana şartlar](https://cloud.google.com/maps-platform/terms) (3.2.3), [servis şartları](https://cloud.google.com/maps-platform/terms/maps-service-terms) (15 Places, 20 Routes, 22 Weather), [fiyatlar](https://developers.google.com/maps/billing-and-pricing/pricing), [alternatif yollar](https://developers.google.com/maps/documentation/routes/alternative-routes), [arama oturumları](https://developers.google.com/maps/documentation/places/web-service/session-pricing), [link biçimi](https://developers.google.com/maps/documentation/urls/get-started), [genel şartlar](https://policies.google.com/terms), [robots.txt](https://www.google.com/robots.txt)
- Apple: [lisans](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/) (Ek 6 harita, Ek 8 hava), [link biçimi](https://developer.apple.com/documentation/mapkit/unified-map-urls), [MapKit JS](https://developer.apple.com/maps/web/), [Maps Server API](https://developer.apple.com/documentation/applemapsserverapi), [hava web servisi alanları](https://developer.apple.com/documentation/weatherkitrestapi/hourweatherconditions), [WeatherKit fiyatı](https://developer.apple.com/weatherkit/get-started/), [üyelik](https://developer.apple.com/programs/whats-included/)
- MET Norway: [şartlar](https://api.met.no/doc/TermsOfService), [sık sorulanlar](https://api.met.no/doc/FAQ), [veri alanları](https://docs.api.met.no/doc/locationforecast/datamodel); Ankara ve Oslo için birer canlı istek
- Open-Meteo: [şartlar](https://open-meteo.com/en/terms), [planlar](https://open-meteo.com/en/pricing), [fiyat duyurusu](https://openmeteo.substack.com/p/api-subscriptions-for-commercial)
- Diğer: [Photon](https://photon.komoot.io/), [OSRM kuralları](https://github.com/Project-OSRM/osrm-backend/wiki/Api-usage-policy), [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/), [Google Play kaydı](https://support.google.com/googleplay/android-developer/answer/6112435)
