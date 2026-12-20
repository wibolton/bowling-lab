import { turbulenceIntensity, Weather } from '../physics/atmosphere';
import { Dial } from './ui';

export const SUNNY: Weather = { tempC: 28, humidity: 0.4, pressure: 101325, cloud: 0.05, sunStirring: 0, windSpeed: 1, windDeg: 90 };
export const OVERCAST: Weather = { tempC: 17, humidity: 0.8, pressure: 101000, cloud: 0.95, sunStirring: 0, windSpeed: 1, windDeg: 90 };

const WIND_NAMES = ['down the pitch', 'to off and ahead', 'to off', 'to off and behind', 'into the bowler', 'to leg and behind', 'to leg', 'to leg and ahead'];

export function WeatherDials({ w, set }: { w: Weather; set: (p: Partial<Weather>) => void }) {
  return (
    <>
      <Dial label="Cloud cover" value={w.cloud} min={0} max={1} step={0.05} onChange={(cloud) => set({ cloud })} format={(v) => `${Math.round(v * 100)}%`} hint="Acts only through ground heating, not on the ball" />
      <Dial label="Temperature" value={w.tempC} min={5} max={45} step={1} onChange={(tempC) => set({ tempC })} format={(v) => `${v} °C`} />
      <Dial label="Relative humidity" value={w.humidity} min={0} max={1} step={0.01} onChange={(humidity) => set({ humidity })} format={(v) => `${Math.round(v * 100)}%`} />
      <Dial label="Air pressure" value={w.pressure} min={83000} max={104000} step={500} onChange={(pressure) => set({ pressure })} format={(v) => `${(v / 100).toFixed(0)} hPa`} />
      <Dial label="Wind speed" value={w.windSpeed} min={0} max={10} step={0.5} onChange={(windSpeed) => set({ windSpeed })} format={(v) => `${v} m/s`} />
      <Dial label="Wind blowing" value={w.windDeg} min={0} max={315} step={45} onChange={(windDeg) => set({ windDeg })} format={(v) => WIND_NAMES[v / 45]} />
      <p className="note">Turbulence at the ball: {turbulenceIntensity(w).toFixed(1)}%</p>
    </>
  );
}
