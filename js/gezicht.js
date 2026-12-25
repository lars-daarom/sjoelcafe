// Selfies: gemaakt met de camera of gekozen uit foto's. Ze worden verkleind en blijven op dit apparaat.
const M = 360;
export function vierkant(bron, bw, bh, spiegel = false) { const c = document.createElement('canvas'); c.width = c.height = M; const x = c.getContext('2d'), s = Math.min(bw, bh); if (spiegel) { x.translate(M, 0); x.scale(-1, 1); } x.imageSmoothingQuality = 'high'; x.drawImage(bron, (bw - s) / 2, (bh - s) / 2.3, s, s, 0, 0, M, M); return c.toDataURL('image/jpeg', .84); }
export async function uitBestand(f) { const u = URL.createObjectURL(f), i = new Image(); try { await new Promise((ok, nee) => { i.onload = ok; i.onerror = nee; i.src = u; }); return vierkant(i, i.naturalWidth, i.naturalHeight); } finally { URL.revokeObjectURL(u); } }
export async function camera(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('geen camera');
  const s = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: 'user', width: {ideal: 1280}, height: {ideal: 720}}}); video.srcObject = s; video.muted = true; video.playsInline = true; try { await video.play(); } catch {}
  return {stop() { s.getTracks().forEach(t => t.stop()); video.srcObject = null; }, maak: () => vierkant(video, video.videoWidth, video.videoHeight, true)};
}
