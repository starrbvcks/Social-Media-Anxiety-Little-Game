const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFile } = require('child_process');

const root = path.resolve(__dirname, '..', 'dist');
const screenshotPath = path.resolve(__dirname, 'posted-ending-screenshot.png');
const port = 5174;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let filePath = path.join(root, decodeURIComponent(url.pathname));
  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!path.extname(filePath)) filePath = path.join(filePath, 'index.html');
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) filePath = path.join(root, 'index.html');
  res.writeHead(200, {
    'Content-Type': types[path.extname(filePath)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const args = [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1280,720',
    '--virtual-time-budget=9000',
    `--screenshot=${screenshotPath}`,
    `http://127.0.0.1:${port}/?captureEnding=1`,
  ];
  execFile(chrome, args, (error, stdout, stderr) => {
    server.close();
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
    if (error) {
      console.error(error);
      process.exit(1);
    }
    console.log(screenshotPath);
  });
});
