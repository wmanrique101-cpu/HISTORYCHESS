import { MolinoEngine } from '../engine/MolinoEngine.js';

export class MolinoUI {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.engine = new MolinoEngine();
        this.engine.init();
        this.selectedPos = null;
        this.pieces = {}; // Map pos -> SVG element for animations
        this.init();
    }

    init() {
        if (!this.container) return;
        this.render();
    }

    _coords(idx) {
        const S = 340;
        const P = 30; // Padding
        const m = [P, S/6 + P, S/3 + P];
        const h = S/2 + P;
        const pts = [
            [m[0],m[0]],[h,m[0]],[S+2*P-m[0],m[0]],  // 0,1,2
            [m[0],h],                               // 3
                             [S+2*P-m[0],h],            // 4
            [m[0],S+2*P-m[0]],[h,S+2*P-m[0]],[S+2*P-m[0],S+2*P-m[0]], // 5,6,7
            [m[1],m[1]],[h,m[1]],[S+2*P-m[1],m[1]],   // 8,9,10
            [m[1],h],                               // 11
                             [S+2*P-m[1],h],            // 12
            [m[1],S+2*P-m[1]],[h,S+2*P-m[1]],[S+2*P-m[1],S+2*P-m[1]], // 13,14,15
            [m[2],m[2]],[h,m[2]],[S+2*P-m[2],m[2]],   // 16,17,18
            [m[2],h],                               // 19
                             [S+2*P-m[2],h],            // 20
            [m[2],S+2*P-m[2]],[h,S+2*P-m[2]],[S+2*P-m[2],S+2*P-m[2]], // 21,22,23
        ];
        const p = pts[idx];
        return { x: p[0], y: p[1] };
    }

    _lines() {
        const adj = this.engine._adj;
        const lines = new Set();
        Object.entries(adj).forEach(([a, bArr]) => {
            bArr.forEach(b => {
                const key = [Math.min(+a,b), Math.max(+a,b)].join('-');
                lines.add(key);
            });
        });
        return [...lines].map(k => k.split('-').map(Number));
    }

    render() {
        this.container.innerHTML = '';
        const eng = this.engine;

        // --- Status Banner ---
        const status = document.createElement('div');
        status.className = 'molino-status-premium';
        if (eng.winner) {
            status.innerHTML = `<span class="winner-glow">🏆 VICTORIA: ¡LAS ${eng.winner === 'white' ? 'BLANCAS' : 'NEGRAS'} HAN CONQUISTADO EL MOLINO!</span>`;
        } else {
            const phaseMsg = eng.mustRemove ? '<span class="removal-mode">⚠️ ¡MOLINO! ELIMINA UNA FICHA RIVAL</span>' : eng.message;
            status.innerHTML = `
                <div class="turn-info ${eng.turn}">
                    ${eng.turn === 'white' ? '⚪ TURNO: BLANCAS' : '⚫ TURNO: NEGRAS'}
                </div>
                <div class="phase-info">${phaseMsg}</div>
            `;
        }
        this.container.appendChild(status);

        const TOTAL = 400;
        const NODE_R = 14;

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', `0 0 ${TOTAL} ${TOTAL}`);
        svg.setAttribute('width', '100%');
        svg.style.maxWidth = '450px';
        svg.classList.add('molino-svg');

        // --- Definitions ---
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <radialGradient id="white-stone" cx="35%" cy="35%" r="50%">
                <stop offset="0%" style="stop-color:#ffffff" />
                <stop offset="100%" style="stop-color:#d1d1d1" />
            </radialGradient>
            <radialGradient id="black-stone" cx="35%" cy="35%" r="50%">
                <stop offset="0%" style="stop-color:#444" />
                <stop offset="100%" style="stop-color:#111" />
            </radialGradient>
            <filter id="stone-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="2" />
                <feOffset dx="1" dy="2" />
                <feComponentTransfer><feFuncA type="linear" slope="0.4"/></feComponentTransfer>
                <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
        `;
        svg.appendChild(defs);

        // --- Board Board ---
        const boardBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        boardBg.setAttribute('width', TOTAL); boardBg.setAttribute('height', TOTAL);
        boardBg.setAttribute('fill', '#2a1a0f'); boardBg.setAttribute('rx', '8');
        svg.appendChild(boardBg);

        // Draw lines
        this._lines().forEach(([a, b]) => {
            const pa = this._coords(a);
            const pb = this._coords(b);
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', pa.x); line.setAttribute('y1', pa.y);
            line.setAttribute('x2', pb.x); line.setAttribute('y2', pb.y);
            line.setAttribute('stroke', '#5d4037');
            line.setAttribute('stroke-width', '4');
            line.setAttribute('stroke-linecap', 'round');
            svg.appendChild(line);
        });

        // Draw nodes and interaction highlights
        for (let i = 0; i < 24; i++) {
            const { x, y } = this._coords(i);
            const piece = eng.board[i];
            const isInMill = eng.lastMill.includes(i);
            const isSel = this.selectedPos === i;
            const isRemovable = eng.mustRemove && eng.canRemove(i);
            const isMoveTarget = !eng.mustRemove && this.selectedPos !== null && !piece &&
                (eng.getPhase(eng.turn) === 'fly' || eng._adj[this.selectedPos]?.includes(i));

            // Highlight
            if (isMoveTarget || isRemovable || isSel || isInMill) {
                const glow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                glow.setAttribute('cx', x); glow.setAttribute('cy', y);
                glow.setAttribute('r', NODE_R + 6);
                let fill = 'rgba(255,255,255,0.05)';
                if (isSel) fill = 'rgba(100,255,100,0.2)';
                if (isMoveTarget) fill = 'rgba(100,255,100,0.15)';
                if (isRemovable) fill = 'rgba(255,80,80,0.25)';
                if (isInMill) fill = 'rgba(212,175,55,0.2)';
                glow.setAttribute('fill', fill);
                svg.appendChild(glow);
            }

            // Node intersection dot
            const node = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            node.setAttribute('cx', x); node.setAttribute('cy', y);
            node.setAttribute('r', NODE_R);
            node.setAttribute('fill', '#3e2723');
            node.setAttribute('stroke', '#5d4037');
            node.setAttribute('stroke-width', '2');
            svg.appendChild(node);

            // Pieces
            if (piece) {
                const pEl = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                pEl.setAttribute('cx', x); pEl.setAttribute('cy', y);
                pEl.setAttribute('r', NODE_R - 2);
                pEl.setAttribute('fill', piece === 'white' ? 'url(#white-stone)' : 'url(#black-stone)');
                pEl.setAttribute('filter', 'url(#stone-shadow)');
                pEl.setAttribute('stroke', piece === 'white' ? '#fff' : '#000');
                pEl.setAttribute('stroke-width', isSel ? '2' : '0.5');
                if (isSel) pEl.classList.add('piece-selected-glow');
                svg.appendChild(pEl);
            }

            // Invisible click target
            const target = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            target.setAttribute('cx', x); target.setAttribute('cy', y);
            target.setAttribute('r', NODE_R + 10);
            target.setAttribute('fill', 'transparent');
            target.style.cursor = 'pointer';
            target.onclick = () => this.handleClick(i);
            svg.appendChild(target);
        }

        const center = document.createElement('div');
        center.style.cssText = 'display:flex;justify-content:center;padding:1rem;';
        center.appendChild(svg);
        this.container.appendChild(center);

        // Sidebar with chip count
        const chips = document.createElement('div');
        chips.className = 'molino-chips-premium';
        chips.innerHTML = `
            <div class="chip-pool white">
                <div class="pool-header">Blanco</div>
                <div class="pool-dots">${Array(eng.toPlace.white).fill('●').join(' ')}</div>
                <div class="pool-count">Restan: ${eng.toPlace.white}</div>
            </div>
            <div class="chip-pool black">
                <div class="pool-header">Negro</div>
                <div class="pool-dots">${Array(eng.toPlace.black).fill('●').join(' ')}</div>
                <div class="pool-count">Restan: ${eng.toPlace.black}</div>
            </div>
        `;
        this.container.appendChild(chips);
    }

    handleClick(pos) {
        const eng = this.engine;
        if (eng.winner) return;

        // Allow human (white) turn only
        if (eng.turn !== 'white') return;

        if (eng.mustRemove) {
            if (eng.removeAt(pos)) {
                this.render();
                if (!eng.winner && eng.turn === 'black') {
                    setTimeout(() => this.playAI(), 800);
                }
            }
            return;
        }

        const phase = eng.getPhase('white');
        if (phase === 'place') {
            if (eng.placeAt(pos)) {
                this.render();
                if (!eng.winner && eng.turn === 'black') {
                    setTimeout(() => this.playAI(), 800);
                }
            }
        } else {
            // Select and Move
            if (this.selectedPos === pos) {
                this.selectedPos = null;
                this.render();
            } else if (eng.board[pos] === 'white') {
                this.selectedPos = pos;
                this.render();
            } else if (this.selectedPos !== null && !eng.board[pos]) {
                if (eng.selectAndMove(this.selectedPos, pos)) {
                    this.selectedPos = null;
                    this.render();
                    if (!eng.winner && !eng.mustRemove && eng.turn === 'black') {
                        setTimeout(() => this.playAI(), 800);
                    }
                }
            }
        }
    }

    playAI() {
        const eng = this.engine;
        if (eng.turn !== 'black' || eng.winner) return;

        const aiMove = eng.getAIMove();
        if (!aiMove) return;

        if (aiMove.type === 'place') {
            eng.placeAt(aiMove.pos);
        } else if (aiMove.type === 'remove') {
            eng.removeAt(aiMove.pos);
        } else {
            eng.selectAndMove(aiMove.from, aiMove.to);
        }
        
        this.render();

        if (eng.mustRemove && eng.turn === 'black') {
            setTimeout(() => this.playAI(), 700);
        }
    }

    reset() {
        this.engine.init();
        this.selectedPos = null;
        this.render();
    }
}

