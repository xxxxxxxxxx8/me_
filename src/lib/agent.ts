/** A browser string in words people use: "Chrome on Linux". Only a hint, because anyone can send any string. */
const BROWSERS: [RegExp, string][] = [
  [/\bEdgA?\/|\bEdgiOS\//, 'Edge'], [/\bOPR\//, 'Opera'], [/\bSamsungBrowser\//, 'Samsung Internet'],
  [/\bFirefox\/|\bFxiOS\//, 'Firefox'], [/\b(HeadlessChrome|Chrome|CriOS)\//, 'Chrome'], [/\bVersion\/.*\bSafari\//, 'Safari'],
];
const SYSTEMS: [RegExp, string][] = [
  [/Android/, 'Android'], [/iPhone|iPad|iPod/, 'iOS'], [/Windows/, 'Windows'], [/Mac OS X|Macintosh/, 'macOS'], [/CrOS/, 'ChromeOS'], [/Linux|X11/, 'Linux'],
];

export function describeAgent(agent: string): string {
  const browser = BROWSERS.find(([test]) => test.test(agent))?.[1];
  const system = SYSTEMS.find(([test]) => test.test(agent))?.[1];
  if (browser) return system ? `${browser} on ${system}` : browser;
  return agent.trim().split(/[\s(/]/)[0]?.slice(0, 40) || 'Unknown';
}
