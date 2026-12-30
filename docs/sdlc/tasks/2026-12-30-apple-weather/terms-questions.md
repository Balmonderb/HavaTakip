# Google ve Apple'a sorulacak sorular

- Tarih: 2026-12-30 · Durum: hazır, **henüz gönderilmedi** · Gönderecek: balmonderb
- Bağlı belge: [architecture-research.md](architecture-research.md), bölüm 2 ve 9

Google, uygulamanın şartlara uyup uymadığı konusunda hukuki görüş vermediğini ve kendi avukatınıza danışmanızı yazıyor ([SSS](https://developers.google.com/maps/faq)). Cevap genel olabilir. Net cevap gelmezse mağaza sürümünden önce bir avukata sorulmalı.

## 1. Google

**Nereye:** Google Cloud Console'da [Google Maps Platform destek kaydı](https://developers.google.com/maps/support). Geçerli bir faturalandırma hesabı ve projede Owner, Editor veya Tech Support Editor rolü gerekir. Hesap yoksa: [satış ekibi formu](https://mapsplatform.google.com/contact-us/).

**Konu:** Terms question: Routes API coordinates with a third-party weather service

```text
Hello,

We are planning a mobile app (iOS and Android) that shows the weather forecast
along a driving route. The user plans the route before the trip. The app does
not provide navigation. It may become a commercial app. Our billing address is
in: [COUNTRY].

Our plan:
- We request the route with the Routes API and show it on a Google Map.
- We take 3 to 25 points along the returned route and send only their latitude
  and longitude (4 decimals) to a third-party weather service (Apple WeatherKit
  on iOS, Open-Meteo on Android). We do not send names, addresses or the route
  line.
- We show the forecast for each point on the same Google Map.
- We do not build a database from the results, and we delete route coordinates
  within 30 days.

Our questions:
1. Is sending these points to a third-party weather service allowed under
   section 3.2.3 (a) "No Scraping" and (c) "No Creating Content" of the Google
   Maps Platform Terms of Service?
2. May we show the third-party forecast as markers and as a colored route line
   on the Google Map, considering section 3.2.3 (e)?
3. On iOS, the same app would show other trips on an Apple map, on a separate
   screen and never with Google content. Is this allowed under section
   3.2.3 (e) and section 20.2 of the Service Specific Terms?
4. When a user shares a maps.app.goo.gl directions link with our app, may the
   app open that one link, follow the redirect and read only the stops from the
   final URL? If not, is there a supported way to do this?

If your team cannot answer question 4, please tell us whom to contact.

Thank you,
[NAME]
```

## 2. Apple

**Nereye:** [developer.apple.com/contact](https://developer.apple.com/contact/). Apple hesabıyla giriş gerekir. Lisans veya sözleşme ile ilgili konuyu seçin; giriş yapmadan konu listesini göremedik. Üyelik açıldıktan sonra sormak daha iyi, çünkü sorular üyelik sözleşmesiyle ilgili.

**Konu:** License agreement question: MapKit route points and WeatherKit (Attachments 6 and 8)

```text
Hello,

We are planning an iOS app that shows the weather forecast along a driving
route. The user plans the route before the trip. The app does not provide
navigation. It may become a commercial app.

Our plan:
- We calculate the route with MKDirections and show it on an Apple map.
- We take 3 to 25 points along the route and request the hourly forecast for
  them from WeatherKit. If we do not use WeatherKit, we would send only the
  latitude and longitude of these points to another weather service.
- We show the forecast on the same Apple map.

Our questions about the Apple Developer Program License Agreement:
1. Does Attachment 6 (sections 2.2 to 2.4) allow us to use points of an
   MKDirections route as input for WeatherKit?
2. Does it allow us to send the same points to a third-party weather service?
3. When a user shares an Apple Maps directions link (maps.apple.com or
   maps.apple) with our app, may the app open that one link and read only the
   stops from the final URL? If not, is there a supported way to do this?
4. Our home screen widget shows the forecast of the user's next trip. May it
   keep the WeatherKit data on the device until the trip ends (Attachment 8,
   section 1.6)?
5. Does a forecast for a planned trip count as "real-time weather guidance"
   (Attachment 8, section 2.2)?
6. If the app has a one-time price or a subscription, may it still show the
   temperature from WeatherKit as it is, when users pay for other features
   (Attachment 8, section 1.2)?

Thank you,
[NAME]
```

## 3. Cevap gelince

| Cevap | Sonuç |
| --- | --- |
| Rota noktaları gönderilebilir | Plan aynen devam eder |
| Rota noktaları gönderilemez | C seçeneği o servisle yapılamaz; mimari yeniden seçilir |
| Kısa link açılamaz | Kullanıcı uzun linki paylaşır veya durakları elle yazar |
| Net cevap yok | Avukata sorulur; risk iki paydaşa birlikte sunulur |

Gelen cevabın tarihi ve özeti bu dosyaya yazılır. Destek kaydındaki kişisel bilgiler buraya kopyalanmaz.
