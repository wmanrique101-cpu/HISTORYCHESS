import { UIManager } from './ui/UIManager.js';
import { FideBoard } from './engine/FideBoard.js';
import { VisualManager } from './ui/VisualManager.js';
import { DraughtsUI } from './ui/DraughtsUI.js';
import { ShogiUI } from './ui/ShogiUI.js';
import { XiangqiUI } from './ui/XiangqiUI.js';
import { HnefataflUI } from './ui/HnefataflUI.js';
import { MolinoUI } from './ui/MolinoUI.js';
import { DamasChinasUI } from './ui/DamasChinasUI.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicializar la navegación visual (Pestañas, Modal)
    UIManager.init();

    // 2. Tableros estáticos históricos
    VisualManager.initHistoricBoards();

    // 3. Inicializar el Tablero Clásico (FIDE vs Stockfish)
    const fideBoard = new FideBoard('fide-board');
    fideBoard.init();

    // 4. Inicializar Damas (FMJD) — always initialized (not lazy)
    DraughtsUI.init();

    // 5–9. Lazy initialization: init on first tab visit
    const lazyGames = {
        shogi: null,
        xiangqi: null,
        hnefatafl: null,
        molino: null,
        damaschinas: null
    };

    // Map tabId → { key, factory }
    const lazyMap = {
        'tab-shogi':       { key: 'shogi',       factory: () => new ShogiUI('shogi-board') },
        'tab-xiangqi':     { key: 'xiangqi',      factory: () => new XiangqiUI('xiangqi-board') },
        'tab-hnefatafl':   { key: 'hnefatafl',    factory: () => new HnefataflUI('hnefatafl-board') },
        'tab-molino':      { key: 'molino',       factory: () => new MolinoUI('molino-board') },
        'tab-damaschinas': { key: 'damaschinas',  factory: () => new DamasChinasUI('damaschinas-board') }
    };

    // Hook into UIManager's switchTab to lazy-init games
    const originalSwitchTab = window.switchTab;
    window.switchTab = function(tabId) {
        originalSwitchTab(tabId);
        // Lazy init after a small delay to allow visibility change
        if (lazyMap[tabId] && !lazyGames[lazyMap[tabId].key]) {
            setTimeout(() => {
                const { key, factory } = lazyMap[tabId];
                lazyGames[key] = factory();
            }, 100);
        }
    };

    // Also hook tab clicks that UIManager handles internally
    Object.keys(lazyMap).forEach(tabId => {
        const tabBtn = document.querySelector(`[data-tab="${tabId}"]`);
        if (tabBtn) {
            tabBtn.addEventListener('click', () => {
                const { key, factory } = lazyMap[tabId];
                if (!lazyGames[key]) {
                    setTimeout(() => {
                        lazyGames[key] = factory();
                    }, 150);
                }
            });
        }
    });

    // --- Botones de Nueva Partida ---

    document.getElementById('btn-new-fide').addEventListener('click', () => {
        fideBoard.resetGame();
    });

    document.getElementById('btn-new-shogi').addEventListener('click', () => {
        if (!lazyGames.shogi) return;
        const s = lazyGames.shogi;
        s.engine.initBoard();
        s.engine.turn = 'black';
        s.engine.captured = { black: [], white: [] };
        s.selectedSquare = null;
        s.selectedCapturedIdx = null;
        s.render();
    });

    document.getElementById('btn-new-xiangqi').addEventListener('click', () => {
        if (!lazyGames.xiangqi) return;
        const x = lazyGames.xiangqi;
        x.engine.initBoard();
        x.engine.turn = 'red';
        x.selectedSquare = null;
        x.render();
    });

    document.getElementById('btn-new-hnefatafl').addEventListener('click', () => {
        if (lazyGames.hnefatafl) lazyGames.hnefatafl.reset();
    });

    document.getElementById('btn-new-molino').addEventListener('click', () => {
        if (lazyGames.molino) lazyGames.molino.reset();
    });

    document.getElementById('btn-new-damaschinas').addEventListener('click', () => {
        if (lazyGames.damaschinas) lazyGames.damaschinas.reset();
    });
});
