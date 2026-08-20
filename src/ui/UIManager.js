import { VisualManager } from './VisualManager.js';

export class UIManager {
    static init() {
        this.bindSplashScreen();
        this.bindTabs();
        this.bindEvolutionCards();
        this.bindThemeSwitcher();
    }

    static bindSplashScreen() {
        const btnGuest = document.getElementById('btn-enter-guest');
        const splashModal = document.getElementById('splash-screen');
        const mainContent = document.getElementById('main-content');
        
        const enterApp = (username) => {
            if (window.gsap) {
                gsap.to(splashModal, {
                    autoAlpha: 0,
                    scale: 1.1,
                    duration: 0.8,
                    ease: "power2.inOut",
                    onComplete: () => {
                        splashModal.classList.remove('active');
                        splashModal.style.display = 'none';
                        mainContent.classList.remove('hidden');
                        
                        gsap.fromTo(mainContent, 
                            { opacity: 0, y: 30 },
                            { opacity: 1, y: 0, duration: 1, ease: "back.out(1.7)" }
                        );

                        // ACTIVAR PESTAÑA DE BIENVENIDA POR DEFECTO
                        const welcomeBtn = document.querySelector(`[data-tab="tab-welcome"]`);
                        if (welcomeBtn) welcomeBtn.click();
                        else {
                           document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
                           document.getElementById('tab-welcome').classList.remove('hidden');
                        }

                        window.dispatchEvent(new Event('resize'));
                    }
                });
            } else {
                splashModal.classList.remove('active');
                setTimeout(() => {
                    splashModal.style.display = 'none';
                    mainContent.classList.remove('hidden');
                    
                    const welcomeBtn = document.querySelector(`[data-tab="tab-welcome"]`);
                    if (welcomeBtn) welcomeBtn.click();
                    else {
                       document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
                       document.getElementById('tab-welcome').classList.remove('hidden');
                    }

                    window.dispatchEvent(new Event('resize'));
                }, 800);
            }

            const headerLogo = document.querySelector('.header-logo');
            if (headerLogo) {
                headerLogo.textContent = `HISTORIAS - ${username}`;
                headerLogo.style.fontSize = "1.4rem"; 
            }
        };

        if (btnGuest) {
            btnGuest.addEventListener('click', (e) => {
                e.preventDefault();
                enterApp('Invitado');
            });
        }

    }

