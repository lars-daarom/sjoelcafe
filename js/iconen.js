// Eigen iconenset op een raster van 24, lijn 1.9, ronde einden
const s = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const I = {
  spelen: s('<path d="M3 20V8.5A3.5 3.5 0 0 1 6.5 5h11A3.5 3.5 0 0 1 21 8.5V20"/><path d="M7.5 20v-5.5a4.5 4.5 0 0 1 9 0V20"/>'),
  records: s('<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.5H4.3c0 3.2 1.3 4.8 3.7 5M16.5 5.5h3.2c0 3.2-1.3 4.8-3.7 5M12 14v3.5M8.5 20.5c0-1.9 1.5-3 3.5-3s3.5 1.1 3.5 3z"/>'),
  film: s('<rect x="3" y="5" width="18" height="14" rx="3.5"/><path d="M10.3 9.3v5.4l4.5-2.7z" fill="currentColor"/>'),
  min: s('<path d="M6 12h12"/>'), plus: s('<path d="M12 6v12M6 12h12"/>'), x: s('<path d="M7 7l10 10M17 7 7 17"/>'), herhaal: s('<path d="M5 12a7 7 0 1 0 2.3-5.2"/><path d="M7.8 3v4.2H12"/>'),
  camera: s('<path d="M4 8.8A2.8 2.8 0 0 1 6.8 6h1.500l1.3-1.900h4.800L15.7 6h1.500A2.8 2.8 0 0 1 20 8.800v7.400a2.8 2.8 0 0 1-2.8 2.800H6.800A2.8 2.8 0 0 1 4 16.200z"/><circle cx="12" cy="12.3" r="3.4"/>'), potlood: s('<path d="m5 19 .8-3.600L15.9 5.300a1.9 1.9 0 0 1 2.8 2.800L8.6 18.200z"/><path d="m14 7.2 2.8 2.8"/>'), deel: s('<path d="M12 14.500V4M8.3 7.2 12 3.600l3.7 3.6"/><path d="M8 11H7a2 2 0 0 0-2 2v5.500a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-1"/>'), fotos: s('<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="8.5" cy="10" r="1.5"/><path d="m4 17 5-4.3 3.3 2.8 3.2-3.3 5 4.6"/>'),
  meer: s('<g fill="currentColor" stroke="none"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></g>'),
  geluid: s('<path d="M4 9.8v4.4h3.2l4.3 3.6V6.2L7.2 9.8z"/><path d="M15 9.3a3.8 3.8 0 0 1 0 5.4M17.6 6.8a7.4 7.4 0 0 1 0 10.4"/>'), stil: s('<path d="M4 9.8v4.4h3.2l4.3 3.6V6.2L7.2 9.8z"/><path d="m15.5 9.8 4.4 4.4M19.9 9.8l-4.4 4.4"/>'),
  vink: s('<path d="m5.5 12.5 4.2 4.2 8.8-9.4"/>'), terug: s('<path d="M14.5 5.5 8 12l6.5 6.5"/>'), slot: s('<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.8"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
};
