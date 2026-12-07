// nav.js: gère le burger menu et la navigation entre pages (players/game/roles/settings)
(function(){
  function init(){
    try {
      function q(sel){return document.querySelector(sel)}
      function qa(sel){return Array.from(document.querySelectorAll(sel))}
      const burger = q('#burger');
      const sidebar = q('#sidebar');
      console.log('[nav] init called', {burger: !!burger, sidebar: !!sidebar});
      // if DOM not ready or expected elements missing, abort gracefully (will try again on next DOMContentLoaded)
      if(!burger || !sidebar) return;
      const links = Array.from(sidebar.querySelectorAll('a[data-page]'));
      const pages = qa('section.page');

      // create backdrop element to detect outside clicks (and dim content)
      let backdrop = q('#sidebarBackdrop');
      if(!backdrop){
        backdrop = document.createElement('div');
        backdrop.id = 'sidebarBackdrop';
        backdrop.className = 'sidebar-backdrop hidden';
        // defensive inline styles to avoid blocking clicks if CSS is missing
        backdrop.style.position = 'fixed';
        backdrop.style.left = '0';
        backdrop.style.top = '0';
        backdrop.style.right = '0';
        backdrop.style.bottom = '0';
        // keep backdrop z-index low so sidebar stays above it
        backdrop.style.zIndex = '30';
        backdrop.style.background = 'rgba(0,0,0,0.35)';
        backdrop.style.display = 'none';
        backdrop.style.pointerEvents = 'none';
        document.body.appendChild(backdrop);
      }

      function showBackdrop(){ backdrop.classList.remove('hidden'); backdrop.style.display = 'block'; backdrop.style.pointerEvents = 'auto'; }
      function hideBackdrop(){ backdrop.classList.add('hidden'); backdrop.style.display = 'none'; backdrop.style.pointerEvents = 'none'; }

      function closeSidebar(){ sidebar.classList.add('hidden'); hideBackdrop(); sidebar.style.zIndex = ''; }
      function openSidebar(){ sidebar.classList.remove('hidden'); sidebar.style.zIndex = '60'; showBackdrop(); }
      function toggleSidebar(){ if(sidebar.classList.contains('hidden')) openSidebar(); else closeSidebar(); }

      burger.addEventListener('click', ()=> { console.log('[nav] burger clicked'); toggleSidebar(); });

      // clicking on backdrop (outside) closes the sidebar
      backdrop.addEventListener('click', ()=>{ console.log('[nav] backdrop clicked'); closeSidebar(); });

      // also close on Escape key
      document.addEventListener('keydown', (ev)=>{ if(ev.key === 'Escape' || ev.key === 'Esc'){ if(!sidebar.classList.contains('hidden')) { console.log('[nav] escape pressed closing sidebar'); closeSidebar(); } }});

      links.forEach(a => a.addEventListener('click', e => {
        try {
          e.preventDefault();
          const id = a.dataset.page;
          console.log('[nav] link click', id);
          pages.forEach(p => p.id===id ? p.classList.remove('hidden') : p.classList.add('hidden'));
          // dispatch event so app.js can react (e.g., renderPlayers)
          document.dispatchEvent(new CustomEvent('pageChanged', { detail: id }));
          closeSidebar();
        } catch (err) {
          console.warn('nav.js: erreur au clic sur lien de navigation', err);
        }
      }));
      // default to players page (or the game page when app.js restored a game in progress)
      const start = window.startPage || 'playersPage';
      pages.forEach(p => p.id===start ? p.classList.remove('hidden') : p.classList.add('hidden'));
      document.dispatchEvent(new CustomEvent('pageChanged', { detail: start }));
      console.log('[nav] initialized, links:', links.map(l=>l.dataset.page));
    } catch (e) {
      console.warn('nav.js init failed', e);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();