'use strict';

const { randomUUID } = require('node:crypto');
const { createServer } = require('node:http');

/** @param {Uint8Array} html */
async function startPlayerPage(html) {
    try {
        return await listen(html, '::1', '[::1]');
    } catch {
        return listen(html, '127.0.0.1', '127.0.0.1');
    }
}

/**
 * @param {Uint8Array} html
 * @param {string} host
 * @param {string} authority
 * @returns {Promise<{ url: URL, dispose: () => void }>}
 */
function listen(html, host, authority) {
    const path = `/${randomUUID()}/`;
    return new Promise((resolve, reject) => {
        const server = createServer((request, response) => {
            const address = server.address();
            if (!address || request.method !== 'GET' || request.url !== path ||
                request.headers.host !== `${authority}:${address.port}`) {
                response.writeHead(404).end();
                return;
            }
            response.writeHead(200, {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'no-store',
                'Referrer-Policy': 'strict-origin-when-cross-origin',
                'X-Content-Type-Options': 'nosniff',
            });
            response.end(html);
        });
        server.on('error', reject);
        server.listen(0, host, () => {
            const url = new URL(`http://${authority}:${server.address().port}${path}`);
            resolve({
                url,
                dispose: () => {
                    server.close();
                    server.closeAllConnections();
                },
            });
        });
    });
}

module.exports = { startPlayerPage };
