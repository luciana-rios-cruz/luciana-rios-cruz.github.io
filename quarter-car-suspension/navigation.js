(() => {
  const chapters = [
    ['home','Overview'],['basics','How it works'],['lab','Try the car'],
    ['engineering','Forces'],['force-equations','Differential equations'],['parameters','Parameters'],
    ['state-model','State variables'],['state-derivation','Derivatives'],['matrices','Matrices'],
    ['transfer-function','Transfer function'],['results','MATLAB & Simulink'],['references','References']
  ];
  const engineer = new Set(chapters.slice(3,10).map(([id])=>id));
  const pages = Array.from(document.querySelectorAll('[data-view]'));
  const header = document.querySelector('header');
  const chapterNav = document.getElementById('chapter-nav');
  const pager = document.getElementById('view-pager');
  const prev = document.getElementById('previous-view'), next = document.getElementById('next-view');
  let current = null;
  const label = id => chapters.find(c=>c[0]===id)?.[1];
  function render(id, scroll=true) {
    if (!label(id)) id='home';
    const old=current; current=id;
    pages.forEach(page=>page.hidden=page.dataset.view!==id);
    chapterNav.hidden=!engineer.has(id);
    const mainId=engineer.has(id)?'engineering':id;
    header.querySelectorAll('[data-main-route]').forEach(a=>{
      if(a.dataset.mainRoute===mainId)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    chapterNav.querySelectorAll('a').forEach(a=>{
      if(a.getAttribute('href')==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    const index=chapters.findIndex(c=>c[0]===id);
    pager.hidden=id==='home';
    next.querySelector('small').textContent=id==='references'?'Return to':'Next';
    [[prev,chapters[index-1]],[next,id==='references'?chapters[0]:chapters[index+1]]].forEach(([a,item])=>{
      a.hidden=!item;if(item){a.href='#'+item[0];a.querySelector('strong').textContent=item[1];}
    });
    const active=chapterNav.querySelector('[aria-current]');
    if(active && chapterNav.scrollWidth>chapterNav.clientWidth)active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    if(scroll && old!==id)window.scrollTo({top:0,behavior:'instant'});
  }
  function navigate(id) {
    if(!label(id))return;
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    render(id);
  }
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href^="#"]');
    if(!a || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    const id=a.getAttribute('href').slice(1)||'home';
    if(!label(id))return;
    event.preventDefault();
    navigate(id);
    document.querySelector('[data-view="'+id+'"]')?.focus({preventScroll:true});
  });
  pages.forEach(page=>page.tabIndex=-1);
  window.addEventListener('popstate',()=>render(location.hash.slice(1)||'home'));
  window.addEventListener('hashchange',()=>render(location.hash.slice(1)||'home'));
  // Cross-section force inspection keeps the selected force and opens its animated diagram.
  window.openForceDiagram=()=>navigate('engineering');
  render(location.hash.slice(1)||'home');
})();
