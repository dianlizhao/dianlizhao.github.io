// Enhance only analytical exhibits; no external requests or tracking.
function updateExhibits(){
 for(const figure of document.querySelectorAll('.figure')){
  if(!figure.querySelector('svg')) continue;
  const scrollable=figure.scrollWidth>figure.clientWidth+1;
  if(scrollable){
   figure.tabIndex=0;
   figure.setAttribute('role','region');
   figure.setAttribute('aria-label','Scrollable analytical diagram');
  }else{
   figure.removeAttribute('tabindex');
   figure.removeAttribute('role');
   figure.removeAttribute('aria-label');
  }
 }
}
document.addEventListener('DOMContentLoaded',updateExhibits);
window.addEventListener('resize',updateExhibits);

// Re-evaluate after fonts and layout settle, including container-only changes.
window.addEventListener('load',updateExhibits);
if(document.fonts) document.fonts.ready.then(updateExhibits);
if(typeof ResizeObserver!=='undefined'){
 const observer=new ResizeObserver(updateExhibits);
 document.addEventListener('DOMContentLoaded',()=>{
  for(const figure of document.querySelectorAll('.figure:has(svg)')){
   observer.observe(figure);
   observer.observe(figure.querySelector('svg'));
  }
 });
}

// Make horizontal scrolling reliable when a region itself has keyboard focus.
document.addEventListener('keydown', event => {
 if(event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
 if(event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
 const region = event.target;
 if(!region.matches?.('.table-scroll, .figure:has(svg)') || document.activeElement !== region) return;
 const max = region.scrollWidth - region.clientWidth;
 if(max <= 1) return;
 const step = event.key === 'ArrowRight' ? 48 : -48;
 const next = Math.max(0, Math.min(max, region.scrollLeft + step));
 if(next === region.scrollLeft) return;
 event.preventDefault();
 region.scrollLeft = next;
});
