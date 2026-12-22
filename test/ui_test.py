# Recorre la app como lo haríais vosotros, con datos inventados. node test/servidor_prueba.js & python3 test/ui_test.py
import json,sys,urllib.request as U
from playwright.sync_api import sync_playwright
B='http://localhost:'+(sys.argv[1] if len(sys.argv)>1 else '8790'); g=lambda p: json.load(U.urlopen(B+p)); ok=mal=0; errs=[]
def si(n,c,x=''):
    global ok,mal
    if c: ok+=1
    else: mal+=1; print('FALLA',n,str(x)[:300])
CL={'Ana':'jirafa-azul-73','Berto':'tortilla-verde-91'}
def ctx(b,w=393,h=852,tema='light',mob=True,sw='block',csp=False):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob,service_workers=sw,bypass_csp=not csp,color_scheme=tema,locale='es-ES',timezone_id='Atlantic/Canary'); pg=c.new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and errs.append(m.text)); return pg
def entra(pg,q,fido=False):
    pg.goto(B); g('/_mas'); pg.evaluate("localStorage.setItem('nido_nofido','1')") if not fido else None
    pg.fill('#x_u',q); pg.fill('#x_p',CL[q]); pg.click('form button:has-text("Entrar")'); pg.wait_for_selector('#x_c'); pg.fill('#x_c',g('/_totp')[q[0].lower()]); pg.wait_for_selector('.barra')
txt=lambda pg,s='#app': pg.inner_text(s)
tab=lambda pg,t:(pg.click(f'[data-a="tab|{t}"]'),pg.wait_for_timeout(80))
def apunta(pg,t,ver=None):
    pg.click('[data-a=apuntar]'); pg.fill('#frz',t); v=txt(pg,'#previa')
    if ver: si('entiende: '+t,all(x in v for x in ver),v)
    pg.click('[data-a=apuntaya]'); pg.wait_for_selector('.hoja',state='detached')
