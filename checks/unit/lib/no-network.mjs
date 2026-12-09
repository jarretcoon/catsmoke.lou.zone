// Preloaded with `node --import` by the data test (D1): every way a Node script can reach the network throws, so a tool that
// is meant to run offline proves it by running.
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';

const off = (what) => () => {
  throw new Error(`the network is off in this test: ${what} was called`);
};
globalThis.fetch = off('fetch');
for (const k of ['request', 'get']) {
  http[k] = off(`http.${k}`);
  https[k] = off(`https.${k}`);
}
net.connect = off('net.connect');
net.createConnection = off('net.createConnection');
net.Socket.prototype.connect = off('net.Socket.connect');
tls.connect = off('tls.connect');
dns.lookup = off('dns.lookup');
dns.resolve = off('dns.resolve');
