/* =====================================================================
   FAIXA DE AÇÕES RÁPIDAS — atalhos com ícone + rótulo (Peça 2)
   ---------------------------------------------------------------------
   Grupos: Cadastro | Lançamento | Relatório.
   Cada ação declara o módulo de destino: se o módulo não estiver ativo
   no plano do tenant (js/modulos.js), o botão some da faixa.
   Edição exige store.canEdit() — mesmo gate dos botões dos módulos.
   ===================================================================== */
import { store } from './state.js';

window.app = window.app || {};

app.acoesRapidas = {
    GRUPOS: [
        { id: 'cadastro',   label: 'Cadastro' },
        { id: 'lancamento', label: 'Lançamento' },
        { id: 'relatorio',  label: 'Relatório' }
    ],

    ACOES: [
        // ── Cadastro ──
        { id: 'cliente',    grupo: 'cadastro', icone: 'ph-user-plus',       label: 'Cliente',    modulo: 'clientes',            edicao: true,
          acao: () => { app.navigateTo('clientes'); app.clientes.openNewModal(); } },
        { id: 'fornecedor', grupo: 'cadastro', icone: 'ph-truck',           label: 'Fornecedor', modulo: 'fornecedores',         edicao: true,
          acao: () => { app.navigateTo('fornecedores'); app.fornecedores.openNewModal(); } },
        { id: 'material',   grupo: 'cadastro', icone: 'ph-package',            label: 'Material',   modulo: 'materiais',            edicao: true,
          acao: () => { app.navigateTo('materiais'); app.materiais.openNewModal(); } },
        { id: 'tipico',     grupo: 'cadastro', icone: 'ph-circuitry',           label: 'Típico',     modulo: 'tipicos',              edicao: true,
          acao: () => { app.navigateTo('tipicos'); app.tipicos.create(); } },

        // ── Lançamento ──
        { id: 'ptc',        grupo: 'lancamento', icone: 'ph-file-text',    label: 'Nova PTC',   modulo: 'proposta-tecnica',    edicao: true,
          acao: () => app.openPtcModal() },
        { id: 'requisicao', grupo: 'lancamento', icone: 'ph-shopping-cart', label: 'Requisição', modulo: 'compras',             edicao: true,
          acao: () => { app.navigateTo('compras'); app.compras.openNova(); } },
        { id: 'lead',       grupo: 'lancamento', icone: 'ph-target',       label: 'Lead',       modulo: 'crm',                 edicao: true,
          acao: () => { app.navigateTo('crm'); window.crm.abrirModalNovoLead(); } },
        { id: 'projeto',    grupo: 'lancamento', icone: 'ph-calendar-check', label: 'Projeto',  modulo: 'projetos',            edicao: true,
          acao: () => { app.navigateTo('projetos'); app.projetos.openModal(); } },

        // ── Relatório ──
        { id: 'rel-propostas',    grupo: 'relatorio', icone: 'ph-article',      label: 'Propostas',   modulo: 'relatorio-propostas',    edicao: false,
          acao: () => app.navigateTo('relatorio-propostas') },
        { id: 'rel-cadastros',    grupo: 'relatorio', icone: 'ph-address-book',   label: 'Cadastros',   modulo: 'relatorio-cadastros',    edicao: false,
          acao: () => app.navigateTo('relatorio-cadastros') },
        { id: 'rel-tipicos',      grupo: 'relatorio', icone: 'ph-faders',          label: 'Típicos',     modulo: 'relatorio-tipicos',      edicao: false,
          acao: () => app.navigateTo('relatorio-tipicos') },
        { id: 'rel-manufatura',   grupo: 'relatorio', icone: 'ph-presentation-chart',        label: 'Manufatura',  modulo: 'relatorio-manufatura',   edicao: false,
          acao: () => app.navigateTo('relatorio-manufatura') }
    ],

    _chave: '',

    render() {
        const host = document.getElementById('acoes-rapidas');
        if (!host) return;

        const autenticado = !!(store.getState().auth && store.getState().auth.token);
        if (!autenticado) { host.innerHTML = ''; this._chave = ''; return; }

        const podeEditar = !!store.canEdit();
        const mod = window.app.modulos;
        const plano = (mod && mod.planoAtual()) || 'trial';
        const ocultosMod = mod ? mod.DESATIVADOS.length : 0;

        // re-render somente quando os insumos mudam (subscribe dispara muito)
        const chave = [podeEditar, plano, ocultosMod, this.ACOES.length].join('|');
        if (chave === this._chave) return;
        this._chave = chave;

        const grupos = this.GRUPOS.map(g => {
            const itens = this.ACOES.filter(a => a.grupo === g.id).filter(a => {
                if (mod && !mod.ativo(a.modulo)) return false;   // módulo fora do plano
                if (a.edicao && !podeEditar) return false;       // sem permissão de edição
                return true;
            });
            if (!itens.length) return '';
            const botoes = itens.map(a =>
                `<button type="button" class="acoes-btn" title="${a.label}" onclick="app.acoesRapidas.executar('${a.id}')">
                    <i class="ph ${a.icone}"></i><span>${a.label}</span>
                </button>`
            ).join('');
            return `<span class="acoes-grupo"><span class="acoes-grupo-label">${g.label}</span>${botoes}</span>`;
        }).filter(Boolean);

        host.innerHTML = grupos.length
            ? grupos.join('<span class="acoes-sep" aria-hidden="true"></span>')
            : '';
    },

    executar(id) {
        const a = this.ACOES.find(x => x.id === id);
        if (!a) return;
        if (window.app.modulos && !app.modulos.ativo(a.modulo)) {
            app.toast('Módulo disponível no plano "' + app.modulos.planoAtual() + '".', 'warning');
            return;
        }
        try {
            a.acao();
        } catch (e) {
            console.error('[Ações rápidas] falha ao executar "' + id + '":', e);
            app.toast('Não foi possível abrir: ' + (e.message || e), 'error');
        }
    }
};

/* ── Aplicação: ao carregar + a cada mudança de estado (login/sync/plano) ── */
(function () {
    const aplicar = () => {
        try {
            app.modulos.aplicar();
            app.acoesRapidas.render();
        } catch (e) {
            console.warn('[Ações rápidas] aplicação adiada:', e);
        }
    };
    aplicar();
    store.subscribe(aplicar);
})();
