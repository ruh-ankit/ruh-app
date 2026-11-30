// Browser tab name (Ankit 29 Nov 2026 23:52): "Ruh - <App> - <Screen>"; TEST mode puts "TEST - " in front so a
// practice screen is never mistaken for the live one. Screens call setTitle whenever they draw; Home sets plain "Ruh".
import { PROD_MODE, PO_MODE, isLive } from './config.js';

// TEST in front only while the app is in practice: once its REAL VIEW switch is on (1 Dec 00:50) the title is plain
const TEST = { Production: () => PROD_MODE === 'test' && !isLive('production'), PO: () => PO_MODE === 'test' && !isLive('po') };
export function tabTitle(app, screen) {
  const t = ['Ruh', app, screen].filter(Boolean).join(' - ');
  return (app && TEST[app] && TEST[app]() ? 'TEST - ' : '') + t;
}
export function setTitle(app, screen) {
  const t = tabTitle(app, screen);
  if (typeof document !== 'undefined' && document.title !== t) document.title = t;
}
