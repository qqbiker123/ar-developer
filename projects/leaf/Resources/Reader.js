(() => {
  'use strict';
  let prefs = {}, pending = null, lastSelection = null, restoring = false, notes = [];
  const book = () => document.getElementById('book');
  const post = (type, payload) => window.webkit?.messageHandlers?.leaf?.postMessage({type, ...payload});
  const nodes = () => {
    const walker = document.createTreeWalker(book(), NodeFilter.SHOW_TEXT, {acceptNode: n => /^(SCRIPT|STYLE)$/.test(n.parentElement?.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    const list = []; while (walker.nextNode()) list.push(walker.currentNode); return list;
  };
  function rangeAt(start, end = start) {
    const list = nodes(); const r = document.createRange(); let offset = 0, found = false;
    for (const node of list) {
      const next = offset + node.length;
      if (!found && start < next) { r.setStart(node, Math.max(0, start - offset)); found = true; }
      if (found && end <= next) { r.setEnd(node, Math.max(0, end - offset)); return r; }
      offset = next;
    }
    if (found && list.length) {r.setEnd(list[list.length-1], list[list.length-1].length);return r;}
    return null;
  }
  function textOffset(node, offset) {
    let sum = 0; for (const n of nodes()) {if(n === node) return sum + offset; sum += n.length;} return 0;
  }
  const maxScroll = () => prefs.paginated ? Math.max(0, document.documentElement.scrollWidth - innerWidth) : Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const pageStride = () => prefs.paginated ? innerWidth : Math.max(1, innerHeight - 184);
  function pageMetrics() {
    const max=maxScroll(), stride=pageStride(), scroll=prefs.paginated?scrollX:scrollY;
    const count=Math.max(1,Math.ceil(max/stride)+1);
    const page=max>0 && scroll>=max-2 ? count : Math.min(count,Math.floor((scroll+2)/stride)+1);
    return {pageNumber:page,pageCount:count,paginated:Boolean(prefs.paginated),viewportWidth:innerWidth,viewportHeight:innerHeight};
  }
  function goToPage(number) {
    const count=pageMetrics().pageCount;
    if(!Number.isInteger(number)||number<1||number>count)return false;
    const target=Math.min(maxScroll(),(number-1)*pageStride());
    window.scrollTo(prefs.paginated?target:0,prefs.paginated?0:target);report();return true;
  }
  function step(direction) {
    const scroll=prefs.paginated?scrollX:scrollY,max=maxScroll();
    if((direction>0&&scroll>=max-2)||(direction<0&&scroll<=1)) {
      post('boundary',{direction:direction>0?1:-1});return;
    }
    const base=prefs.paginated?Math.round(scroll/pageStride())*pageStride():scroll;
    const target=Math.max(0,Math.min(max,base+direction*pageStride()));
    window.scrollTo({left:prefs.paginated?target:0,top:prefs.paginated?0:target,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    setTimeout(report,400);
  }
  function location() {
    const scroll = prefs.paginated ? scrollX : scrollY, max = maxScroll();
    let r = null;
    if (document.caretRangeFromPoint) {
      const rect = book().getBoundingClientRect();
      const x = prefs.paginated ? Number(prefs.margin || 48) + 5 : Math.max(8, rect.left + 5);
      r = document.caretRangeFromPoint(x, prefs.paginated ? 90 : 96);
    }
    let offset = r && book().contains(r.startContainer) ? textOffset(r.startContainer, r.startOffset) : 0;
    const layout={width:innerWidth,height:innerHeight,fontFamily:prefs.fontFamily,fontSize:prefs.fontSize,lineHeight:prefs.lineHeight,columnWidth:prefs.columnWidth,margin:prefs.margin,justified:prefs.justified,paginated:Boolean(prefs.paginated)};
    return {fraction: max > 0 ? Math.min(1, scroll / max) : 1, textOffset: offset, anchorY:r?.getBoundingClientRect().top ?? 96, short: max === 0,layout,...pageMetrics()};
  }
  function report() { if (!restoring && book()) post('position', location()); }
  function restore(loc) {
    restoring = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if(prefs.paginated) document.body.style.minWidth = Math.max(1, Math.ceil((book().scrollWidth + Number(prefs.margin)*2) / innerWidth)) * innerWidth + 'px';
      const range = loc.textOffset > 0 ? rangeAt(loc.textOffset) : null;
      if (range) {
        const rect = range.getBoundingClientRect();
        if (prefs.paginated) { const page = Math.floor((rect.left + scrollX) / innerWidth); window.scrollTo(page * innerWidth, 0); }
        else window.scrollTo(0, Math.max(0, rect.top + scrollY - (loc.anchorY ?? 96)));
      } else {
        let target = (loc.fraction || 0) * maxScroll();
        if(prefs.paginated)target=Math.round(target/innerWidth)*innerWidth;
        window.scrollTo(prefs.paginated ? target : 0, prefs.paginated ? 0 : target);
      }
      restoring = false; report();
    }));
  }
  function style(p, loc, measurement=false) {
    const saved = loc || location(); prefs = p; document.body.style.minWidth='';
    let css = document.getElementById('leaf-style');
    if (!css) {css=document.createElement('style');css.id='leaf-style';document.head.appendChild(css);}
    css.textContent = `
      :root { color-scheme: ${p.theme === 'dark' ? 'dark':'light'}; background:${p.background}; color:${p.foreground}; }
      * {box-sizing:border-box;} html {scroll-behavior:auto;overflow-x:${p.paginated?'auto':'hidden'};scrollbar-width:thin;} body {margin:0!important;padding:0!important;background:${p.background}!important;color:${p.foreground}!important;}
      #book {font-family:'${p.fontFamily}',serif!important;font-size:${p.fontSize}px!important;line-height:${p.lineHeight}!important;text-align:${p.justified?'justify':'left'};overflow-wrap:break-word;}
      #book p,#book div,#book span {font-family:inherit!important;font-size:inherit!important;line-height:inherit!important;color:inherit!important;background-color:transparent!important;}
      #book p {margin:0 0 1em!important;} #book h1,#book h2,#book h3 {font-family:inherit!important;font-weight:500!important;line-height:1.25!important;text-align:left;break-after:avoid;}
      #book h1 {font-size:2em!important;margin:0 0 1em!important;} #book h2 {font-size:1.6em!important;margin:1.2em 0 .8em!important;} #book h3 {font-size:1.2em!important;} #book h1,#book h2,#book h3 {color:inherit!important;background:transparent!important;}
      #book img,#book svg {max-width:100%!important;height:auto!important;object-fit:contain;} #book a {color:#67967b;text-decoration-thickness:1px;text-underline-offset:3px;}
      #book blockquote {border-left:2px solid #8eaa92;padding-left:1.3em;margin-left:0;opacity:.85;} #book pre {white-space:pre-wrap;font-size:.8em;} #book table {max-width:100%;border-collapse:collapse;} #book td,#book th {padding:.4em;border:1px solid #8886;}
      #book mark {background:#e8c76870!important;color:inherit!important;border-radius:3px;} ::selection {background:#87b19765;}
      #book .comic {margin:0;text-align:center;} #book .comic img {max-height:calc(100vh - 195px);width:auto;}
      ${p.paginated ? `html{height:100vh;overflow-y:hidden;overflow-x:auto;}body{height:100vh;overflow:visible;padding:86px ${p.margin}px 98px!important;}#book{height:calc(100vh - 184px);width:calc(100vw - ${p.margin*2}px);column-width:calc(100vw - ${p.margin*2}px);column-gap:${p.margin*2}px;column-fill:auto;}#book img{max-height:calc(100vh - 195px);}` : `#book{max-width:${p.columnWidth}px;margin:0 auto;padding:86px ${p.margin}px 112px;min-height:100vh;}`}
      @media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;}}
    `;
    if(measurement) {
      if(prefs.paginated)document.body.style.minWidth=Math.max(1,Math.ceil((book().scrollWidth+Number(prefs.margin)*2)/innerWidth))*innerWidth+'px';
      return pageMetrics();
    }
    restore(saved);
  }
  function selection() {
    const sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0); if (!book().contains(r.commonAncestorContainer)) return null;
    const prefix = document.createRange(); prefix.selectNodeContents(book()); prefix.setEnd(r.startContainer,r.startOffset);
    const start = prefix.toString().length, quote = sel.toString().slice(0,10000);
    return {start,end:start+r.toString().length,quote};
  }
  function highlights(items) {
    const saved=location(); notes=items;
    document.querySelectorAll('mark[data-leaf]').forEach(mark=>mark.replaceWith(...mark.childNodes)); book().normalize();
    for(const item of [...items].sort((a,b)=>b.start-a.start)) {
      if(item.end <= item.start) continue;
      let offset=0;
      for(const node of nodes()) {
        const a=Math.max(0,item.start-offset), b=Math.min(node.length,item.end-offset), next=offset+node.length;
        if(b>a) {
          const r=document.createRange();r.setStart(node,a);r.setEnd(node,b);
          const mark=document.createElement('mark');mark.dataset.leaf=item.id;mark.title=item.text||item.quote;r.surroundContents(mark);
        } offset=next;
      }
    } restore(saved);
  }
  window.leaf = {
    apply:style, restore, location, highlights,
    measure:p=>style(p,{fraction:0,textOffset:0},true),
    selection:()=>selection()||lastSelection,
    step, goToPage, pageMetrics,
    jump:offset=>restore({textOffset:offset,fraction:0}),
    anchor:id=>{const el=document.getElementById(id);if(el)el.scrollIntoView();},
    find:(text,occurrence=0)=>{const all=nodes().map(n=>n.textContent).join('').toLocaleLowerCase();let index=-1;for(let i=0;i<=occurrence;i++){index=all.indexOf(text.toLocaleLowerCase(),index+1);if(index<0)return false;}const r=rangeAt(index,index+text.length);if(r){const s=getSelection();s.removeAllRanges();s.addRange(r);restore({textOffset:index});}return true;}
  };
  addEventListener('scroll',()=>{clearTimeout(pending);pending=setTimeout(report,140);},{passive:true});
  let wheelEnd;
  addEventListener('wheel',e=>{if(prefs.paginated){if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();window.scrollBy(e.deltaY,0);}clearTimeout(wheelEnd);wheelEnd=setTimeout(()=>window.scrollTo({left:Math.round(scrollX/innerWidth)*innerWidth,behavior:'smooth'}),160);}},{passive:false});
  let resizeTimer; addEventListener('resize',()=>{const saved=location();clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>restore(saved),100);});
  document.addEventListener('selectionchange',()=>{const s=selection();if(s){lastSelection=s;post('selection',s);}});
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||getSelection()?.toString())return;
    if(['ArrowRight','PageDown'].includes(e.key)){e.preventDefault();post('step',{direction:1});}
    if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();post('step',{direction:-1});}
    if(e.key===' '&&!e.shiftKey){e.preventDefault();post('step',{direction:1});}
    if(e.key===' '&&e.shiftKey){e.preventDefault();post('step',{direction:-1});}
  });
  post('ready',{});
})();
