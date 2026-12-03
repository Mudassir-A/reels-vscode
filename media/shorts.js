'use strict';

const vscode = acquireVsCodeApi();
const stage = document.getElementById('stage');
const player = document.getElementById('player');
const playerStatus = document.getElementById('player-status');
const playerOrigin = new URL(player.dataset.base).origin;
const previous = document.getElementById('previous');
const next = document.getElementById('next');
const retry = document.getElementById('retry');
const openShort = document.getElementById('open-short');
const configure = document.getElementById('configure');
const status = document.getElementById('status');

let feed = [];
let index = 0;
let visible = false;
let canLoadMore = false;
let loading = false;
let feedStatus = '';
let mounted;
let requestedFrom;
let playerTimer;
let reachedPlayerPage = false;

function render() {
    const selected = feed[index];
    if (selected) {
        vscode.setState({ selected });
    }
    status.textContent = feedStatus || (selected ? `Video ${index + 1} of ${feed.length}` : '');
    previous.disabled = !selected || (canLoadMore && index === 0);
    next.disabled = !selected || (loading && index === feed.length - 1);
    openShort.disabled = !selected;
    configure.disabled = loading;

    const active = visible && !document.hidden ? selected : undefined;
    if (active === mounted) {
        return;
    }
    mounted = active;
    clearTimeout(playerTimer);
    player.replaceChildren();
    playerStatus.textContent = '';
    reachedPlayerPage = false;
    retry.hidden = true;
    if (active) {
        const iframe = document.createElement('iframe');
        iframe.title = 'YouTube video player';
        const url = new URL(player.dataset.base);
        url.hash = active;
        iframe.src = url.href;
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        const permissions = ['autoplay', 'encrypted-media', 'fullscreen', 'picture-in-picture'];
        const supported = iframe.featurePolicy?.features();
        if (url.protocol === 'http:' && supported?.includes('loopback-network')) {
            permissions.push('loopback-network');
        } else if (url.protocol === 'http:' && supported?.includes('local-network-access')) {
            permissions.push('local-network-access');
        }
        iframe.setAttribute('allow', permissions.join('; '));
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        playerStatus.textContent = 'Loading the YouTube player…';
        playerTimer = setTimeout(() => {
            playerStatus.textContent = reachedPlayerPage
                ? 'YouTube did not respond in the sidebar. Try the next video or open this one on YouTube.'
                : url.protocol === 'http:'
                    ? 'VS Code could not reach the local player page. Configure an HTTPS Player Page URL in the Shorts Sidebar settings.'
                    : 'VS Code could not load the HTTPS player page. Check the Player Page URL in the Shorts Sidebar settings.';
            retry.hidden = false;
        }, 12000);
        player.append(iframe);
    }
}

function move(direction) {
    if (!feed.length) {
        return false;
    }
    const target = index + direction;
    if (target >= 0 && target < feed.length) {
        index = target;
    } else if (!canLoadMore) {
        index = (target + feed.length) % feed.length;
    } else if (direction > 0 && !loading) {
        requestedFrom = feed[index];
        loading = true;
        feedStatus = 'Loading more videos…';
        vscode.postMessage({ type: 'more' });
    } else {
        return false;
    }
    render();
    return true;
}

function navigate(direction) {
    if (move(direction)) {
        stage.focus();
    }
}

configure.addEventListener('click', () => vscode.postMessage({ type: 'configure' }));
previous.addEventListener('click', () => navigate(-1));
next.addEventListener('click', () => navigate(1));
retry.addEventListener('click', () => {
    stage.focus();
    mounted = undefined;
    render();
});
openShort.addEventListener('click', () => vscode.postMessage({ type: 'open', id: feed[index] }));

document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
    }
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(event.key)) {
        event.preventDefault();
        navigate(event.key.endsWith('Up') ? -1 : 1);
    }
});

let wheelHandled = false;
let wheelTimer;
document.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        return;
    }
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelHandled = false; }, 140);
    if (!wheelHandled) {
        wheelHandled = move(Math.sign(event.deltaY));
    }
}, { passive: true });

window.addEventListener('message', event => {
    if (event.origin === playerOrigin && event.source === player.firstElementChild?.contentWindow) {
        switch (event.data?.type) {
            case 'shorts-player-page':
                reachedPlayerPage = true;
                playerStatus.textContent = 'Waiting for YouTube…';
                break;
            case 'shorts-player-ready':
                clearTimeout(playerTimer);
                playerStatus.textContent = '';
                retry.hidden = true;
                break;
            case 'shorts-player-error':
                clearTimeout(playerTimer);
                retry.hidden = true;
                playerStatus.textContent = Number.isInteger(event.data.code)
                    ? `YouTube player error ${event.data.code}. Try the next video or open this one on YouTube.`
                    : 'YouTube could not play this video in the sidebar.';
                break;
        }
        return;
    }
    if (event.origin !== window.origin || event.data?.type !== 'state' || !Array.isArray(event.data.feed)) {
        return;
    }
    const state = event.data;
    const selected = feed[index] ?? vscode.getState()?.selected;
    feed = state.feed.filter(id => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id));
    index = Math.max(0, feed.indexOf(selected));
    visible = state.visible === true;
    canLoadMore = state.canLoadMore === true;
    loading = state.loading === true;
    feedStatus = typeof state.status === 'string' ? state.status : '';
    if (requestedFrom && !loading) {
        if (requestedFrom === selected && index + 1 < feed.length) {
            index++;
        } else if (requestedFrom === selected && !canLoadMore) {
            index = 0;
        }
        requestedFrom = undefined;
    }
    render();
});

document.addEventListener('visibilitychange', render);
window.addEventListener('pagehide', () => {
    clearTimeout(playerTimer);
    player.replaceChildren();
    mounted = undefined;
});
window.addEventListener('pageshow', render);
vscode.postMessage({ type: 'ready' });
