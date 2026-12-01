/* =====================================================================
   TOPO DE CATEGORIAS + RAIL (Peça 1 da reforma visual)
   ---------------------------------------------------------------------
   - Fonte única: a sidebar (#main-nav). Este módulo lê categorias
     (.sidebar-section-label) e itens (.nav-item) e monta o topo:
     botão por categoria → dropdown com os módulos (ícone + rótulo).
   - Rail: a sidebar recolhe para ícones (classe .collapsed). O handler
     do hambúrguer (#toggle-sidebar) já alterna essa classe no desktop;
     aqui definimos o PADRÃO (recolhido) e persistimos a escolha.
   - Gate de plano (js/modulos.js): ocultos ficam fora do menu;
     bloqueados aparecem com aviso e a navegação é barrada (toast).
   ===================================================================== */
import { store } from './state.js';

window.app = window.app || {};

app.topNav = {
    // Rótulos curtos do topo (o dropdown mantém o nome completo)
    ROTULOS_CURTOS: { 'Gestão de Projetos': 'Projetos' },
    CHAVE_EXPANDIDO: 'gerapro_nav_expandido',

    init() {
        try {
            this._rotularItens();       // data-label para os tooltips do rail
            this._aplicarPadraoRail();  // padrão: recolhido (persistido)
            this._construir();
            this._ligarEventos();
            this._observarAtivo();
            store.subscribe(() => {
                try { this._construir(); this._sincronizarAtivo(); } catch (e) { console.warn('[TopNav] re-sync:', e); }
            });
        } catch (e) {
            console.error('[TopNav] init falhou:', e);
        }
    },

    // ── Leitura da sidebar (fonte única) ──
    _parse() {
        const nav = document.getElementById('main-nav');
        if (!nav) return [];
        const cats = [];
        let atual = null;
        nav.querySelectorAll(':scope > *').forEach(el => {
            if (el.classList && el.classList.contains('sidebar-section-label')) {
                atual = { rotulo: el.textContent.trim(), itens: [] };
                cats.push(atual);
            } else if (el.classList && el.classList.contains('nav-item')) {
                if (!atual) { atual = { rotulo: 'Principal', itens: [] }; cats.push(atual); }
                atual.itens.push(el);
            }
        });
        return cats;
    },

    _rotuloItem(el) {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('.nav-badge, .nav-lock').forEach(x => x.remove());
        return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    },

    _rotularItens() {
        document.querySelectorAll('#main-nav .nav-item').forEach(a => {
            a.dataset.label = this._rotuloItem(a);
        });
    },

    // ── Montagem do topo ──
    _construir() {
        const host = document.getElementById('top-nav');
        if (!host) return;
        const mod = window.app.modulos;
        const cats = this._parse();

        host.innerHTML = cats.map((cat, i) => {
            const itens = cat.itens.filter(a =>
                !mod || (mod.estado(a.dataset.target) !== 'oculto' && a.style.display !== 'none') // respeita gate de plano + filtro de vendedor
            );
            if (!itens.length) return '';
            const opts = itens.map(a => {
                const bloqueado = !!(mod && mod.estado(a.dataset.target) === 'bloqueado');
                const icone = a.querySelector('i');
                return `<a class="top-nav-opt${bloqueado ? ' locked' : ''}" data-target="${a.dataset.target}" role="menuitem"${bloqueado ? ' title="Disponível no plano"' : ''}>
                    <i class="${icone ? icone.className : 'ph ph-dot'}"></i>
                    <span>${this._rotuloItem(a)}</span>
                    ${bloqueado ? '<i class="ph ph-lock" style="margin-left:auto;font-size:11px;opacity:.7;"></i>' : ''}
                </a>`;
            }).join('');
            const rotuloTopo = this.ROTULOS_CURTOS[cat.rotulo] || cat.rotulo;
            return `<div class="top-nav-wrap">
                <button type="button" class="top-nav-cat" aria-haspopup="true" aria-expanded="false">${rotuloTopo}<i class="ph ph-caret-down"></i></button>
                <div class="top-nav-menu" role="menu">
                    <div class="top-nav-menu-title">${cat.rotulo}</div>
                    ${opts}
                </div>
            </div>`;
        }).join('');

        this._sincronizarAtivo();
    },

    // ── Estado ativo espelhado do #main-nav ──
    _sincronizarAtivo() {
        const ativo = document.querySelector('#main-nav .nav-item.active');
        const alvo = ativo ? ativo.dataset.target : null;
        document.querySelectorAll('.top-nav-wrap').forEach(w => {
            const cat = w.querySelector('.top-nav-cat');
            if (cat) cat.classList.toggle('active', !!(alvo && w.querySelector('.top-nav-opt[data-target="' + alvo + '"]')));
            w.querySelectorAll('.top-nav-opt').forEach(o => o.classList.toggle('active', o.dataset.target === alvo));
        });
    },

    _observarAtivo() {
        const nav = document.getElementById('main-nav');
        if (!nav || typeof MutationObserver === 'undefined') return;
        let pendente = false;
        new MutationObserver(() => {
            if (pendente) return;
            pendente = true;
            requestAnimationFrame(() => { pendente = false; this._sincronizarAtivo(); });
        }).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    },

    // ── Rail: padrão recolhido + persistência ──
    _aplicarPadraoRail() {
        const sb = document.querySelector('.app-sidebar');
        if (!sb) return;
        const expandido = localStorage.getItem(this.CHAVE_EXPANDIDO) === '1';
        sb.classList.toggle('collapsed', !expandido);
    },

    _persistirRail() {
        const sb = document.querySelector('.app-sidebar');
        if (sb) localStorage.setItem(this.CHAVE_EXPANDIDO, sb.classList.contains('collapsed') ? '0' : '1');
    },

    // ── Eventos ──
    _fecharMenus() {
        document.querySelectorAll('.top-nav-wrap.open').forEach(w => {
            w.classList.remove('open');
            const b = w.querySelector('.top-nav-cat');
            if (b) b.setAttribute('aria-expanded', 'false');
            const m = w.querySelector('.top-nav-menu');
            if (m) { m.style.position = ''; m.style.top = ''; m.style.left = ''; m.style.right = ''; }
        });
    },

    // position:fixed escapa do clip do overflow-x (rolagem das categorias)
    _posicionarMenu(wrap) {
        const menu = wrap.querySelector('.top-nav-menu');
        const btn = wrap.querySelector('.top-nav-cat');
        if (!menu || !btn) return;
        const r = btn.getBoundingClientRect();
        menu.style.position = 'fixed';
        menu.style.top = (r.bottom + 6) + 'px';
        menu.style.right = 'auto';
        const largura = menu.offsetWidth || 240;
        let left = r.left;
        if (left + largura > window.innerWidth - 8) left = window.innerWidth - largura - 8;
        menu.style.left = Math.max(8, left) + 'px';
    },

    _ligarEventos() {
        // Hambúrguer: no desktop o handler do app.js alterna .collapsed —
        // aqui só persistimos a escolha (registrado DEPOIS do handler do app).
        const btn = document.getElementById('toggle-sidebar');
        if (btn) btn.addEventListener('click', () => this._persistirRail());

        const host = document.getElementById('top-nav');
        if (host) {
            host.addEventListener('click', (e) => {
                const catBtn = e.target.closest('.top-nav-cat');
                if (catBtn) {
                    const wrap = catBtn.closest('.top-nav-wrap');
                    const jaAberto = wrap.classList.contains('open');
                    this._fecharMenus();
                    if (!jaAberto) {
                        wrap.classList.add('open');
                        catBtn.setAttribute('aria-expanded', 'true');
                        this._posicionarMenu(wrap);
                    }
                    return;
                }
                const opt = e.target.closest('.top-nav-opt');
                if (opt) {
                    const alvo = opt.dataset.target;
                    this._fecharMenus();
                    if (window.app.modulos && !app.modulos.permitido(alvo)) return; // toast do bloqueio
                    app.navigateTo(alvo);
                }
            });
        }

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.top-nav-wrap')) this._fecharMenus();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this._fecharMenus();
        });
        // Rolagem (qualquer scroll, captura) ou redimensionamento fecha o menu
        window.addEventListener('scroll', () => this._fecharMenus(), true);
        window.addEventListener('resize', () => this._fecharMenus());
    }
};

app.topNav.init();
