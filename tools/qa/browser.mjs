import assert from 'node:assert/strict';

export async function launchBrowser(preferred) {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch (err) { throw new Error('Playwright não disponível: execute npm ci --prefix tools/qa na raiz: ' + err.message); }
  const channels = preferred ? [preferred] : ['chromium', 'msedge', 'chrome'];
  const errors = [];
  for (const channel of channels) {
    assert(['chromium', 'msedge', 'chrome'].includes(channel), 'Navegador inválido. Consulte --help.');
    try {
      const browser = await chromium.launch({ headless: true, channel: channel === 'chromium' ? undefined : channel });
      console.log(channel + ' ' + browser.version());
      return browser;
    } catch (err) { errors.push(channel + ': ' + err.message.split('\n')[0]); }
  }
  throw new Error('Não foi possível iniciar o navegador. ' + errors.join('; '));
}
