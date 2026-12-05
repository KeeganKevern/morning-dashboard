// Weather from Open-Meteo (free for non-commercial use, no API key).
// Shows current conditions plus an hourly strip from 06:00 to 18:00:
// today's until 18:00, then tomorrow's.

import { TZ } from '../lib/ukTime.js';
import { londonNow, shapeForecast } from '../lib/weather.js';

const LAT = 53.9755;
const LON = -1.0908;

export default async () => {
  let data;
  try {
    data = await $fetch('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude: LAT,
        longitude: LON,
        current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
        hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
        daily: 'sunrise,sunset',
        timezone: TZ,
        forecast_days: 2,
        wind_speed_unit: 'mph'
      }
    });
  } catch (error) {
    console.error('Open-Meteo error:', error.data || error);
    throw createError({ statusCode: 502, message: 'Failed to reach Open-Meteo' });
  }

  return { ...shapeForecast(data, londonNow()), updated: new Date().toISOString() };
};
