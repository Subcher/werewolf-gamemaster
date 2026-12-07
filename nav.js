// Navigation : tout élément [data-page] (onglets, boutons « → ») affiche la page visée.
(function () {
    function show(id) {
        document.querySelectorAll('section.page').forEach(p => p.classList.toggle('hidden', p.id !== id));
        document.querySelectorAll('.tabs [data-page]').forEach(t => t.setAttribute('aria-current', t.dataset.page === id ? 'page' : 'false'));
        window.scrollTo(0, 0);
        document.dispatchEvent(new CustomEvent('pageChanged', {detail: id}));
    }
    document.addEventListener('click', e => {
        const t = e.target.closest('[data-page]');
        if (!t || t.disabled) return;
        e.preventDefault();
        show(t.dataset.page);
    });
    // page de départ : Joueurs, ou Partie quand app.js a restauré une partie en cours
    const init = () => show(window.startPage || 'playersPage');
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
