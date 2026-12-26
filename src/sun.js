// Sunrise and first light at a place, worked out from the sun's position (NOAA's method), in Indian time.
const R = Math.PI / 180, IST = 330;
const DAY = 864e5;

function rise(dayStartUtc, lat, lon, angle) {
  let t = 1 / 24;                                                    // around 6:30 am in India, as a part of the UTC day
  for (let i = 0; i < 3; i++) {
    const c = (dayStartUtc / DAY + t + 2440587.5 - 2451545) / 36525;
    const L = 280.46646 + c * 36000.76983, M = (357.52911 + c * 35999.05029) * R, e = 0.016708634 - c * 0.000042037;
    const C = (1.914602 - c * 0.004817) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    const om = (125.04 - 1934.136 * c) * R;
    const lam = (L + C - 0.00569 - 0.00478 * Math.sin(om)) * R, eps = (23.439291 - 0.0130042 * c + 0.00256 * Math.cos(om)) * R;
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    const y = Math.tan(eps / 2) ** 2, l2 = 2 * L * R;
    const eot = 4 / R * (y * Math.sin(l2) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(l2) - 0.5 * y * y * Math.sin(2 * l2) - 1.25 * e * e * Math.sin(2 * M));
    const ha = Math.acos((Math.cos(angle * R) - Math.sin(lat * R) * Math.sin(dec)) / (Math.cos(lat * R) * Math.cos(dec))) / R;
    t = (720 - 4 * (lon + ha) - eot) / 1440;
  }
  return dayStartUtc + t * DAY;
}

const clock = (ms) => { const m = Math.round(ms / 6e4 + IST) % 1440; return `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`; };

// the next morning that has not happened yet
export function nextMorning({ lat, lon }, now = Date.now()) {
  let day = Math.floor((now + IST * 6e4) / DAY) * DAY;               // today's date in India
  let when = 'Today';
  if (rise(day, lat, lon, 90.833) < now) { day += DAY; when = 'Tomorrow'; }
  return { when, light: clock(rise(day, lat, lon, 96)), sun: clock(rise(day, lat, lon, 90.833)) };
}
