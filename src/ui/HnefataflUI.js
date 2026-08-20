import { HnefataflEngine } from '../engine/HnefataflEngine.js';

export class HnefataflUI {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.engine = new HnefataflEngine();
        this.selectedSquare = null;
        this.validMoves = [];
        this.cellSize = 44;
        this.boardPadding = 20;
        this.init();
    }

    init() {
        if (!this.container) return;
        this.render();
    }

    render() {
        this.container.innerHTML = '';
        const S = this.engine.SIZE;
        const totalSize = S * this.cellSize + this.boardPadding * 2;

        // --- Status Banner ---
        const status = document.createElement('div');
        status.className = 'hnef-status-premium';
        if (this.engine.winner) {
            status.innerHTML = `<span class="winner-glow">${this.engine.winner === 'defender' ? '🛡️ EL REY HA ESCAPADO: ¡LA GUARDIA REAL VENCE!' : '⚔️ EL REY HA CAÍDO: ¡LOS VIKINGOS DOMINAN EL MAR!'}</span>`;
        } else {
            status.innerHTML = this.engine.turn === 'attacker'
                ? '⚔️ <span class="attacker-turn">EJÉRCITO VIKINGO ATACANDO</span>'
                : '🛡️ <span class="defender-turn">DEFENDIENDO EL TRONO REAL</span>';
        }
        this.container.appendChild(status);

        // --- Board Wrapper ---
        const wrap = document.createElement('div');
        wrap.className = 'hnef-svg-wrap';

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', `0 0 ${totalSize} ${totalSize}`);
        svg.setAttribute('width', '100%');
        svg.style.maxWidth = '550px';

        // --- Definitions (Gradients, Filters) ---
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <filter id="wood-bump" x="0" y="0" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.4" numOctaves="3" result="noise" />
                <feDiffuseLighting in="noise" lighting-color="#d2b48c" surfaceScale="1">
                    <feDistantLight azimuth="45" elevation="60" />
                </feDiffuseLighting>
            </filter>
            <linearGradient id="wood-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#5d4037;stop-opacity:1" />
                <stop offset="50%" style="stop-color:#3e2723;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#2b1d1a;stop-opacity:1" />
            </linearGradient>
            <radialGradient id="king-aura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" style="stop-color:#ffd700;stop-opacity:0.6" />
                <stop offset="100%" style="stop-color:#ffd700;stop-opacity:0" />
            </radialGradient>
            <filter id="piece-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="2" />
                <feOffset dx="2" dy="2" result="offsetblur" />
                <feComponentTransfer><feFuncA type="linear" slope="0.5"/></feComponentTransfer>
                <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
        `;
        svg.appendChild(defs);

        // --- Table/Board Background ---
        const boardBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        boardBg.setAttribute('width', totalSize);
        boardBg.setAttribute('height', totalSize);
        boardBg.setAttribute('fill', 'url(#wood-grad)');
        boardBg.setAttribute('rx', '10');
        svg.appendChild(boardBg);

        // --- Draw Squares ---
        for (let r = 0; r < S; r++) {
            for (let c = 0; c < S; c++) {
                const x = this.boardPadding + c * this.cellSize;
                const y = this.boardPadding + r * this.cellSize;
                const isSpecial = this.engine.isCorner(r, c) || this.engine.isThrone(r, c);
                const isSelected = this.selectedSquare && this.selectedSquare.r === r && this.selectedSquare.c === c;
                const isMove = this.validMoves.some(m => m.r === r && m.c === c);

                const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x', x);
                rect.setAttribute('y', y);
                rect.setAttribute('width', this.cellSize);
                rect.setAttribute('height', this.cellSize);

                // Styling base square
                let fill = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
                if (isSpecial) fill = 'rgba(212, 175, 55, 0.15)';
                if (isSelected) fill = 'rgba(255, 255, 0, 0.2)';
                if (isMove) fill = 'rgba(0, 255, 0, 0.15)';

                rect.setAttribute('fill', fill);
                rect.setAttribute('stroke', isSpecial ? 'rgba(212, 175, 55, 0.4)' : 'rgba(255,255,255,0.05)');
                rect.setAttribute('stroke-width', '1');
                svg.appendChild(rect);

                // Celtic symbols for special squares
                if (isSpecial) {
                    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                    icon.setAttribute('x', x + this.cellSize / 2);
                    icon.setAttribute('y', y + this.cellSize / 2 + 5);
                    icon.setAttribute('text-anchor', 'middle');
                    icon.setAttribute('fill', 'rgba(212, 175, 55, 0.3)');
                    icon.setAttribute('font-size', '18');
                    icon.textContent = this.engine.isCorner(r, c) ? '✕' : '✧';
                    svg.appendChild(icon);
                }

                // Movement indicator dot
                if (isMove && !this.engine.getPiece(r, c)) {
                    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                    dot.setAttribute('cx', x + this.cellSize / 2);
                    dot.setAttribute('cy', y + this.cellSize / 2);
                    dot.setAttribute('r', 4);
                    dot.setAttribute('fill', '#4f4');
                    dot.setAttribute('opacity', '0.6');
                    svg.appendChild(dot);
                }

                // Click handler covering square
                const clickArea = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                clickArea.setAttribute('x', x);
                clickArea.setAttribute('y', y);
                clickArea.setAttribute('width', this.cellSize);
                clickArea.setAttribute('height', this.cellSize);
                clickArea.setAttribute('fill', 'transparent');
                clickArea.style.cursor = 'pointer';
                clickArea.onclick = () => this.handleClick(r, c);
                svg.appendChild(clickArea);
            }
        }

        // --- Draw Pieces ---
        for (let r = 0; r < S; r++) {
            for (let c = 0; c < S; c++) {
                const piece = this.engine.getPiece(r, c);
                if (piece) {
                    const g = this.createPieceElement(piece, r, c);
                    svg.appendChild(g);
                }
            }
        }

        wrap.appendChild(svg);
        this.container.appendChild(wrap);

        // --- Legend ---
        const footer = document.createElement('div');
        footer.className = 'hnef-footer-premium';
        footer.innerHTML = `
            <div class="legend-item"><span class="piece-sample attacker"></span> Atacantes</div>
            <div class="legend-item"><span class="piece-sample defender"></span> Defensores</div>
            <div class="legend-item"><span class="piece-sample king"></span> El Rey</div>
        `;
        this.container.appendChild(footer);
    }

    createPieceElement(type, r, c) {
        const x = this.boardPadding + c * this.cellSize + this.cellSize / 2;
        const y = this.boardPadding + r * this.cellSize + this.cellSize / 2;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('filter', 'url(#piece-shadow)');
        g.style.pointerEvents = 'none';
        g.dataset.r = r;
        g.dataset.c = c;

        if (type === 'king') {
            // Aura for king
            const aura = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            aura.setAttribute('cx', x); aura.setAttribute('cy', y);
            aura.setAttribute('r', this.cellSize * 0.45);
            aura.setAttribute('fill', 'url(#king-aura)');
            g.appendChild(aura);

            const crown = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            crown.setAttribute('d', `M${x - 12},${y + 8} L${x + 12},${y + 8} L${x + 12},${y - 8} L${x + 6},${y - 2} L${x},${y - 12} L${x - 6},${y - 2} L${x - 12},${y - 8} Z`);
            crown.setAttribute('fill', '#ffd700');
            crown.setAttribute('stroke', '#8a6500');
            crown.setAttribute('stroke-width', '1');
            g.appendChild(crown);

            const jewel = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            jewel.setAttribute('cx', x); jewel.setAttribute('cy', y + 2);
            jewel.setAttribute('r', 2.5);
            jewel.setAttribute('fill', '#f00');
            g.appendChild(jewel);
        } else {
            const isAttacker = type === 'attacker';
            const shield = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            shield.setAttribute('cx', x); shield.setAttribute('cy', y);
            shield.setAttribute('r', this.cellSize * 0.35);
            shield.setAttribute('fill', isAttacker ? '#6b3a33' : '#3a668c');
            shield.setAttribute('stroke', isAttacker ? '#3e1d19' : '#1e3a5a');
            shield.setAttribute('stroke-width', '2');
            g.appendChild(shield);

            // Shield rim
            const rim = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            rim.setAttribute('cx', x); rim.setAttribute('cy', y);
            rim.setAttribute('r', this.cellSize * 0.35 - 1);
            rim.setAttribute('fill', 'none');
            rim.setAttribute('stroke', 'rgba(255,255,255,0.1)');
            rim.setAttribute('stroke-width', '1.5');
            g.appendChild(rim);

            // Shield center (boss)
            const boss = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            boss.setAttribute('cx', x); boss.setAttribute('cy', y);
            boss.setAttribute('r', 5);
            boss.setAttribute('fill', '#999');
            boss.setAttribute('stroke', '#333');
            g.appendChild(boss);
        }

        return g;
    }

    handleClick(r, c) {
        if (this.engine.winner) return;

        const piece = this.engine.getPiece(r, c);
        const turn = this.engine.turn;

        // Move execution
        if (this.selectedSquare && this.validMoves.some(m => m.r === r && m.c === c)) {
            const fromR = this.selectedSquare.r;
            const fromC = this.selectedSquare.c;

            this.engine.move(fromR, fromC, r, c);
            this.selectedSquare = null;
            this.validMoves = [];

            this.render(); // Basic re-render for now (could be optimized with pieces moving)

            // AI Turn
            if (!this.engine.winner && this.engine.turn === 'attacker') {
                setTimeout(() => {
                    const aiMove = this.engine.getAIMove();
                    if (aiMove) {
                        this.engine.move(aiMove.fromR, aiMove.fromC, aiMove.toR, aiMove.toC);
                        this.render();
                    }
                }, 600);
            }
            return;
        }

        // Selection
        if (piece && ((turn === 'defender' && (piece === 'defender' || piece === 'king')) ||
            (turn === 'attacker' && piece === 'attacker'))) {
            this.selectedSquare = { r, c };
            this.validMoves = this.engine.getValidMoves(r, c);
        } else {
            this.selectedSquare = null;
            this.validMoves = [];
        }
        this.render();
    }

    reset() {
        this.engine.initBoard();
        this.selectedSquare = null;
        this.validMoves = [];
        this.render();
    }
}

