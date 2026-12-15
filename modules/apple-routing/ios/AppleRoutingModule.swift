import ExpoModulesCore
import MapKit

/// Linkten gelen durak. `query` varsa yer Apple'in aramasiyla bulunur; Apple Haritalar'da
/// planlanan durakla ayni nokta kullanilsin diye.
struct StopRecord: Record {
  @Field var latitude: Double = 0
  @Field var longitude: Double = 0
  @Field var query: String?
}

struct OptionsRecord: Record {
  /// Kalkis zamani (ms). Gelecekteyse trafik tahmini icin MapKit'e verilir.
  @Field var departure: Double = 0
  @Field var avoidTolls: Bool = false
  @Field var avoidHighways: Bool = false
}

final class NoRouteException: Exception, @unchecked Sendable {
  override var reason: String { "MapKit iki durak arasinda surus rotasi bulamadi" }
}

public final class AppleRoutingModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppleRouting")

    /// Duraklari sirayla birlestiren rota: her ardisik cift icin ayri bir MapKit istegi.
    /// Donus: { distance, duration, steps: [{ points: [[lat, lon]], distance, duration }] }
    AsyncFunction("route") { (stops: [StopRecord], options: OptionsRecord) async throws -> [String: Any] in
      var items: [MKMapItem] = []
      for stop in stops {
        items.append(await mapItem(for: stop))
      }

      var start = Date(timeIntervalSince1970: options.departure / 1000)
      var distance = 0.0
      var duration = 0.0
      var steps: [[String: Any]] = []
      for (from, to) in zip(items, items.dropFirst()) {
        let request = MKDirections.Request()
        request.source = from
        request.destination = to
        request.transportType = .automobile
        request.tollPreference = options.avoidTolls ? .avoid : .any
        request.highwayPreference = options.avoidHighways ? .avoid : .any
        if start > Date() {
          request.departureDate = start
        }
        let response: MKDirections.Response
        do {
          response = try await MKDirections(request: request).calculate()
        } catch {
          throw NoRouteException().causedBy(error)
        }
        guard let route = response.routes.first else {
          throw NoRouteException()
        }
        // MapKit adim surelerini vermez; bacagin suresi adimlara mesafeye gore dagitilir.
        let speed = route.distance > 0 ? route.expectedTravelTime / route.distance : 0
        for step in route.steps where step.polyline.pointCount > 0 {
          steps.append([
            "points": coordinates(of: step.polyline),
            "distance": step.distance,
            "duration": step.distance * speed,
          ])
        }
        distance += route.distance
        duration += route.expectedTravelTime
        start = start.addingTimeInterval(route.expectedTravelTime)
      }
      return ["distance": distance, "duration": duration, "steps": steps]
    }
  }
}

private func mapItem(for stop: StopRecord) async -> MKMapItem {
  let coordinate = CLLocationCoordinate2D(latitude: stop.latitude, longitude: stop.longitude)
  if let query = stop.query, !query.isEmpty {
    let request = MKLocalSearch.Request()
    request.naturalLanguageQuery = query
    // Ayni adli baska bir yer secilmesin diye arama, uygulamanin buldugu noktanin cevresine odaklanir.
    request.region = MKCoordinateRegion(center: coordinate, latitudinalMeters: 50_000, longitudinalMeters: 50_000)
    if let item = try? await MKLocalSearch(request: request).start().mapItems.first {
      return item
    }
  }
  return MKMapItem(placemark: MKPlacemark(coordinate: coordinate))
}

private func coordinates(of polyline: MKPolyline) -> [[Double]] {
  let points = polyline.points()
  return (0..<polyline.pointCount).map { index in
    let coordinate = points[index].coordinate
    return [coordinate.latitude, coordinate.longitude]
  }
}