    static bindTabs() {
        const allTabs = document.querySelectorAll('.tab-btn[data-tab], .tab-btn-sub[data-tab]');
        const panels = document.querySelectorAll('.tab-panel');

        const activateTab = (tabId) => {
            const targetPanel = document.getElementById(tabId);
            if (!targetPanel) return;

            // Remove active classes from all
            allTabs.forEach(t => t.classList.remove('active'));

            const currentPanel = Array.from(panels).find(p => !p.classList.contains('hidden'));

            if (currentPanel && currentPanel !== targetPanel) {
                if (window.gsap) {
                    gsap.to(currentPanel, {
                        opacity: 0,
                        y: -20,
                        duration: 0.3,
                        onComplete: () => {
                            currentPanel.classList.add('hidden');
                            targetPanel.classList.remove('hidden');
                            gsap.fromTo(targetPanel,
                                { opacity: 0, y: 20 },
                                { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }
                            );
                        }
                    });
                } else {
                    panels.forEach(p => p.classList.add('hidden'));
                    targetPanel.classList.remove('hidden');
                }
            } else if (!currentPanel) {
                targetPanel.classList.remove('hidden');
            }

            // Mark matching tab button active
            const matchingBtn = document.querySelector(`[data-tab="${tabId}"]`);
            if (matchingBtn) matchingBtn.classList.add('active');
        };

        // Expose globally so that HTML onclick="switchTab(...)" works
        window.switchTab = activateTab;

        allTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                if (e.target.classList.contains('dropbtn')) return;
                window.switchTab(tab.dataset.tab);
            });
        });
    }

    static bindEvolutionCards() {
        const btnReadMore = document.querySelectorAll('.btn-read-more');
        const modal = document.getElementById('piece-modal');
        const btnClose = document.getElementById('piece-modal-close');

        const PIECE_DATA = {
            bishop: {
                title: "El Elefante ➔ Alfil (♗/♝)",
                context: "Originalmente llamado Gaja en sánscrito y Al-Fil en árabe (el elefante). Su movimiento asiático era un salto lento y diagonal de exactamente dos casillas. Al llegar a la frenética Europa, se convirtió en el 'Obispo' de largo alcance, capaz de cruzar todo el tablero de un solo movimiento, acelerando drásticamente el ritmo de la partida.",
                move: "Se mueve en diagonal todas las casillas que quiera. Siempre se mantiene en casillas del mismo color."
            },
            queen: {
                title: "El Visir ➔ Reina (♕/♛)",
                context: "En el juego oriental, junto al Rey se sentaba su consejero masculino de confianza, el Visir (o Firzán), que solo podía moverse un pequeño paso en diagonal. La transformación en la poderosa 'Dama' o Reina sucedió a finales del siglo XV en España, reflejando la influencia de mujeres monarcas poderosas como Isabel la Católica.",
                move: "Es la pieza más poderosa. Combina el movimiento de la torre y el alfil, pudiendo moverse en cualquier dirección (recto o diagonal)."
            },
            rook: {
                title: "El Carro ➔ Torre (♖/♜)",
                context: "En la India, esta pieza era el Carro de Guerra (Ratha). En persa se le llamó Rukh. Cuando llegó a Europa occidental, el término 'Rukh' sonaba parecido a la palabra italiana para fortaleza ('Rocca'), lo que llevó a su eventual visualización europea como un sólido bloque de piedra o Torre defensiva.",
                move: "Se mueve en línea recta (horizontal o vertical) tantas casillas como desee. Es fundamental para el enroque."
            },
            pawn: {
                title: "El Soldado: El Peón (♙/♟)",
                context: "Representando a la infantería (Padati en sánscrito), forman la línea frontal de defensa y ataque. En la Edad Media europea se inventó su avance inicial doble para agilizar las aperturas. Su habilidad de 'promoción' o coronación al llegar a la última fila ha dado lugar a las historias más heroicas del tablero.",
                move: "Avanza un paso hacia adelante (dos en su primera jugada), pero captura en diagonal. ¡Es la única pieza que no puede retroceder!"
            },
            knight: {
                title: "El Caballero: El Caballo (♘/♞)",
                context: "Representa a la caballería montada (Ashva). Notablemente, es la única pieza cuyo movimiento complejo (dos pasos en una dirección y uno ortogonal) no ha cambiado desde el siglo VI. Su habilidad única para 'saltar' piezas lo convierte en un guerrero táctico esencial.",
                move: "Su movimiento es una 'L' (2 pasos en una dirección y 1 al lado). Es el único capaz de saltar por encima de otras piezas."
            },
            king: {
                title: "La Importancia del Rey (♔/♚)",
                context: "El centro del universo del ajedrez (Rajá en la India, Shah en Persia). Aunque su rango de movimiento es limitado para simular su necesidad de ser protegido, su importancia es absoluta. Perder al Rey es perder la guerra (Jaque Mate), por lo que las verdaderas batallas se libran en su nombre.",
                move: "Se mueve solo una casilla en cualquier dirección. Debe evitar a toda costa ser amenazado."
            }
        };

        btnReadMore.forEach(btn => {
            btn.addEventListener('click', () => {
                const pieceType = btn.dataset.piece;
                const data = PIECE_DATA[pieceType];

                if (!data) return;

                // Actualizar UI del modal
                document.getElementById('piece-modal-title').textContent = data.title;
                document.getElementById('piece-modal-context-text').textContent = data.context;
                document.getElementById('piece-modal-move-text').textContent = data.move;

                // Renderizar tablero de ejemplo
                VisualManager.renderPieceDemoBoard(pieceType, 'piece-demo-board');

                // Abrir modal
                modal.classList.add('open');
            });
        });

        if (btnClose) {
            btnClose.addEventListener('click', () => {
                modal.classList.remove('open');
            });
        }

        // Cerrar al hacer clic fuera del contenido
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('open');
            }
        });
    }

    static bindThemeSwitcher() {
        const toggleBtn = document.getElementById('btn-style-toggle');
        const dropdown = document.getElementById('style-dropdown');
        const themeBtns = document.querySelectorAll('.style-menu .theme-btn');

        if (!toggleBtn || !dropdown) return;

        // --- Dropdown Toggle (click-based) ---
        const openDropdown = () => {
            dropdown.classList.remove('style-menu-closed');
            dropdown.classList.add('style-menu-open');
            toggleBtn.setAttribute('aria-expanded', 'true');
        };

        const closeDropdown = () => {
            dropdown.classList.remove('style-menu-open');
            dropdown.classList.add('style-menu-closed');
            toggleBtn.setAttribute('aria-expanded', 'false');
        };

        const isOpen = () => dropdown.classList.contains('style-menu-open');

        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isOpen()) {
                closeDropdown();
            } else {
                openDropdown();
            }
        });

        // Close on outside click
        document.addEventListener('click', (e) => {
            if (isOpen() && !dropdown.contains(e.target) && e.target !== toggleBtn) {
                closeDropdown();
            }
        });

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isOpen()) {
                closeDropdown();
                toggleBtn.focus();
            }
        });

        // --- Mark active theme visually ---
        const markActiveTheme = (themeName) => {
            themeBtns.forEach(btn => {
                btn.classList.remove('theme-active');
                if (btn.dataset.theme === themeName) {
                    btn.classList.add('theme-active');
                }
            });
        };

        // --- Apply theme to <body> ---
        const applyTheme = (theme, animate = true) => {
            const doApply = () => {
                // Remove all existing theme-* classes
                const classesToRemove = Array.from(document.body.classList).filter(c => c.startsWith('theme-'));
                if (classesToRemove.length > 0) {
                    document.body.classList.remove(...classesToRemove);
                }

                // Handle Tailwind dark mode class
                if (theme === 'light') {
                    document.body.classList.remove('dark');
                } else if (theme === 'dark') {
                    document.body.classList.add('dark');
                }

                // Apply theme class
                document.body.classList.add(`theme-${theme}`);

                // Mark active
                markActiveTheme(theme);

                // Save to localStorage
                localStorage.setItem('historychess_theme', theme);
            };

            if (animate && window.gsap) {
                gsap.to(document.body, {
                    opacity: 0.8,
                    duration: 0.2,
                    yoyo: true,
                    repeat: 1,
                    onRepeat: doApply
                });
            } else {
                doApply();
            }
        };

        // --- Theme button click handlers ---
        themeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const theme = btn.dataset.theme;
                applyTheme(theme);
                // Close dropdown after selection with a small delay for visual feedback
                setTimeout(() => closeDropdown(), 200);
            });
        });

        // --- Restore saved theme on load ---
        const savedTheme = localStorage.getItem('historychess_theme');
        if (savedTheme) {
            applyTheme(savedTheme, false);
        } else {
            // Mark default (dark) as active if no saved theme
            markActiveTheme('dark');
        }
    }
}

