const markers = [...document.querySelectorAll('[data-station]')];
const stages = [...document.querySelectorAll('.stations details')];
function inspect(index) {
  stages.forEach((stage, i) => {
    stage.open = i === index;
    markers[i].setAttribute('aria-pressed', String(i === index));
  });
}
markers.forEach((marker, i) => marker.addEventListener('click', () => inspect(i)));
stages.forEach((stage, i) => stage.querySelector('summary').addEventListener('click', event => {
  event.preventDefault();
  inspect(i);
}));
if (stages.length) inspect(0);
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    if (document.querySelector('.cover-photo')) {
      gsap.to('.cover-photo img', {yPercent:7,ease:'none',scrollTrigger:{trigger:'.cover',start:'top top',end:'bottom top',scrub:true}});
      gsap.from('.film-title h2', {y:22,duration:.65,scrollTrigger:{trigger:'.film-title',start:'top 90%',once:true}});
    } else {
      gsap.to('.orbit.outer', {rotation:4,ease:'none',scrollTrigger:{trigger:'.scope',start:'top top',end:'bottom top',scrub:true}});
      gsap.from('.output i', {scaleX:0,transformOrigin:'left',duration:.75,stagger:.14,scrollTrigger:{trigger:'.output',start:'top 98%',once:true}});
    }
  });
}

