/**
 * Rehberin resimleri, `t.tutorial.steps` ile ayni sirada. `weather` hava simgesini, `severity` onay,
 * ucgen ve sekizgeni birlikte gosterir; digerleri dugme simgesidir.
 */
export const GUIDE_PICTURES = ['weather', 'pin', 'map', 'clock', 'lamp', 'severity', 'chat'] as const;

export type GuidePicture = (typeof GUIDE_PICTURES)[number];
