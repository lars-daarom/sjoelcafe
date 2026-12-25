// Kleurt de zone achter de statusbalk en onderbalk van Safari mee met de rand van het scherm
const root = document.documentElement, meta = document.querySelector('meta[name="theme-color"]'); let nu = '';
export function verf(boven, onder = boven) { const k = boven + onder; if (k === nu) return; nu = k; root.style.setProperty('--edge-top-background', boven); root.style.setProperty('--edge-bottom-background', onder); root.style.background = boven; document.body.style.background = onder; meta?.setAttribute('content', boven); }
