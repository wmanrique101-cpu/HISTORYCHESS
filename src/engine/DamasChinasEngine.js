// DamasChinasEngine.js — Classic 121-hole Star Board
export class DamasChinasEngine {
    constructor() {
        this.board = {}; // key: "r,c" → null | 'human' | 'ai'
        this.turn = 'human';
        this.winner = null;
        this.init();
    }

    init() {
        this.board = {};
        this.turn = 'human';
        this.winner = null;
        this._valid = new Set();
        this._buildStar();
        this._placePieces();
    }

    _buildStar() {
        // Star rows: 1,2,3,4, 13,12,11,10,9,10,11,12,13, 4,3,2,1
        const counts = [1, 2, 3, 4, 13, 12, 11, 10, 9, 10, 11, 12, 13, 4, 3, 2, 1];
        const centerCol = 12; // Middle of a 25-col grid (0-24)

        counts.forEach((n, r) => {
            const startCol = centerCol - (n - 1);
            for (let i = 0; i < n; i++) {
                const c = startCol + i * 2;
                const key = `${r},${c}`;
                this._valid.add(key);
                this.board[key] = null;
            }
        });
    }

    _placePieces() {
        // Human starts at top (rows 0-3), AI starts at bottom (rows 13-16)
        this._humanZone().forEach(([r, c]) => this.board[`${r},${c}`] = 'human');
        this._aiZone().forEach(([r, c]) => this.board[`${r},${c}`] = 'ai');
    }

    _humanZone() {
        const zone = [];
        const counts = [1, 2, 3, 4];
        const centerCol = 12;
        counts.forEach((n, r) => {
            const startCol = centerCol - (n - 1);
            for (let i = 0; i < n; i++) zone.push([r, startCol + i * 2]);
        });
        return zone;
    }

    _aiZone() {
        const zone = [];
        const counts = [4, 3, 2, 1];
        const centerCol = 12;
        const startR = 13;
        counts.forEach((n, i) => {
            const r = startR + i;
            const startCol = centerCol - (n - 1);
            for (let j = 0; j < n; j++) zone.push([r, startCol + j * 2]);
        });
        return zone;
    }

    isValid(r, c) { return this._valid.has(`${r},${c}`); }
    getPiece(r, c) { return this.board[`${r},${c}`] || null; }

    // 6 hex directions: Left, Right, Up-Left, Up-Right, Down-Left, Down-Right
    _dirs() {
        return [[0, -2], [0, 2], [-1, -1], [-1, 1], [1, -1], [1, 1]];
    }

    getValidMovesFrom(r, c) {
        const moves = [];
        // 1. Simple adjacent moves
        this._dirs().forEach(([dr, dc]) => {
            const nr = r + dr, nc = c + dc;
            if (this.isValid(nr, nc) && !this.getPiece(nr, nc)) {
                moves.push({ r: nr, c: nc, isJump: false });
            }
        });
        // 2. Jumping moves (chains)
        const jumps = this._getJumps(r, c, new Set());
        return [...moves, ...jumps];
    }

    _getJumps(r, c, visited) {
        const jumps = [];
        const key = `${r},${c}`;
        visited.add(key);

        this._dirs().forEach(([dr, dc]) => {
            const mr = r + dr, mc = c + dc;      // Middle (to jump over)
            const lr = r + dr * 2, lc = c + dc * 2; // Landing

            if (this.isValid(mr, mc) && this.getPiece(mr, mc) &&
                this.isValid(lr, lc) && !this.getPiece(lr, lc)) {
                const landKey = `${lr},${lc}`;
                if (!visited.has(landKey)) {
                    jumps.push({ r: lr, c: lc, isJump: true });
                    jumps.push(...this._getJumps(lr, lc, visited));
                }
            }
        });
        return jumps;
    }

    move(fromR, fromC, toR, toC) {
        if (this.winner) return false;
        const piece = this.getPiece(fromR, fromC);
        if (!piece || piece !== this.turn) return false;

        const moves = this.getValidMovesFrom(fromR, fromC);
        if (!moves.some(m => m.r === toR && m.c === toC)) return false;

        this.board[`${toR},${toC}`] = piece;
        this.board[`${fromR},${fromC}`] = null;

        if (this._checkWin(piece)) {
            this.winner = piece;
            return true;
        }

        this.turn = this.turn === 'human' ? 'ai' : 'human';
        return true;
    }

    _checkWin(player) {
        const targetZone = player === 'human' ? this._aiZone() : this._humanZone();
        return targetZone.every(([r, c]) => this.getPiece(r, c) === player);
    }

    getAIMove() {
        const pieces = [];
        this._valid.forEach(key => {
            if (this.board[key] === 'ai') {
                const [r, c] = key.split(',').map(Number);
                pieces.push({ r, c });
            }
        });

        const targets = this._humanZone();
        const avgT = { r: targets.reduce((a, b) => a + b[0], 0) / 10, c: targets.reduce((a, b) => a + b[1], 0) / 10 };

        let best = null, score = -Infinity;
        pieces.forEach(p => {
            this.getValidMovesFrom(p.r, p.c).forEach(m => {
                const d = Math.sqrt((m.r - avgT.r) ** 2 + (m.c - avgT.c) ** 2);
                const s = -d + (m.isJump ? 0.5 : 0);
                if (s > score) {
                    score = s;
                    best = { fromR: p.r, fromC: p.c, toR: m.r, toC: m.c };
                }
            });
        });
        return best;
    }

    getAllPositions() {
        const res = [];
        this._valid.forEach(key => {
            const [r, c] = key.split(',').map(Number);
            res.push({ r, c, piece: this.board[key] });
        });
        return res;
    }
}