listo=lambda pg: pg.wait_for_function('!S.cola.length&&!S.mandando')
refr=lambda pg:(pg.evaluate('refresca()'),pg.wait_for_timeout(350))
with sync_playwright() as p:
    b=p.chromium.launch(); g('/_reset')
    A=ctx(b); A.goto(B)
    A.fill('#x_u','Ana'); A.fill('#x_p','mala'); A.click('form button:has-text("Entrar")'); A.wait_for_function("document.querySelector('.err').textContent"); si('contraseña mala',('incorrectos' in txt(A)) and A.input_value('#x_u')=='Ana' and A.input_value('#x_p')=='',txt(A))
    entra(A,'Ana'); P=ctx(b,tema='dark'); entra(P,'Berto')
    # apuntar y que lo vea el otro
    apunta(A,'Concierto el sábado a las 22:00 con Berto',['Concierto','22:00']); listo(A); refr(P); tab(P,'hoy'); si('lo ve el otro','Concierto' in P.evaluate('JSON.stringify(S.D.eventos)'))
    apunta(A,'comprar aguacates, yogures y arroz',['Aguacates','Yogures','Arroz']); tab(A,'listas'); si('compra',all(x in txt(A) for x in['Aguacates','Yogures','Arroz'])); A.click('text=Aguacates'); listo(A); refr(P); si('cogido lo ve el otro',P.evaluate("!!S.D.compra.find(x=>x.t==='Aguacates').ok"))
    A.fill('#c_t','Pan, sal y pimienta'); A.press('#c_t','Enter'); A.wait_for_timeout(100); si('añadir varios de golpe',all(x in txt(A) for x in['Pan','Sal','Pimienta']) and A.evaluate("document.activeElement.id")=='c_t'); A.evaluate('document.activeElement.blur()'); listo(A)
    # inyección
    apunta(A,'<img src=x onerror=alert(1)> mañana a las 11:00'); A.click('[data-a=buscar]'); A.fill('#bq','onerror'); si('no se cuela HTML',A.locator('#app img[src=x],#capa img[src=x]').count()==0 and '<img' in txt(A,'#bres')); A.click('[data-a=cierra]')
    # deshacer
    tab(A,'tareas'); n=A.locator('.fila:has-text("Llamar al fontanero") .ck'); n.click(); A.wait_for_timeout(80); si('marcada',A.evaluate("!!S.D.tareas.find(t=>/fontanero/.test(t.t)).ok")); A.click('#tostada button'); listo(A); si('deshacer',A.evaluate("!S.D.tareas.find(t=>/fontanero/.test(t.t)).ok")); refr(A); si('deshecho también en el servidor',A.evaluate("!S.D.tareas.find(t=>/fontanero/.test(t.t)).ok"))
    A.locator('.fila:has-text("Sacar la basura") .ck').click(); listo(A); t=A.evaluate("S.D.tareas.find(t=>/basura/.test(t.t))"); si('se repite y le toca al otro',t['q']=='b' and t['f']==A.evaluate('masDias(hoy(),1)') and not t.get('ok'),t)
    # propuesta
    tab(P,'hoy'); A.click('[data-a="tab|hoy"]'); A.click('text=Cine >> nth=0'); A.click('[data-a="resp|si"]'); listo(A); refr(P); si('acepta la propuesta',P.evaluate("S.D.eventos.find(e=>e.t==='Cine').est")=='si')
    A.click('[data-a=huecos]'); A.wait_for_timeout(80); si('hay huecos',A.locator('[data-a^="hueco|"]').count()>3); A.locator('[data-a^="hueco|"]').nth(3).click(); A.fill('[data-k=t]','Senderismo'); si('sale quién puede','libre' in txt(A,'#puede'),txt(A,'#puede')); A.click('[data-a=guardaev]'); listo(A); refr(P); si('propuesta al otro','Te proponen' in txt(P) and 'Senderismo' in txt(P))
    # sorpresa
    A.click('[data-a=apuntar]'); A.fill('#frz','Recoger el anillo pasado mañana a las 18:30'); A.click('[data-a="tipo|eventos"]'); A.click('[data-a=detalle]'); A.click('[data-a="int|pv"]'); A.click('[data-a=guardaev]'); listo(A); refr(P); s=P.evaluate('JSON.stringify(S.D)'); si('sorpresa tapada','anillo' not in s and 'Ocupado' in s)
    # serie: solo un día
    tab(A,'cal'); A.evaluate("abreEv(S.D.eventos.find(e=>e.t==='Pádel').id, masDias(hoy(),7))"); A.fill('[data-k=h]','20:00'); A.click('[data-a=guardaev]'); A.click('[data-a="serie|uno"]'); listo(A); r=A.evaluate("evs(masDias(hoy(),6),masDias(hoy(),15)).filter(v=>v.e.t==='Pádel').map(v=>difDias(hoy(),v.f)+v.e.h)"); si('cambia solo ese día',r==['720:00','1419:00'],r)
    A.evaluate("abreEv(S.D.eventos.find(e=>e.t==='Pádel'&&e.rep).id, masDias(hoy(),14))"); A.click('[data-a=borraev]'); A.click('[data-a="serie|uno"]'); listo(A); r=A.evaluate("evs(masDias(hoy(),13),masDias(hoy(),22)).filter(v=>v.e.t==='Pádel').map(v=>difDias(hoy(),v.f))"); si('borra solo ese día',r==[21],r)
    A.evaluate("abreEv(S.D.eventos.find(e=>e.t==='Pádel'&&e.rep).id, masDias(hoy(),21))"); A.fill('[data-k=t]','Pádel con Luis'); A.click('[data-a=guardaev]'); A.click('[data-a="serie|todos"]'); listo(A); r=A.evaluate("S.D.eventos.find(e=>e.t==='Pádel con Luis')"); si('cambiar toda la serie no mueve el principio',r and r['f']==A.evaluate('masDias(hoy(),-7)') and r['rep']=='s',r)
    # turnos: pintar arrastrando y ciclo
    A.click('[data-a=turnos]'); A.click('[data-a="tm|1"]'); A.click('[data-a="tm|1"]'); A.click('[data-a="tt|V"]'); A.wait_for_timeout(350); ds=A.locator('#pin [data-dia]'); a=ds.nth(8).bounding_box(); z=ds.nth(10).bounding_box(); A.mouse.move(a['x']+9,a['y']+9); A.mouse.down(); A.mouse.move(z['x']+9,z['y']+9,steps=12); A.mouse.up(); si('arrastrar pinta','Guardar 3 días' in txt(A,'.fin'),txt(A,'.fin')); A.click('[data-a=tg]'); listo(A); si('vacaciones guardadas',A.evaluate("S.D.turnos.filter(t=>t.t==='V').length")==3)
    A.click('[data-a=turnos]'); A.click('[data-a="tq|b"]'); [A.click(f'[data-a="pat|{x}"]') for x in 'MML']; d0,d1=A.evaluate("[masMeses(hoy().slice(0,8)+'01',3),masDias(masMeses(hoy().slice(0,8)+'01',3),8)]"); A.fill('[data-k=pde]',d0); A.fill('[data-k=pa]',d1); A.click('[data-a=patp]'); A.click('[data-a=tg]'); listo(A); refr(P); si('ciclo',P.evaluate(f"S.D.turnos.filter(t=>t.q==='b'&&t.f>='{d0}'&&t.f<='{d1}').sort((x,y)=>x.f<y.f?-1:1).map(t=>t.t).join('')")=='MMLMMLMML')
    # los dos cambian lo mismo a la vez
    A.evaluate("ab=S.D.notas[0].id"); nid=A.evaluate('S.D.notas[0].id'); P.evaluate(f"A.nota('{nid}')"); A.evaluate(f"A.nota('{nid}')"); A.fill('[data-k=n]','Texto de Ana'); A.click('[data-a=guardano]'); listo(A); P.fill('[data-k=n]','Texto de Berto'); P.click('[data-a=guardano]'); P.wait_for_timeout(400); si('no se pisan',P.evaluate(f"busca('notas','{nid}').n")=='Texto de Ana' and 'a la vez' in txt(P,'#tostada'),txt(P,'#tostada'))
    # sin conexión
    g('/_caido?1'); apunta(A,'Llamar al seguro mañana'); A.wait_for_timeout(200); si('sin conexión se ve y espera','Sin conexión' in txt(A) and A.evaluate("!!S.D.tareas.find(t=>/seguro/.test(t.t))"),txt(A)[:80]); g('/_caido?0'); A.evaluate('manda()'); listo(A); refr(P); si('se guarda al volver',P.evaluate("S.D.tareas.filter(t=>/seguro/.test(t.t)).length")==1); A.wait_for_timeout(100); si('quita el aviso','Sin conexión' not in txt(A))
    g('/_caido?1'); apunta(A,'Regar los cactus mañana'); A.wait_for_timeout(100); g('/_caido?0'); A.reload(); A.wait_for_selector('.barra'); listo(A); refr(P); si('no se pierde aunque se cierre la app',P.evaluate("S.D.tareas.filter(t=>/cactus/.test(t.t)).length")==1)
    # casa: marcar, turnarse, deshacer, aplaudir y no contar dos veces
    refr(A); refr(P); tab(A,'casa'); tab(P,'casa'); n0=A.evaluate("hechoEl(hoy()).length"); A.locator('.fila:has-text("Limpiar los baños") .ck').click(); listo(A); c=A.evaluate("S.D.casa.find(c=>/baños/.test(c.t))"); si('baños: hecha, vuelve en 7 días y le toca al otro',c['f']==A.evaluate('masDias(hoy(),7)') and c['q']=='b' and A.evaluate("hechoEl(hoy()).length")==n0+1,c)
    P.evaluate("casaHecha(S.D.casa.find(c=>/baños/.test(c.t)).id)"); P.wait_for_timeout(500); refr(P); refr(A); si('los dos marcan lo mismo: una sola vez',P.evaluate("S.D.logros.filter(l=>/baños/.test(l.t)).length")==1,P.evaluate("S.D.logros.filter(l=>/baños/.test(l.t))"))
    P.click('[data-a^="aplaude|"] >> nth=0'); listo(P); refr(A); si('aplauso','te aplaude' in txt(A),''); A.locator('.fila.hecha:has-text("Limpiar los baños") .ck').click(); listo(A); refr(A); c=A.evaluate("S.D.casa.find(c=>/baños/.test(c.t))"); si('desmarcar la devuelve a donde estaba',c['f']==A.evaluate('masDias(hoy(),-2)') and c['q']=='a',c)
    A.locator('.fila:has-text("Limpiar los baños") .ck').click(); listo(A); refr(A); si('se puede volver a marcar',A.evaluate("S.D.logros.filter(l=>/baños/.test(l.t)).length")==1); A.wait_for_timeout(100)
    bx=A.locator('.fila[data-sw]:has-text("cocina")').first.bounding_box(); cd=A.context.new_cdp_session(A); X=bx['x']+120; Y=bx['y']+20; tq=lambda t,x:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':Y}]}); tq('touchStart',X); [tq('touchMove',X+d) for d in(6,16,40,70,100,120)]; tq('touchEnd',0); A.wait_for_timeout(300); listo(A); si('deslizar marca',A.evaluate("S.D.logros.some(l=>/cocina/.test(l.t)&&l.f===hoy())"))
    A.click('[data-a=reparto]'); si('reparto con los minutos de cada uno','min' in txt(A,'.hoja') and A.locator('.hoja .fila').count()>5); A.click('[data-a=repsi]') if A.locator('[data-a=repsi]:not([disabled])').count() else A.click('[data-a=cierra]'); listo(A); si('reparto dentro de la semana',A.evaluate("S.D.casa.every(c=>!c.f||c.f>=hoy())"))
    apunta(A,'limpiar la terraza cada 2 semanas',['Limpiar la terraza','cada 2 semanas','Casa']); listo(A); si('una frase de limpieza que se repite va a Casa',A.evaluate("S.D.casa.some(c=>/terraza/.test(c.t)&&c.cada==='2')"))
    A.click('[data-a=premio]'); A.click('[data-a="pon|t|Escapada"]'); A.click('[data-a="pon|p|300"]'); A.click('[data-a=premiosi]'); A.wait_for_selector('.hoja',state='detached'); refr(P); si('premio para los dos','Escapada' in txt(P) and 'Os faltan 300 puntos' in txt(P))
    for gr in['mes','anio','sem']: A.click(f'[data-a="gr|{gr}"]'); si('gráfico '+gr,A.locator('.colu .pil i').count()>0)
    si('el gráfico cuadra con lo hecho',A.evaluate("(()=>{let t=0;document.querySelectorAll('.ley2 b').forEach(b=>t+=+b.textContent.replace(',','.'));return Math.abs(t-S.D.logros.filter(l=>l.f>masDias(hoy(),-7)).length)<.11})()"))
    # ajustes
    A.click('[data-a=ajustes]'); A.fill('[data-k=p_dia]','07:15'); A.press('[data-k=p_dia]','Tab'); A.wait_for_timeout(1300); A.click('[data-a=tipos]'); A.click('[data-a=tmas]'); i=A.evaluate('H.d.l.length-1'); A.fill(f'[data-t="{i}|id"]','R'); A.fill(f'[data-t="{i}|n"]','Refuerzo'); A.click('[data-a=tsave]'); A.wait_for_selector('.hoja',state='detached'); refr(P); si('tipo nuevo para los dos',P.evaluate("S.D.tipos.some(t=>t.id==='R')")); si('hora del resumen',A.evaluate('S.D.prefs.dia')=='07:15')
    A.click('[data-a=ajustes]'); A.click('[data-a=seguridad]'); A.wait_for_selector('text=Últimos accesos'); si('registro de accesos','contraseña y código' in txt(A,'.hoja')); A.click('[data-a=cierra]')
    # Face ID de verdad con un autenticador virtual
    F=ctx(b); cdp=F.context.new_cdp_session(F); cdp.send('WebAuthn.enable'); cdp.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':True,'automaticPresenceSimulation':True}})
    entra(F,'Ana',True); F.wait_for_selector('[data-a=ponfido]'); F.click('[data-a=ponfido]'); F.wait_for_function("/activado/.test(document.querySelector('#tostada').textContent)"); F.click('[data-a=ajustes]'); F.click('[data-a=salir]'); F.wait_for_selector('[data-a=fido]'); si('al salir no queda nada en pantalla','fontanero' not in F.content()); F.click('[data-a=fido]'); F.wait_for_selector('.barra',timeout=9000); si('entra con Face ID',True)
    si('en el teléfono no queda la sesión ni datos',not any(k in F.evaluate('JSON.stringify(localStorage)') for k in['jirafa','fontanero',F.evaluate('S.token')]))
    # alta con invitación
    N=ctx(b); inv=g('/_inv'); N.goto(B+'/'+inv); N.wait_for_selector('text=Hola, Berto'); N.fill('#x_p','corta'); N.click('form button.p'); N.wait_for_function("/10 caracteres/.test(document.querySelector('.err').textContent)"); N.fill('#x_p','caracol-lento-55'); N.click('form button.p'); N.wait_for_selector('.secr',state='attached'); si('enlace al autenticador',N.get_attribute('a.bt','href').startswith('otpauth://totp/')); N.screenshot(path='/tmp/alta.png'); N.fill('#x_c',g('/_secreto?'+N.inner_text('details .secr') if 0 else '/_secreto?'+N.evaluate('window._sec=X.alta.secreto'))); N.wait_for_selector('.barra'); si('alta completa y enlace fuera de la barra','alta' not in N.url); M=ctx(b); M.goto(B+'/'+inv); M.wait_for_selector('text=ya se ha usado'); si('el enlace no vale dos veces',True)
    P.evaluate("S.D.rev=-1;refresca()"); P.wait_for_selector('#x_p'); si('recuerda el nombre y no se puede rellenar mal','Hola, Berto' in txt(P) and P.locator('#x_u').count()==0); g('/_mas'); P.evaluate("document.querySelector('.fuera').value='otra@cosa.es'"); P.fill('#x_p','caracol-lento-55'); P.click('form button.p'); P.wait_for_selector('#x_c'); P.fill('#x_c',g('/_secreto?'+N.evaluate('window._sec'))); P.wait_for_selector('.barra'); si('entra con contraseña tras rehacer la cuenta',True)
    # guardia: tamaños, temas, pantallas y hojas
    A2=None
    for (w,h,mob) in [(320,640,True),(393,852,True),(852,393,True),(820,1180,True),(1180,820,True),(1280,720,False),(1440,900,False),(2560,1263,False)]:
        for tema in(['light','dark'] if w in(393,1440) else ['light']):
            G=ctx(b,w,h,tema,mob); entra(G,'Ana'); an=lambda que:si(f'{w} {tema} sin desplazamiento lateral: {que}',G.evaluate("document.documentElement.scrollWidth<=innerWidth && (!document.querySelector('.hoja>div')||document.querySelector('.hoja>div').scrollWidth<=document.querySelector('.hoja>div').clientWidth)"))
            for t in['hoy','cal','casa','tareas','listas']: tab(G,t); an(t)
            tab(G,'cal'); [ (G.click(f'[data-a="modo|{m}"]'),an(m)) for m in['sem','anio','mes'] ]
            for f in["A.apuntar()","A.ej('Cena el viernes a las 21:30')","A.detalle()","A.turnos()","A.huecos()","A.ajustes()","A.tipos()","A.guia()","A.casalista()","A.casat()","A.reparto()","A.premio()","A.nota()","abre('tarea',{id:nid(),t:'x',q:'a',rep:'s',f:hoy()})","A.turno1('a',hoy())"]: G.evaluate(f); an(f)
            peq=G.evaluate("Array.from(document.querySelectorAll('input,textarea,select')).filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).length"); si(f'{w} campos de 16 px o más',peq==0); G.context.close()
    # estreno: lista de partida
    g('/_vacio'); E=ctx(b); entra(E,'Ana'); tab(E,'casa'); si('lo que pediste viene marcado',E.locator('.int.on').count()==6 and 'Empezar con 6 tareas' in txt(E),txt(E)[:200]); E.click('text=Poner la lavadora'); E.click('[data-a=estrena]'); listo(E); r=E.evaluate("S.D.casa.map(c=>[c.t,c.f,c.q])"); si('siete tareas repartidas entre los dos',len(r)==7 and len({x[2] for x in r})==2,r); E.click('[data-a="tab|hoy"]'); si('salen en Hoy','Hacer la cama' in txt(E)); g('/_reset')
    # la app instalada: caché de una sola versión
    W=ctx(b,sw='allow',csp=True); entra(W,'Ana'); W.wait_for_timeout(1500); si('app instalable activa con la política de seguridad real',W.evaluate('!!navigator.serviceWorker.controller')); tab(W,'cal'); W.evaluate('A.ajustes()'); W.wait_for_timeout(200); si('caché',W.evaluate("caches.keys().then(k=>k.length)")==1); si('la caché no guarda datos',W.evaluate("caches.keys().then(k=>caches.open(k[0])).then(c=>c.keys()).then(k=>k.every(r=>!/api/.test(r.url)))"))
    si('sin errores de JavaScript',not errs,errs)
print(f'interfaz: {ok} superadas, {mal} fallidas'); sys.exit(1 if mal else 0)
