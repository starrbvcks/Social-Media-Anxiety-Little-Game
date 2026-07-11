const fs = require('fs');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const targets = await fetch('http://127.0.0.1:9223/json').then((response) => response.json());
  const target = targets.find((item) => item.type === 'page');
  if (!target) throw new Error('No Chrome page target found');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  const pending = new Map();
  let id = 0;

  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
  });

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  const cdp = (method, params = {}) => {
    id += 1;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  };

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Input.setIgnoreInputEvents', { ignore: false });
  await cdp('Page.navigate', { url: `http://127.0.0.1:5174/?capture=${Date.now()}` });
  await delay(1600);

  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 390, button: 'left', clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 390, button: 'left', clickCount: 1 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', windowsVirtualKeyCode: 13, code: 'Enter', key: 'Enter' });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: 13, code: 'Enter', key: 'Enter' });
  await delay(1200);

  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', windowsVirtualKeyCode: 68, code: 'KeyD', key: 'd' });
  await delay(11000);
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: 68, code: 'KeyD', key: 'd' });
  await delay(700);

  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', windowsVirtualKeyCode: 32, code: 'Space', key: ' ' });
  await delay(3400);
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: 32, code: 'Space', key: ' ' });
  await delay(6100);

  const screenshot = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const outPath = '.codex/posted-ending-screenshot.png';
  fs.writeFileSync(outPath, Buffer.from(screenshot.data, 'base64'));
  console.log(outPath);
  ws.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
