'use strict';

const vscode = acquireVsCodeApi();
const stage = document.getElementById('stage');
const player = document.getElementById('player');
const empty = document.getElementById('empty');
const position = document.getElementById('position');
const previous = document.getElementById('previous');
const next = document.getElementById('next');
const remove = document.getElementById('remove');
const openReel = document.getElementById('open-reel');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let queue = [];
let index = 0;
let selected = vscode.getState()?.selected;
let mounted;
let visible = false;

function render(direction = 0) {
    selected = queue[index];
    if (queue.length) {
        vscode.setState({ selected });
    }
    position.textContent = selected ? `${index + 1} / ${queue.length}` : '';
    previous.disabled = index === 0;
    next.disabled = index >= queue.length - 1;
    openReel.disabled = remove.disabled = !selected;
    empty.hidden = Boolean(selected);
    player.hidden = !selected;

    const active = visible && !document.hidden ? selected : undefined;
    if (active === mounted) {
        return;
    }
    mounted = active;
    player.replaceChildren();
    if (!active) {
        return;
    }

    const iframe = document.createElement('iframe');
    iframe.title = 'Instagram Reel';
    iframe.src = `https://www.instagram.com/reel/${active}/embed/`;
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    iframe.setAttribute('allow', 'autoplay; fullscreen');
    iframe.referrerPolicy = 'no-referrer';
    player.append(iframe);

    if (direction && !reducedMotion.matches) {
        iframe.animate([
            { transform: `translateY(${direction * 32}px)`, opacity: 0 },
            { transform: 'translateY(0)', opacity: 1 },
        ], { duration: 180, easing: 'ease-out' });
    }
}

function move(direction) {
    const target = index + direction;
    if (target >= 0 && target < queue.length) {
        index = target;
        render(direction);
        return true;
    }
    return false;
}

function navigate(direction) {
    if (move(direction)) {
        stage.focus();
    }
}

document.getElementById('feed').addEventListener('click', () => vscode.postMessage({ type: 'openFeed' }));
document.getElementById('add').addEventListener('click', () => vscode.postMessage({ type: 'add' }));
previous.addEventListener('click', () => navigate(-1));
next.addEventListener('click', () => navigate(1));
remove.addEventListener('click', () => {
    stage.focus();
    vscode.postMessage({ type: 'remove', id: selected });
});
openReel.addEventListener('click', () => vscode.postMessage({ type: 'open', id: selected }));

document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown' ||
        event.key === 'PageUp' || event.key === 'PageDown') {
        event.preventDefault();
        navigate(event.key.endsWith('Up') ? -1 : 1);
    }
});

let wheelDistance = 0;
let wheelHandled = false;
let wheelTimer;
document.addEventListener('wheel', event => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        return;
    }
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
        wheelDistance = 0;
        wheelHandled = false;
    }, 140);
    if (!wheelHandled) {
        wheelDistance += event.deltaY * (event.deltaMode === 0 ? 1 : 40);
        if (Math.abs(wheelDistance) >= 24) {
            wheelHandled = move(Math.sign(wheelDistance));
        }
    }
}, { passive: true });

window.addEventListener('message', event => {
    // VS Code replaces window.parent in the webview. Its host messages come from the webview origin.
    if (event.origin !== window.origin || event.data?.type !== 'state' || !Array.isArray(event.data.queue)) {
        return;
    }
    const state = event.data;
    queue = state.queue.filter(id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(id));
    const nextIndex = queue.indexOf(state.selected ?? selected);
    index = nextIndex >= 0 ? nextIndex : Math.max(0, Math.min(index, queue.length - 1));
    visible = state.visible === true;
    render();
});

document.addEventListener('visibilitychange', () => render());
window.addEventListener('pagehide', () => player.replaceChildren());
vscode.postMessage({ type: 'ready' });
