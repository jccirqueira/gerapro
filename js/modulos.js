/* =====================================================================
   REGISTRO DE MÓDULOS DO TENANT — gate por plano (Peça 3)
   ---------------------------------------------------------------------
   Fonte única de verdade: quais módulos da sidebar o tenant pode usar.
   Alimenta: sidebar (ocultar/bloquear), navegação (App.navigateTo) e o
   gate do header. Chamado em app.js (init + store.subscribe).

   Regras em PLANOS (chave = empresas.plano):
     null                  → todos os módulos (comportamento atual)
     { ocultar: [...ids] } → ocultos (sem resquício visual)
     { bloquear: [...ids] }→ visíveis com cadeado (gatilho de upgrade)
   DESATIVADOS            → ocultos para todos (desativados pelo admin)
   ===================================================================== */
import { store } from './state.js';

window.app = window.app || {};

app.modulos = {
    // ── Regras por plano do tenant ──
    PLANOS: {
        trial: null,      // null = todos os módulos habilitados
        basico: null,
        completo: null
    },

    // Desativados pelo admin (ocultos para qualquer plano)
    DESATIVADOS: [],

    planoAtual() {
        try {
            return (store.getState().company && store.getState().company.plano) || 'trial';
        } catch (e) { return 'trial'; }
    },

    // 'ativo' | 'bloqueado' | 'oculto'
    estado(id, plano) {
        if (!id) return 'ativo';
        if (this.DESATIVADOS.includes(id)) return 'oculto';
        const regra = this.PLANOS[(plano || this.planoAtual())] || null;
        if (!regra) return 'ativo';
        if ((regra.ocultar || []).includes(id)) return 'oculto';
        if ((regra.bloquear || []).includes(id)) return 'bloqueado';
        return 'ativo';
    },

    ativo(id, plano) {
        return this.estado(id, plano) === 'ativo';
    },

    // Aplica na sidebar — idempotente (pode rodar a cada sync)
    aplicar() {
        let ocultos = 0, bloqueados = 0;
        document.querySelectorAll('.nav-item[data-target]').forEach(item => {
            const est = this.estado(item.dataset.target);
            item.classList.toggle('hidden-module', est === 'oculto');

            const jaBloqueado = item.classList.contains('nav-item-bloqueado');
            if (est === 'bloqueado') {
                if (!jaBloqueado) {
                    item.classList.add('nav-item-bloqueado');
                    item.setAttribute('title', 'Disponível no plano "' + this.planoAtual() + '"');
                    const lock = document.createElement('i');
                    lock.className = 'ph ph-lock nav-lock';
                    item.appendChild(lock);
                }
                bloqueados++;
            } else if (jaBloqueado) {
                item.classList.remove('nav-item-bloqueado');
                item.removeAttribute('title');
                const lock = item.querySelector('.nav-lock');
                if (lock) lock.remove();
            }
            if (est === 'oculto') ocultos++;
        });
        return { ocultos, bloqueados };
    },

    // Guarda chamada pelo App.navigateTo — false bloqueia a troca de view
    permitido(id) {
        const est = this.estado(id);
        if (est === 'ativo') return true;
        if (est === 'bloqueado' && window.app && typeof app.toast === 'function') {
            app.toast('Módulo disponível no plano "' + this.planoAtual() + '".', 'warning');
        }
        return false;
    }
};
