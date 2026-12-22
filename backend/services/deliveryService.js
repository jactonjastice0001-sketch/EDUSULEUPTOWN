// Delivery charge rules. Change them with environment variables; no code edit needed.
function setting(name, fallback) {
  const raw = process.env[name];
  const value = Number(raw);
  return raw === undefined || raw === '' || !Number.isFinite(value) ? fallback : value;
}

function kmBetween(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function deliveryError(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function quoteDelivery(subtotal, location) {
  const base = setting('DELIVERY_BASE_FEE', 200);
  const includedKm = setting('DELIVERY_INCLUDED_KM', 3);
  const perKm = setting('DELIVERY_PER_KM', 25);
  const freeOver = setting('DELIVERY_FREE_OVER', 3000); // 0 = never free
  const maxKm = setting('DELIVERY_MAX_KM', 15); // 0 = no limit
  const kitchen = { lat: setting('KITCHEN_LAT', null), lng: setting('KITCHEN_LNG', null) };

  let distanceKm = null;
  // Without the kitchen's position, every order pays the base fee.
  if (kitchen.lat !== null && kitchen.lng !== null) {
    const lat = Number(location?.lat);
    const lng = Number(location?.lng);
    if (location?.lat == null || location?.lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw deliveryError('Share your location so we can work out the delivery charge.');
    }
    // Roads are longer than a straight line.
    const km = kmBetween(kitchen, { lat, lng }) * setting('DELIVERY_ROAD_FACTOR', 1.3);
    distanceKm = Math.round(km * 10) / 10;
    if (maxKm > 0 && distanceKm > maxKm) throw deliveryError(`Sorry, we deliver up to ${maxKm} km.`);
  }

  if (freeOver > 0 && subtotal >= freeOver) return { deliveryFee: 0, distanceKm };
  const extraKm = distanceKm === null ? 0 : Math.max(distanceKm - includedKm, 0);
  return { deliveryFee: Math.ceil(base + extraKm * perKm), distanceKm };
}

module.exports = { quoteDelivery };
