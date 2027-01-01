import type { JourneyId } from '../features/review/journey';

/** Line icons, drawn on a 24 grid to match the arrow and tick. */
const PATHS = {
  phone: 'M8 2.500h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM11 18.500h2',
  accessory: 'M5 14v-2a7 7 0 0 1 14 0v2M4 14h3v6H6a2 2 0 0 1-2-2zM20 14h-3v6h1a2 2 0 0 0 2-2z',
  custom: 'M14 5l5 5L9 20H4v-5zM12 7l5 5',
  repair: 'M14.500 6.500a4.500 4.500 0 0 1 6-1l-3 3 1 2 2 1 2-2a4.500 4.500 0 0 1-6.500 5L9 21.500 4 17l7.500-6.500a4.500 4.500 0 0 1 3-4z',
  enquiry: 'M4 4h16v12h-8l-5 4v-4H4zM9.500 8.500a2.500 2 0 1 1 2.500 2.300',
  visit: 'M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  star: 'M12 3l2.700 5.800 6.300.800-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.800z',
  soon: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.500V12l3 2',
  up: 'M7 11v9H4v-9zM7 11l4-8a2.500 2.500 0 0 1 2.500 2.500V9H19a2 2 0 0 1 2 2.300l-1.200 7a2 2 0 0 1-2 1.700H7',
  down: 'M7 13V4H4v9zM7 13l4 8a2.500 2.500 0 0 0 2.500-2.500V15H19a2 2 0 0 0 2-2.300l-1.200-7a2 2 0 0 0-2-1.700H7',
  close: 'M6 6l12 12M18 6L6 18',
  call: 'M5 3h4l2 5-2.500 2a12 12 0 0 0 5.500 5.500l2-2.500 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z',
  pin: 'M12 21s7-6 7-11.500A7 7 0 0 0 5 9.500C5 15 12 21 12 21zM12 7.500a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  camera: 'M6 3.500h12A2.500 2.500 0 0 1 20.500 6v12a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 18V6A2.500 2.500 0 0 1 6 3.500zM12 8.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7z',
  share: 'M12 15V4m-4 4 4-4 4 4M5 12v8h14v-8',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
};
export type IconName = keyof typeof PATHS | JourneyId;
export const Icon = ({ name }: { name: IconName }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

/** Three faces of equal size, weight and colour, so no answer is made to look like the right one. */
const MOUTH: Record<string, string> = { good: 'M17 29q7 8 14 0', mixed: 'M17 31h14', bad: 'M17 33q7-8 14 0' };
export const Face = ({ mood }: { mood: string }) => (
  <svg className="face" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="21" /><g className="eyes"><circle cx="17" cy="19" r="2.800" /><circle cx="31" cy="19" r="2.800" /></g><path d={MOUTH[mood]} />
  </svg>
);
