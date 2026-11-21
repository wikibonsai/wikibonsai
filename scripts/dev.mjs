#!/usr/bin/env node
// runs the sites' vite dev servers together, each on its own *.localhost subdomain:
// 'main' serves wikibonsai.localhost, every other site serves <site>.wikibonsai.localhost.
// each site's port is its vite.config `server.port`; running sites link to each other
// locally (VITE_URL_<SITE>), and sites not running keep their production urls.
//
// usage: yarn dev [site...]   (`yarn dev` runs every site; `yarn dev tree` runs one)

import { spawn } from 'child_process';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITES_DIR = join(ROOT, 'sites');
const DOMAIN = 'wikibonsai.localhost';

function hostOf(site) {
  return (site === 'main') ? DOMAIN : `${site}.${DOMAIN}`;
}

function portOf(site) {
  const configPath = join(SITES_DIR, site, 'vite.config.ts');
  const text = readFileSync(configPath, 'utf8');
  const serverAt = text.indexOf('server: {');
  const match = (serverAt < 0) ? null : text.slice(serverAt).match(/port:\s*(\d+)/);
  if (match === null) {
    throw new Error(`${configPath}: no server.port to serve '${site}' on`);
  }
  return Number(match[1]);
}

const allSites = readdirSync(SITES_DIR).filter((site) => existsSync(join(SITES_DIR, site, 'vite.config.ts')));
const requested = process.argv.slice(2);
const unknown = requested.filter((site) => !allSites.includes(site));
if (unknown.length > 0) {
  console.error(`unknown site(s): ${unknown.join(', ')} (sites: ${allSites.join(', ')})`);
  process.exit(1);
}
const sites = (requested.length > 0) ? requested : allSites;

const servers = sites.map((site) => ({ site, port: portOf(site), url: `http://${hostOf(site)}:${portOf(site)}` }));
const env = { ...process.env };
for (const { site, url } of servers) {
  env[`VITE_URL_${site.toUpperCase()}`] = url;
}

const width = Math.max(...sites.map((site) => site.length));
const children = [];
let stopping = false;

function stopAll(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill('SIGTERM');
  }
  process.exitCode = code;
}

for (const { site, port, url } of servers) {
  const label = `[${site.padEnd(width)}]`;
  const child = spawn('yarn', ['vite', 'dev', '--port', String(port), '--strictPort'], {
    cwd: join(SITES_DIR, site),
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const relay = (stream, out) => {
    let buffered = '';
    stream.on('data', (chunk) => {
      buffered += chunk;
      const lines = buffered.split('\n');
      buffered = lines.pop();
      for (const line of lines) out.write(`${label} ${line}\n`);
    });
  };
  relay(child.stdout, process.stdout);
  relay(child.stderr, process.stderr);
  child.on('error', (err) => {
    console.error(`${label} failed to start: ${err.message}`);
    stopAll(1);
  });
  // one server down takes the rest with it, so a half-running set never looks healthy
  child.on('exit', (code, signal) => {
    if (stopping) return;
    console.error(`${label} exited (${signal ?? `code ${code}`}); stopping the other sites`);
    stopAll(code === 0 ? 1 : (code ?? 1));
  });
  children.push(child);
  console.log(`${label} ${url}`);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => stopAll(0));
}
