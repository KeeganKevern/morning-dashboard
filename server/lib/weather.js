// Shaping the Open-Meteo forecast for the weather panel. Pure functions, apart
// from londonNow's default, so they can be tested with fixed dates.

export const TZ = 'Europe/London';
const FIRST_HOUR = 6;
const LAST_HOUR = 18;
// The blocks the day is split into: name, first hour, last hour
const PERIODS = [['Morning', 6, 9], ['Midday', 10, 13], ['Afternoon', 14, 18]];
// A chance of rain at or above this counts as "rain likely" in the summary
const RAIN_LIKELY = 50;

// One line for the top of the panel: when the rain is likely to start, if at all
export const summarise = (firstRain, nextHour, tomorrow) => {
  if (!firstRain) return tomorrow ? 'Dry all day' : 'Dry for the rest of the day';
  if (!tomorrow && firstRain === nextHour) return `Rain likely now, ${firstRain.pop}%`;
  return tomorrow ? `Rain likely from ${firstRain.time}` : `Dry until ${firstRain.time}, then rain likely`;
};

// WMO weather codes -> short description + emoji (day, night)
const CODES = {
  0: ['Clear', '☀️', '🌙'],
  1: ['Mostly clear', '🌤️', '🌙'],
  2: ['Partly cloudy', '⛅', '☁️'],
  3: ['Overcast', '☁️', '☁️'],
  45: ['Fog', '🌫️', '🌫️'],
  48: ['Freezing fog', '🌫️', '🌫️'],
  51: ['Light drizzle', '🌦️', '🌧️'],
  53: ['Drizzle', '🌦️', '🌧️'],
  55: ['Heavy drizzle', '🌧️', '🌧️'],
  56: ['Freezing drizzle', '🌧️', '🌧️'],
  57: ['Freezing drizzle', '🌧️', '🌧️'],
  61: ['Light rain', '🌦️', '🌧️'],
  63: ['Rain', '🌧️', '🌧️'],
  65: ['Heavy rain', '🌧️', '🌧️'],
  66: ['Freezing rain', '🌧️', '🌧️'],
  67: ['Freezing rain', '🌧️', '🌧️'],
  71: ['Light snow', '🌨️', '🌨️'],
  73: ['Snow', '🌨️', '🌨️'],
  75: ['Heavy snow', '❄️', '❄️'],
  77: ['Snow grains', '🌨️', '🌨️'],
  80: ['Showers', '🌦️', '🌧️'],
  81: ['Showers', '🌧️', '🌧️'],
  82: ['Heavy showers', '🌧️', '🌧️'],
  85: ['Snow showers', '🌨️', '🌨️'],
  86: ['Snow showers', '🌨️', '🌨️'],
  95: ['Thunderstorm', '⛈️', '⛈️'],
  96: ['Thunderstorm', '⛈️', '⛈️'],
  99: ['Thunderstorm', '⛈️', '⛈️']
};

export const describe = (code, isDay) => {
  const [description, day, night] = CODES[code] ?? ['Unknown', '🌡️', '🌡️'];
  return { description, icon: isDay ? day : night };
};

// Local date (YYYY-MM-DD) and hour in London, whatever the server's own timezone
export const londonNow = (d = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(d).map(p => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
};

// data is the Open-Meteo answer; now is { date, hour } in London
export const shapeForecast = (data, now) => {
  // Open-Meteo returns local London times as "YYYY-MM-DDTHH:MM" strings
  const showTomorrow = now.hour >= LAST_HOUR;
  const dayIndex = showTomorrow ? 1 : 0;
  const forecastDate = data.daily.time[dayIndex];

  const h = data.hourly;
  const hours = h.time
    .map((time, i) => ({ time, i, hour: Number(time.slice(11, 13)) }))
    .filter(({ time, hour }) => time.startsWith(forecastDate) && hour >= FIRST_HOUR && hour <= LAST_HOUR)
    .map(({ time, i, hour }) => ({
      hour,
      code: h.weather_code[i],
      isDay: h.is_day[i],
      time: time.slice(11, 16),
      temp: h.temperature_2m[i],
      pop: h.precipitation_probability[i] ?? 0,
      past: !showTomorrow && hour < now.hour
    }));
  const hourly = hours.map(({ hour, code, isDay, ...rest }) => ({ ...rest, ...describe(code, isDay) }));

  // The day in three blocks. Each shows its worst weather (the highest WMO code
  // is roughly the most severe), its temperature range and its highest chance of rain.
  const periods = PERIODS.map(([name, from, to]) => {
    const hs = hours.filter(x => x.hour >= from && x.hour <= to);
    if (!hs.length) return null;
    const worst = hs.reduce((a, b) => (b.code > a.code ? b : a));
    const temps = hs.map(x => Math.round(x.temp));
    return {
      name,
      from: `${String(from).padStart(2, '0')}`,
      to: `${String(to).padStart(2, '0')}`,
      ...describe(worst.code, worst.isDay),
      min: Math.min(...temps),
      max: Math.max(...temps),
      pop: Math.max(...hs.map(x => x.pop)),
      past: hs.every(x => x.past)
    };
  }).filter(Boolean);

  const temps = hours.map(x => Math.round(x.temp));
  const ahead = hours.filter(x => !x.past);
  const firstRain = ahead.find(x => x.pop >= RAIN_LIKELY);

  const c = data.current;
  return {
    location: 'York',
    day: showTomorrow ? 'Tomorrow' : 'Today',
    high: temps.length ? Math.max(...temps) : null,
    low: temps.length ? Math.min(...temps) : null,
    summary: summarise(firstRain, ahead[0], showTomorrow),
    rainLikely: !!firstRain,
    periods,
    current: {
      temp: c.temperature_2m,
      feels_like: c.apparent_temperature,
      humidity: c.relative_humidity_2m,
      wind_mph: c.wind_speed_10m,
      ...describe(c.weather_code, c.is_day),
      sunrise: data.daily.sunrise[dayIndex].slice(11, 16),
      sunset: data.daily.sunset[dayIndex].slice(11, 16)
    },
    hourly
  };
};
