(() => {
  const section = document.getElementById('background');
  const intro = section.querySelector(':scope > header');
  const heading = intro.querySelector('h2');
  const dialog = section.querySelector('.background-inspector');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const dialogImage = dialog.querySelector('img');
  const dialogTitle = dialog.querySelector('h3');
  const controls = document.createElement('div');
  controls.className = 'bg-inspector-controls';
  let evidence = [];
  let inspected = 0;
  let opener;

  function element(tag, name, text) {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (text) node.textContent = text;
    return node;
  }

  function button(text, label, className) {
    const node = element('button',className,text);
    node.type = 'button';
    if (label) node.setAttribute('aria-label',label);
    return node;
  }

  const back = button('Previous','Previous evidence image');
  const forward = button('Next','Next evidence image');
  const zoom = button('Zoom in');
  const count = element('span','bg-inspector-count');
  const viewport = element('div','bg-inspector-viewport');
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label','Original evidence image. When zoomed, drag or use the arrow keys to pan.');
  viewport.append(dialogImage);
  controls.append(back,count,forward,zoom);
  dialog.append(viewport,controls);
  dialog.classList.add('bg-document-viewer');

  function showEvidence(index) {
    inspected = (index + evidence.length) % evidence.length;
    const link = evidence[inspected];
    dialogTitle.textContent = link.getAttribute('aria-label').replace(/^Inspect /,'');
    dialogImage.alt = dialogTitle.textContent;
    dialogImage.src = link.href;
    viewport.classList.remove('zoomed');
    viewport.scrollTo(0,0);
    zoom.textContent = 'Zoom in';
    zoom.setAttribute('aria-pressed','false');
    back.hidden = forward.hidden = evidence.length < 2;
    count.textContent = (inspected + 1) + ' / ' + evidence.length;
  }

  back.onclick = () => showEvidence(inspected - 1);
  forward.onclick = () => showEvidence(inspected + 1);
  zoom.onclick = () => {
    const enlarged = viewport.classList.toggle('zoomed');
    zoom.setAttribute('aria-pressed',String(enlarged));
    zoom.textContent = enlarged ? 'Zoom out' : 'Zoom in';
    viewport.focus();
  };
  let drag;
  viewport.addEventListener('pointerdown',event => {
    if (event.pointerType === 'touch' || event.button !== 0 || !viewport.classList.contains('zoomed')) return;
    drag = {x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove',event => {
    if (drag) viewport.scrollTo(drag.left + drag.x - event.clientX, drag.top + drag.y - event.clientY);
  });
  viewport.addEventListener('lostpointercapture',() => { drag = undefined; });
  dialog.addEventListener('close',() => {
    dialogImage.removeAttribute('src');
    opener?.focus({preventScroll:true});
  });

  intro.classList.add('bg-intro');
  heading.setAttribute('aria-label',heading.textContent.trim());
  const words = heading.textContent.trim().split(/\s+/).map((word,index) => {
    const mask = element('span','bg-heading-word');
    const text = element('span','',word);
    text.style.setProperty('--word',index);
    mask.setAttribute('aria-hidden','true');
    mask.append(text);
    return mask;
  });
  heading.replaceChildren(words[0],' ',words[1]);
  intro.append(element('p','','These photographs and original documents trace my work in student leadership and community engagement, the professional certifications and technical training I pursued, and the academic recognition I received along the way.'));
  const opening = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      heading.classList.add('bg-arrived');
      opening.disconnect();
    }
  });
  opening.observe(intro);
  section.classList.add('background-gallery');
  const languages = section.querySelector('.language-record');
  const languageEntrance = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    languages.classList.add('language-arrived');
    observer.disconnect();
  }, {threshold:.18});
  languageEntrance.observe(languages);

  const activities = [
    ['Event organization','I helped bring an art and technology hackathon to Science Gallery Monterrey.',['Student event organization','Interdisciplinary collaboration']],
    ['Programming mentorship','I supported participants as they worked through programming activities.',['Hands-on coding','Peer mentorship']],
    ['Model United Nations','I took part in the UN Refugee Agency committee at MUNMX Región Monterrey.',['Committee debate','Honorable mention']],
    ['International summer camp','I joined the 2023 edition of Patrones Hermosos at Campus Laguna.',['International summer program','Campus Laguna']],
  ];
  const trainingContext = [
    ['Collaborative robotics','Training in operating and programming Universal Robots e-Series arms.'],
    ['Autonomous mobile robots','Training in safe operation, navigation, and mission programming.'],
    ['International classroom · Uniandes','A GSL Classroom collaboration with Universidad de los Andes.'],
    ['International classroom · PUCE','A GSL Classroom collaboration with Pontificia Universidad Católica del Ecuador.'],
    ['Mechanical CAD','Coursework preparing for the SOLIDWORKS CSWA exam.'],
    ['Digital manufacturing','Tecnológico de Monterrey training in digital manufacturing.'],
  ];
  const recognitionContext = [
    ['Bicultural program','An academic distinction awarded during my PrepaTec studies.'],
    ['Academic performance','Recognition for grades across two PrepaTec semesters.'],
    ['Cohort standing','A letter recognizing my academic standing in the first grading period.'],
    ['Public speaking','Recognition for participating in the PrepaTec oral communication contest.'],
  ];
  const slideContexts = [activities,trainingContext,recognitionContext];
  const trainingLabels = ['UR Academy','MiR Academy','GSL · Uniandes','GSL · PUCE','SOLIDWORKS','Digital Manufacturing'];

  const chapters = [
    {
      slides:[
        ['', 'Organized the PHILOS art and technology hackathon with Science Gallery Monterrey.'],
        ['', 'Mentored participants in programming through the Coder Bloom initiative.'],
        ['2022', 'Received an honorable mention in the UN Refugee Agency committee at MUNMX Región Monterrey.'],
        ['June 26–30, 2023','Participated in the international summer camp at Campus Laguna.'],
      ],
    },
    {
      slides:[
        ['October 20, 2026','Completed the e-Series Core, Pro and Application tracks.', 'Universal Robots Academy'],
        ['October 21, 2026','Completed Personnel Safety, Autonomous Navigation and Mission Programming.', 'Mobile Industrial Robots Academy'],
        ['June 5, 2024','International classroom collaboration with Universidad de los Andes.', 'Tecnológico de Monterrey · Universidad de los Andes'],
        ['November 24, 2023','International classroom collaboration with Pontificia Universidad Católica del Ecuador.', 'Tecnológico de Monterrey · Pontificia Universidad Católica del Ecuador'],
        ['March 2025','Completed training to prepare for the SOLIDWORKS CSWA exam.','Xpertme'],
        ['2023','Completed training in digital manufacturing.','Tecnológico de Monterrey'],
      ],
    },
    {
      slides:[
        ['May 23, 2023','Received an honorable mention for academic distinction in the Bicultural Program.'],
        ['November 7, 2022','Recognized for a GPA of at least 95/100 in the August–December 2021 and January–May 2022 semesters.'],
        ['October 28, 2021','Placed among the ten highest averages in my cohort on the first grading period.'],
        ['November 4, 2021','Participated in Concurso de Comunicación Oral XXVIII.'],
      ],
    },
  ];

  section.querySelectorAll('.background-chapter').forEach((chapter, chapterIndex) => {
    const marker = element('span','bg-number','CHAPTER 0' + (chapterIndex + 1));
    chapter.prepend(marker);
    if (!chapterIndex) return;
    const definition = chapters[chapterIndex - 1];
    const record = chapter.querySelector('.background-record');
    const items = [...record.children].map((item,index) => {
      const [date,description,organization] = definition.slides[index];
      return {
        title:item.querySelector('h4').textContent,
        organization:organization || item.querySelector('p').textContent,
        date,description,
        links:[...item.querySelectorAll('a')],
      };
    });

    const layout = element('div','bg-editorial-row');
    const lead = element('header','bg-editorial-lead');
    const title = chapter.querySelector('h3');
    const keywords = element('ul','bg-keywords');
    const context = element('div','bg-editorial-context');
    const category = element('h4','bg-editorial-kicker');
    const contextText = element('p');
    context.append(category,contextText);
    if (chapterIndex === 1) context.append(keywords);
    lead.append(marker,title,context);
    const center = element('div','bg-editorial-center');
    const frame = element('div','bg-editorial-frame');
    const previous = button('←','Previous slide','bg-editorial-prev');
    const next = button('→','Next slide','bg-editorial-next');
    const strip = element('div','bg-editorial-strip');
    const timing = element('span','bg-editorial-timing');
    timing.setAttribute('aria-hidden','true');
    const toggle = button('Pause','Pause slideshow','bg-editorial-toggle');
    const info = element('aside','bg-editorial-info');
    const copy = element('div','bg-editorial-copy');
    const kind = ['Featured activity','Training record','Selected recognition'][chapterIndex - 1];
    const titleDisplay = element('h4');
    const org = element('p','bg-editorial-org');
    const date = element('p','bg-editorial-date');
    const description = element('p','bg-editorial-description');
    const caption = element('p','bg-editorial-caption');
    const view = button('View evidence ↗','','bg-editorial-evidence');
    const selector = element('div','bg-editorial-selector');
    copy.append(element('p','bg-editorial-kicker',kind),titleDisplay,org,date,description,view);
    info.append(copy);
    if (chapterIndex !== 1) info.append(selector);
    const slides = items.map((item,index) => {
      const link = item.links[0].cloneNode(true);
      link.className = 'bg-editorial-slide';
      link.addEventListener('click',event => launch(event,link,index));
      frame.append(link);
      return link;
    });
    const dots = items.map((item,index) => {
      const dot = button('','Slide ' + (index + 1) + ': ' + item.title,'bg-editorial-dot');
      dot.onclick = () => choose(index);
      strip.append(dot);
      return dot;
    });
    strip.prepend(previous);
    strip.append(toggle,next);
    frame.append(timing);
    center.append(frame,strip,caption);
    const selectors = items.map((item,index) => {
      const pick = button('','Select ' + item.title + (item.date ? ', ' + item.date : ''));
      if (chapterIndex === 3) {
        const thumb = item.links[0].querySelector('img').cloneNode();
        pick.append(thumb);
      } else {
        pick.append(element('strong','',trainingLabels[index]));
      }
      pick.onclick = () => choose(index);
      selector.append(pick);
      return pick;
    });

    let index = 0;
    let timer;
    let transition = [];
    let transitionVersion = 0;
    const training = chapterIndex === 2;
    const interval = training ? 6500 : chapterIndex === 1 ? 3000 : 2000;
    let inView = !training;
    let running = false;
    let userPaused = training && reduce.matches;
    let touchStart;

    function launch(event, control, slideIndex = index) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      evidence = items[slideIndex].links;
      opener = control;
      showEvidence(0);
      dialog.showModal();
      dialog.dispatchEvent(new Event('evidence-open'));
    }

    function render() {
      const item = items[index];
      slides.forEach((slide,position) => {
        const active = position === index;
        slide.classList.toggle('is-active',active);
        slide.tabIndex = active ? 0 : -1;
        slide.setAttribute('aria-hidden',String(!active));
        dots[position].setAttribute('aria-current',String(active));
        selectors[position].setAttribute('aria-pressed',String(active));
      });
      titleDisplay.textContent = item.title;
      org.textContent = item.organization;
      org.hidden = item.organization === item.title;
      date.textContent = item.date;
      date.hidden = !item.date;
      description.textContent = item.description;
      const evidenceCount = item.links.length;
      caption.textContent = item.links[0].getAttribute('aria-label').replace(/^Inspect /,'').replace(/ image(?: \d+)?$/,'');
      view.textContent = evidenceCount > 1 ? 'View evidence (' + evidenceCount + ') ↗' : 'View evidence ↗';
      const [label,introduction,highlights] = slideContexts[chapterIndex - 1][index];
      category.textContent = label;
      contextText.textContent = introduction;
      if (highlights) keywords.replaceChildren(...highlights.map(highlight => element('li','',highlight)));
    }

    const fadeOut = 220;
    const fadeIn = 300;
    let progress;
    let pageActive = true;

    function stopTransition() {
      transitionVersion++;
      transition.forEach(animation => animation.cancel());
      transition = [];
    }

    function schedule() {
      clearTimeout(timer);
      progress?.cancel();
      running = pageActive && inView && !userPaused && !dialog.open && !document.hidden;
      if (!running) {
        stopTransition();
        return;
      }
      const animate = !reduce.matches;
      if (animate) {
        progress = timing.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
          {duration:interval,easing:'linear',fill:'forwards'});
      }
      timer = setTimeout(advance,interval - (animate && !training ? fadeOut : 0));
    }

    function panels() {
      return training ? [copy,caption,context] : [slides[index],copy,caption,context];
    }

    function choose(position) {
      stopTransition();
      const selected = (position + items.length) % items.length;
      const changed = selected !== index;
      index = selected;
      render();
      schedule();
      if (changed && !reduce.matches) {
        transition = panels().map(panel => panel.animate(
          [{opacity:.64,translate:'0 3px'},{opacity:1,translate:'0 0'}],
          {duration:fadeIn,easing:'ease-out'}));
      }
    }

    async function advance() {
      if (!running) return;
      if (!reduce.matches && !training) {
        stopTransition();
        const version = transitionVersion;
        transition = panels().map(panel => panel.animate(
          [{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -3px'}],
          {duration:fadeOut,easing:'ease-in',fill:'forwards'}));
        await Promise.allSettled(transition.map(animation => animation.finished));
        if (version !== transitionVersion) return;
      }
      choose(index + 1);
    }

    previous.onclick = () => choose(index - 1);
    next.onclick = () => choose(index + 1);
    view.onclick = event => launch(event,view);
    function updateToggle() {
      toggle.textContent = userPaused ? 'Resume' : 'Pause';
      toggle.setAttribute('aria-label',userPaused ? 'Resume slideshow' : 'Pause slideshow');
      toggle.setAttribute('aria-pressed',String(userPaused));
    }
    updateToggle();
    toggle.onclick = () => {
      userPaused = !userPaused;
      updateToggle();
      schedule();
    };
    frame.addEventListener('touchstart',event => { touchStart = event.changedTouches[0].clientX; },{passive:true});
    frame.addEventListener('touchend',event => {
      const difference = event.changedTouches[0].clientX - touchStart;
      if (Math.abs(difference) > 52) choose(index + (difference < 0 ? 1 : -1));
    },{passive:true});
    reduce.addEventListener('change',() => {
      if (training && reduce.matches) {
        userPaused = true;
        updateToggle();
      }
      stopTransition();
      schedule();
    });
    document.addEventListener('visibilitychange',schedule);
    window.addEventListener('pagehide',() => { pageActive = false; schedule(); });
    window.addEventListener('pageshow',() => { pageActive = true; schedule(); });
    dialog.addEventListener('evidence-open',schedule);
    dialog.addEventListener('close',schedule);
    const appearance = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      layout.classList.add('bg-editorial-entered');
      slides.forEach(slide => { slide.querySelector('img').loading = 'eager'; });
      appearance.disconnect();
    },{threshold:.05});
    appearance.observe(layout);
    if (training) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        schedule();
      }, {threshold:.18}).observe(layout);
    }
    record.hidden = true;
    layout.dataset.layout = chapterIndex;
    layout.append(lead,center,info);
    chapter.append(layout);
    // Invisible, inert copies reserve the tallest text at the current column width.
    function reserveHeight(panel) {
      const stack = element('div','bg-editorial-stack');
      panel.before(stack);
      stack.append(panel);
      return stack;
    }
    const infoStack = training ? null : reserveHeight(copy);
    const contextStack = reserveHeight(context);
    function sizingCopy(panel,stack) {
      const sizing = panel.cloneNode(true);
      sizing.inert = true;
      sizing.setAttribute('aria-hidden','true');
      sizing.classList.add('bg-sizing-copy');
      stack.append(sizing);
    }
    for (let position = 0; position < items.length; position++) {
      index = position;
      render();
      if (infoStack) sizingCopy(copy,infoStack);
      sizingCopy(context,contextStack);
    }
    index = 0;
    render();
    schedule();
  });
})();
