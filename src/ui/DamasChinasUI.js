import { DamasChinasEngine } from '../engine/DamasChinasEngine.js';

export class DamasChinasUI {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.engine = new DamasChinasEngine();
        this.selectedPos = null;
        this.validMoves = [];
        this.cellSize = 20; // Smaller size for bigger 17-row board
        this.init();
    }

    init() {
        if (!this.container) return;
        this.render();
    }

    _posToSVG(r, c) {
        // Standard hex mapping with offset
        const x = c * this.cellSize * 0.6 + 85; 
        const y = r * this.cellSize * 1.04 + 40;
        return { x, y };
    }

    render() {
        this.container.innerHTML = '';
        const eng = this.engine;

        // --- Status Banner ---
        const status = document.createElement('div');
        status.className = 'dch-status-premium';
        if (eng.winner) {
            status.innerHTML = `<span class="winner-glow">${eng.winner === 'human' ? '🏆 ¡VICTORIA! HAS CONQUISTADO LA CIMA' : '🤖 LA IA HA VENCIDO ESTA VEZ'}</span>`;
        } else {
            status.innerHTML = eng.turn === 'human' 
                ? '<span class="human-turn">🔵 TU TURNO: AVANZA HACIA LA ZONA OPUESTA</span>' 
                : '<span class="ai-turn">🔴 LA IA ESTA CALCULANDO SU CAMINO...</span>';
        }
        this.container.appendChild(status);

        const svgW = 450;
        const svgH = 480;

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
        svg.setAttribute('width', '100%');
        svg.style.maxWidth = '480px';
        svg.classList.add('dch-svg');

        // --- Definitions ---
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <radialGradient id="hole-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" style="stop-color:#000;stop-opacity:0.4" />
                <stop offset="100%" style="stop-color:#111;stop-opacity:0.2" />
            </radialGradient>
            <radialGradient id="human-marble" cx="35%" cy="35%" r="50%">
                <stop offset="0%" style="stop-color:#4facfe" />
                <stop offset="100%" style="stop-color:#003c8f" />
            </radialGradient>
            <radialGradient id="ai-marble" cx="35%" cy="35%" r="50%">
                <stop offset="0%" style="stop-color:#ff9a9e" />
                <stop offset="100%" style="stop-color:#8e0000" />
            </radialGradient>
            <filter id="marble-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur" />
                <feFlood flood-color="#4facfe" flood-opacity="0.5" result="color"/>
                <feComposite in="color" in2="blur" operator="in" result="glow"/>
                <feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
        `;
        svg.appendChild(defs);

        // --- Background ---
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bg.setAttribute('width', svgW); bg.setAttribute('height', svgH);
        bg.setAttribute('fill', '#0e1a14'); bg.setAttribute('rx', '15');
        svg.appendChild(bg);

        const allPos = eng.getAllPositions();
        const humanStartZone = new Set(eng._humanZone().map(([r,c])=>`${r},${c}`));
        const aiStartZone = new Set(eng._aiZone().map(([r,c])=>`${r},${c}`));

        // Draw Board Holes
        allPos.forEach(({r, c, piece}) => {
            const { x, y } = this._posToSVG(r, c);
            const key = `${r},${c}`;
            const isSelected = this.selectedPos && this.selectedPos.r === r && this.selectedPos.c === c;
            const isMove = this.validMoves.some(m => m.r === r && m.c === c);
            const isHumanHome = humanStartZone.has(key);
            const isAiHome = aiStartZone.has(key);

            // Hole base
            const hole = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            hole.setAttribute('cx', x); hole.setAttribute('cy', y); hole.setAttribute('r', 8.5);
            
            let strokeColor = 'rgba(255,255,255,0.05)';
            let fillColor = 'url(#hole-grad)';

            if (isHumanHome) strokeColor = 'rgba(79, 172, 254, 0.15)';
            if (isAiHome) strokeColor = 'rgba(255, 100, 100, 0.15)';
            if (isMove) { strokeColor = '#4f4'; fillColor = 'rgba(0,255,0,0.08)'; }
            if (isSelected) { strokeColor = '#4facfe'; fillColor = 'rgba(79, 172, 254, 0.08)'; }

            hole.setAttribute('fill', fillColor);
            hole.setAttribute('stroke', strokeColor);
            hole.setAttribute('stroke-width', isMove || isSelected ? '2' : '1');
            svg.appendChild(hole);

            // Piece
            if (piece) {
                const pieceEl = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                pieceEl.setAttribute('cx', x); pieceEl.setAttribute('cy', y); pieceEl.setAttribute('r', 7.5);
                pieceEl.setAttribute('fill', piece === 'human' ? 'url(#human-marble)' : 'url(#ai-marble)');
                pieceEl.setAttribute('stroke', piece === 'human' ? '#fdfdfd11' : '#00000022');
                pieceEl.setAttribute('stroke-width', '0.5');
                if (isSelected) pieceEl.setAttribute('filter', 'url(#marble-glow)');
                svg.appendChild(pieceEl);

                // Shine spec
                const spec = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                spec.setAttribute('cx', x - 2); spec.setAttribute('cy', y - 2);
                spec.setAttribute('r', 2);
                spec.setAttribute('fill', 'rgba(255,255,255,0.25)');
                svg.appendChild(spec);
            }

            // Move indicator
            if (isMove && !piece) {
                const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                dot.setAttribute('cx', x); dot.setAttribute('cy', y);
                dot.setAttribute('r', 2.5);
                dot.setAttribute('fill', '#4f4');
                dot.setAttribute('opacity', '0.5');
                svg.appendChild(dot);
            }

            // Hit area
            const area = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            area.setAttribute('cx', x); area.setAttribute('cy', y);
            area.setAttribute('r', 11);
            area.setAttribute('fill', 'transparent');
            area.style.cursor = 'pointer';
            area.onclick = () => this.handleClick(r, c);
            svg.appendChild(area);
        });

        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;justify-content:center;padding:1rem;';
        wrap.appendChild(svg);
        this.container.appendChild(wrap);

        // --- Legend ---
        const footer = document.createElement('div');
        footer.className = 'dch-footer-premium';
        footer.innerHTML = `
            <div class="legend-item"><span class="dch-dot human"></span> Tus piezas</div>
            <div class="legend-item"><span class="dch-dot target"></span> Zona Destino</div>
        `;
        this.container.appendChild(footer);
    }

    handleClick(r, c) {
        const eng = this.engine;
        if (eng.winner || eng.turn !== 'human') return;

        const piece = eng.getPiece(r, c);

        if (this.selectedPos && this.validMoves.some(m => m.r === r && m.c === c)) {
            eng.move(this.selectedPos.r, this.selectedPos.c, r, c);
            this.selectedPos = null;
            this.validMoves = [];
            this.render();

            if (!eng.winner && eng.turn === 'ai') {
                setTimeout(() => this.playAI(), 800);
            }
            return;
        }

        if (piece === 'human') {
            this.selectedPos = { r, c };
            this.validMoves = eng.getValidMovesFrom(r, c);
        } else {
            this.selectedPos = null;
            this.validMoves = [];
        }
        this.render();
    }

    playAI() {
        const eng = this.engine;
        if (eng.turn !== 'ai' || eng.winner) return;

        const aiMove = eng.getAIMove();
        if (aiMove) {
            eng.move(aiMove.fromR, aiMove.fromC, aiMove.toR, aiMove.toC);
        }
        this.render();
    }

    reset() {
        this.engine.init();
        this.selectedPos = null;
        this.validMoves = [];
        this.render();
    }
}

