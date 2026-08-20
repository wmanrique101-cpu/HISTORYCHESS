// HnefataflEngine.js — Motor para Hnefatafl (Tablut 11x11 / Ajedrez Vikingo)
// Tablero 11x11. Piezas: Atacantes (oscuros, 24), Defensores (claros, 12) + Rey (1).
// Rey debe llegar a una esquina. Atacantes capturan rodeando al Rey por todos lados.

export class HnefataflEngine {
    constructor() {
        this.SIZE = 11;
        this.board = Array(this.SIZE).fill(null).map(() => Array(this.SIZE).fill(null));
        // Cells: null, 'attacker', 'defender', 'king'
        this.turn = 'attacker'; // Attackers move first
        this.winner = null;
        this.initBoard();
    }

    initBoard() {
        const S = this.SIZE;
        this.board = Array(S).fill(null).map(() => Array(S).fill(null));
        this.turn = 'attacker';
        this.winner = null;

        // King at center
        const mid = 5;
        this.board[mid][mid] = 'king';

        // Defenders around center (cross pattern)
        const defPos = [
            [3,5],[4,5],[5,3],[5,4],[5,6],[5,7],[6,5],[7,5],
            [4,4],[4,6],[6,4],[6,6]
        ];
        defPos.forEach(([r,c]) => this.board[r][c] = 'defender');

        // Attackers on edges
        const attkPos = [
            // Top edge
            [0,3],[0,4],[0,5],[0,6],[0,7],[1,5],
            // Bottom edge
            [10,3],[10,4],[10,5],[10,6],[10,7],[9,5],
            // Left edge
            [3,0],[4,0],[5,0],[6,0],[7,0],[5,1],
            // Right edge
            [3,10],[4,10],[5,10],[6,10],[7,10],[5,9]
        ];
        attkPos.forEach(([r,c]) => this.board[r][c] = 'attacker');
    }

    isCorner(r, c) {
        return (r === 0 || r === this.SIZE - 1) && (c === 0 || c === this.SIZE - 1);
    }

    isThrone(r, c) {
        return r === 5 && c === 5;
    }

    // Restricted squares: corners and throne (only king can enter)
    isRestricted(r, c) {
        return this.isCorner(r, c) || this.isThrone(r, c);
    }

    getPiece(r, c) {
        if (r < 0 || r >= this.SIZE || c < 0 || c >= this.SIZE) return null;
        return this.board[r][c];
    }

    isValidMove(fromR, fromC, toR, toC) {
        if (this.winner) return false;
        const piece = this.board[fromR][fromC];
        if (!piece) return false;

        // Turn check
        if (this.turn === 'attacker' && piece !== 'attacker') return false;
        if (this.turn === 'defender' && piece !== 'defender' && piece !== 'king') return false;

        // Must move in straight line
        if (fromR !== toR && fromC !== toC) return false;
        if (fromR === toR && fromC === toC) return false;

        // Destination must be empty
        if (this.board[toR][toC] !== null) return false;

        // Only king can land on restricted squares
        if (this.isRestricted(toR, toC) && piece !== 'king') return false;

        // Path must be clear (rook-style)
        const dr = Math.sign(toR - fromR);
        const dc = Math.sign(toC - fromC);
        let r = fromR + dr, c = fromC + dc;
        while (r !== toR || c !== toC) {
            if (this.board[r][c] !== null) return false;
            // Non-king cannot pass through restricted squares
            if (this.isRestricted(r, c) && piece !== 'king') return false;
            r += dr; c += dc;
        }
        return true;
    }

    getValidMoves(fromR, fromC) {
        const moves = [];
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                if (this.isValidMove(fromR, fromC, r, c)) moves.push({r, c});
            }
        }
        return moves;
    }

    move(fromR, fromC, toR, toC) {
        if (!this.isValidMove(fromR, fromC, toR, toC)) return false;
        const piece = this.board[fromR][fromC];

        this.board[toR][toC] = piece;
        this.board[fromR][fromC] = null;

        // Check king escape (corners)
        if (piece === 'king' && this.isCorner(toR, toC)) {
            this.winner = 'defender';
            return true;
        }

        // Check captures around the moved piece
        this._checkCaptures(toR, toC);

        // Check if king was captured
        if (this.winner) return true;

        this.turn = this.turn === 'attacker' ? 'defender' : 'attacker';
        return true;
    }

    _checkCaptures(movedR, movedC) {
        const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
        for (const [dr, dc] of dirs) {
            const nr = movedR + dr, nc = movedC + dc;
            const target = this.getPiece(nr, nc);
            if (!target) continue;

            const movedPiece = this.board[movedR][movedC];
            const movedSide = movedPiece === 'attacker' ? 'attacker' : 'defender';
            const targetSide = target === 'attacker' ? 'attacker' : 'defender';

            if (movedSide === targetSide) continue;
            if (target === 'king') continue; // King needs special capture

            // Custodian capture: target is sandwiched
            const oppR = nr + dr, oppC = nc + dc;
            const opp = this.getPiece(oppR, oppC);
            const isHostile = (p) => {
                if (!p) return false;
                const s = p === 'attacker' ? 'attacker' : 'defender';
                return s === movedSide || this.isRestricted(oppR, oppC);
            };

            // A restricted empty square (throne/corner) counts as hostile
            const oppIsHostile = (opp && (opp === movedPiece || (movedSide === 'attacker' ? opp === 'attacker' : opp !== 'attacker')))
                || (opp === null && this.isRestricted(oppR, oppC));

            if (oppIsHostile) {
                this.board[nr][nc] = null;
            }
        }

        // King capture: must be surrounded on all 4 sides by attackers (or throne/corner)
        let kingR = -1, kingC = -1;
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                if (this.board[r][c] === 'king') { kingR = r; kingC = c; break; }
            }
            if (kingR >= 0) break;
        }
        if (kingR < 0) { this.winner = 'attacker'; return; }

        const kingDirs = [[-1,0],[1,0],[0,-1],[0,1]];
        let surrounded = 0;
        for (const [dr, dc] of kingDirs) {
            const nr = kingR + dr, nc = kingC + dc;
            const p = this.getPiece(nr, nc);
            if (p === 'attacker' || (p === null && this.isRestricted(nr, nc))) surrounded++;
        }
        if (surrounded >= 4) this.winner = 'attacker';
    }

    // Simple AI for attackers
    getAIMove() {
        const moves = [];
        for (let r = 0; r < this.SIZE; r++) {
            for (let c = 0; c < this.SIZE; c++) {
                if (this.board[r][c] === 'attacker') {
                    const m = this.getValidMoves(r, c);
                    m.forEach(to => moves.push({ fromR: r, fromC: c, toR: to.r, toC: to.c }));
                }
            }
        }
        if (moves.length === 0) return null;
        return moves[Math.floor(Math.random() * moves.length)];
    }
}
