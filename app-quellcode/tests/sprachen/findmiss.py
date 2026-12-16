import json,re
d=json.load(open('ui_all.json'))['d']
W=lambda s:re.findall(r"[A-Za-zÄÖÜäöüßéèàùâêîôûçœ’']{2,}",s)
de=set();fo=set()
for k in d['en']: de.update(w.lower() for w in W(k))
for l in ('en','it'):
  for v in d[l].values():
    if isinstance(v,str): fo.update(w.lower() for w in W(v))
dk=set()
for f in ['dict.json','extra.json']:
  j=json.load(open(f))
  for l in ('fr','it'):
    if l in j:
      for k,v in j[l].items():
        dk.add(re.sub(r'\s+',' ',k.split('|')[-1]).strip()); fo.update(w.lower() for w in W(v))
deonly=de-fo
c=json.load(open('ui_lits2.json'))
num=lambda t:re.sub(r"\d+(?:[.,:'’]\d+)*",'#',t)
out=set()
for s in c:
  t=s.strip()
  if t in d['en'] or num(t) in d['en'] or t in dk: continue
  if re.search(r'[=\{\}\[\];]|#\w|^\W*$|\||\\n|function|var |return|https?:|\.(js|css|png|pdf)\b|^[a-z][a-zA-Z0-9_.-]*$',t): continue
  ws=[w.lower() for w in W(t)]
  if not ws: continue
  g=sum(1 for w in ws if w in deonly or re.search('[äöüß]',w))
  f=sum(1 for w in ws if w in fo and w not in de)
  if g>=1 and g*2>=f: out.add(t)
out=sorted(out)
json.dump(out,open('miss3.json','w'),ensure_ascii=False)
print(len(out),sum(map(len,out)))
