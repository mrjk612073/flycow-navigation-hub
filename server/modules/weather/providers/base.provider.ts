import type { WeatherData } from '@shared/api.interface';

export interface WeatherProviderResult {
  ok: boolean;
  data?: WeatherData;
  message?: string;
}

export interface WeatherProviderOptions {
  location?: string;
  lat?: number;
  lon?: number;
  adcode?: string;
  unit: 'c' | 'f';
  apiKey?: string;
  apiHost?: string;
  customUrl?: string;
  customMapping?: string;
}

export interface WeatherProvider {
  name: string;
  getWeather(opts: WeatherProviderOptions): Promise<WeatherProviderResult>;
}

export const WEATHER_ICON_MAP: Record<string, string> = {
  '113': 'sun',
  '116': 'cloud-sun',
  '119': 'cloud',
  '122': 'cloud',
  '143': 'cloud-fog',
  '176': 'cloud-rain',
  '179': 'snowflake',
  '182': 'cloud-snow',
  '185': 'cloud-drizzle',
  '200': 'cloud-lightning',
  '227': 'snowflake',
  '230': 'snowflake',
  '248': 'cloud-fog',
  '260': 'cloud-fog',
  '263': 'cloud-drizzle',
  '266': 'cloud-drizzle',
  '281': 'cloud-drizzle',
  '284': 'cloud-drizzle',
  '293': 'cloud-rain',
  '296': 'cloud-rain',
  '299': 'cloud-rain',
  '302': 'cloud-rain',
  '305': 'cloud-rain',
  '308': 'cloud-rain',
  '311': 'cloud-snow',
  '314': 'cloud-snow',
  '317': 'cloud-snow',
  '320': 'cloud-snow',
  '323': 'snowflake',
  '326': 'snowflake',
  '329': 'snowflake',
  '332': 'snowflake',
  '335': 'snowflake',
  '338': 'snowflake',
  '350': 'cloud-hail',
  '353': 'cloud-rain',
  '356': 'cloud-rain',
  '359': 'cloud-rain',
  '362': 'cloud-snow',
  '365': 'cloud-snow',
  '368': 'snowflake',
  '371': 'snowflake',
  '374': 'cloud-hail',
  '377': 'cloud-hail',
  '386': 'cloud-lightning',
  '389': 'cloud-lightning',
  '392': 'cloud-lightning',
  '395': 'cloud-lightning',
};

export function getIconByCode(code: string | number): string {
  const key = String(code);
  return WEATHER_ICON_MAP[key] ?? 'cloud';
}

export const WEATHER_CONDITION_ZH: Record<string, string> = {
  '113': '晴',
  '116': '局部多云',
  '119': '多云',
  '122': '阴',
  '143': '薄雾',
  '176': '局部有雨',
  '179': '局部有雪',
  '182': '雨夹雪',
  '185': '冻毛毛雨',
  '200': '雷阵雨',
  '227': '吹雪',
  '230': '暴风雪',
  '248': '雾',
  '260': '冻雾',
  '263': '局部毛毛雨',
  '266': '毛毛雨',
  '281': '冻毛毛雨',
  '284': '强冻毛毛雨',
  '293': '局部小雨',
  '296': '小雨',
  '299': '局部中雨',
  '302': '中雨',
  '305': '局部大雨',
  '308': '大雨',
  '311': '冻雨',
  '314': '冻雨夹雪',
  '317': '雨夹雪',
  '320': '雨夹雪',
  '323': '局部小雪',
  '326': '小雪',
  '329': '局部中雪',
  '332': '中雪',
  '335': '局部大雪',
  '338': '大雪',
  '350': '冰粒',
  '353': '局部阵雨',
  '356': '中阵雨',
  '359': '强阵雨',
  '362': '局部雨雪',
  '365': '雨雪',
  '368': '局部阵雪',
  '371': '中阵雪',
  '374': '冰粒',
  '377': '雨夹雪',
  '386': '局部雷雨',
  '389': '强雷雨',
  '392': '局部雷雪',
  '395': '强雷雪',
};

export function getConditionZhByCode(code: string | number | undefined): string {
  if (code === undefined || code === null) return '';
  return WEATHER_CONDITION_ZH[String(code)] ?? '';
}
