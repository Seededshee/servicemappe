/* ⟪Baustein impressum246⟫ */
/* ===== 2.46: Impressum (David, 1.1.2027, 08:54) =====
   Unten auf der Startseite und auf «Heute», mit dem Weg direkt zu GitHub: Dort liegt die App als HTML-Datei zum Weiterbauen. Keine private Adresse. */
var copyrightHTMLV246=copyrightHTML;copyrightHTML=function(){return copyrightHTMLV246.apply(this,arguments).replace(/<\/p>$/,' · <button type="button" class="linkbtn inline" data-act="impressum">Impressum</button></p>')};
function impressumDialog(){function z(ic,t,s,u){return '<a class="zlz impz" target="_blank" rel="noopener" href="'+esc(u)+'"><span class="zl-i" aria-hidden="true">'+ic+'</span><span class="zl-t"><span>'+t+'</span>'+(s?'<small>'+s+'</small>':'')+'</span>'+I.chevR+'</a>'}
  openDialog('<h2>Impressum</h2><p style="margin:0 0 10px"><b class="notr">David’s APP</b> <span class="notr">· '+esc(verLabel())+'</span><br><span>Herausgeber</span>: <span class="notr">D.F.R.E.</span></p>'+
    '<p class="hint" data-kurz="0" style="margin:0 0 6px">Gemeinfrei: Jeder darf die App gratis nutzen, ändern und weitergeben.</p><p class="hint" data-kurz="0" style="margin:0 0 14px">Ohne Gewähr: keine Garantie und keine Haftung.</p>'+
    '<div class="zl matz">'+z(I.globus||I.web||I.link2,'<span class="notr">GitHub</span>','Die App als HTML-Datei, zum selber daran arbeiten',GW.SEITE+(typeof PLAY!=='undefined'&&PLAY?'/tree/main/app-quellcode':''))+z(I.shield||I.lock2,'Datenschutz','',GW.SEITE+'/blob/main/infos/DATENSCHUTZ.md')+z(I.doc,'Lizenzen der verwendeten Bausteine','',GW.SEITE+'/blob/main/infos/rechtliches/THIRD_PARTY_NOTICES.md')+'</div>'+
    '<div class="foot"><button type="button" class="btn" data-act="dlg-close">Schliessen</button></div>',{center:true})}
window.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-act="impressum"]');if(!b)return;ev.preventDefault();ev.stopPropagation();impressumDialog()},true);
(function(){var st=document.createElement('style');st.textContent='.copyright .linkbtn{min-height:0;padding:6px 2px;font-size:inherit;color:inherit}a.zlz{text-decoration:none;color:inherit}';document.head.appendChild(st)})();
