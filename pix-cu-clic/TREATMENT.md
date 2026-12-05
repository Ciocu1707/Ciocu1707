# TREATMENT — „Pix cu clic” · How It's Built · Exploded Teardown

Format: vertical 1080×1920, 24 fps, ~39 s. Voce: narațiunea utilizatorului din Google AI Studio (`audio/voice.wav`, 37,0 s). Subtitrări în română, arse în imagine, plus `.srt`. Obiectul este un **model** construit din dimensiuni publicate (FACTS.md); pe ecran apare „model”.

## 1. Trei structuri candidate

1. **O singură orbită cu două opriri** – pixul se desface, camera se oprește la rezervă și la mecanism, apoi se închide. Simplu, dar mecanismul (miezul subiectului) devine doar o etichetă.
2. **Calea forței** – urmărim apăsarea degetului de sus în jos: buton → camă → rezervă → arc → vârf, și înapoi. Explică „cum funcționează”, dar pierde momentul „uite toate piesele”.
3. **Clicul de două ori** (ales) – începe și se termină cu un clic real în macro. La mijloc: desfacere (inventarul), apoi mecanismul jucat de două ori în secțiune (primul clic agață, al doilea eliberează), apoi închiderea pe ritmul ultimelor cuvinte. Se potrivește cu narațiunea, care e construită exact pe „primul clic / al doilea”, și dă un final-ecou.

## 2. Logline și arc

Un clic pe care îl faci de o mie de ori pe zi ascunde un mic mecanism rotativ; îl desfacem, îl vedem lucrând de două ori și îl închidem la loc.
Setup: clicul, din exterior → Turn: înăuntru, cama se rotește și se agață, apoi se eliberează → Final: pixul închis, cotele pe el, același clic ca la început — acum îl înțelegem.

## 3. Benchmark

Filmele de lansare hardware cu vederi explodate (ritmul decalat al straturilor, orbite lente) și animațiile explicative de mecanisme (secțiune transparentă care arată piesa care contează).
- Învățăm: decalaj de 0,15–0,2 s între piese, o mișcare de cameră continuă, momente de liniște înaintea separărilor, o singură culoare de accent pentru cote.
- Nu luăm: produse, mărci, design de pixuri existente, tipografie, muzică, cadre anume.

## 4. Lista de cadre

| # | Timp | Încadrare / unghi | Mișcare | De ce |
|---|---|---|---|---|
| 1 | 0,0–2,6 | macro pe buton, unghi razant 3/4 sus | dolly lent spre buton; butonul coboară (clic real la 1,05 s), vârful iese jos | deschiderea „o piesă își face mișcarea reală”; cârligul în primele 3 s |
| 2 | 2,6–6,7 | de la macro la pixul întreg vertical, plin ecran | pull-back + orbită lentă; 5,3–6,7 aproape liniște | răspunde la „ce se întâmplă înăuntru?”; liniștea pregătește separarea |
| 3 | 6,7–10,2 | plan întreg, 3/4 ușor de sus | orbită; piesele se ridică pe axa verticală, de sus în jos, val | inventarul: „doar câteva piese” |
| 4 | 10,2–14,8 | plan mediu pe rezervă | push lent; cotă 98,1 mm desenată în perspectivă + Ø 5,8 mm | singura cifră sursată; „cotele pe obiect” |
| 5 | 14,8–18,7 | mediu-strâns pe partea de sus | rise prin stivă spre camă și buton; etichete | prezintă piesele mecanismului |
| 6 | 18,7–24,1 | secțiune: corpul devine fantomă, mecanismul strâns | camera ține aproape nemișcat; clic 1 la 19,6: buton jos, cama se rotește, se agață; dive spre vârf la 22,6 | „Inside the gap”: piesa care contează, apoi efectul (vârful afară) |
| 7 | 25,1–30,1 | înapoi sus pe mecanism | clic 2 la 25,6: cama se rotește mai departe, cade în canal; 28,0 arcul împinge rezerva sus | al doilea clic eliberează; arcul ca forță vizibilă |
| 8 | 30,1–34,5 | plan întreg | pull-back rapid; închidere de jos în sus, aterizări pe „plastic” (31,2), „arc” (32,0), „bilă” (33,1) | sinteza, pe ritmul cuvintelor |
| 9 | 34,5–39,0 | pix închis, 3/4 | drift lent; cote pe pixul închis (rezerva 98,1 mm, fantomă); clic final 36,6 | finalul-ecou + „dimensiuni desenate pe obiect” |

## 5. Beat sheet (secunde)

0,0 „Apeși.” – degetul nu apare; butonul începe să coboare · 1,05 CLIC, vârful iese · 1,3 „Clic.” · 2,6 „Dar ce se întâmplă…” pull-back · 5,3 liniște (ton de cameră) · 6,7 primul whoosh: butonul pleacă primul, apoi cama, corpul de sus, rezerva, arcul, conul · 10,2 rezerva: eticheta 01 + cota · 14,8 eticheta 02 cama, 03 butonul · 18,7 secțiune · 19,6 clic 1 · 22,6 dive la vârf · 25,6 clic 2 · 28,0 arcul se destinde · 30,1 pull-back · 31,2 / 32,0 / 33,1 aterizări · 34,5 cote · 36,6 clic final · 39,0 sfârșit.

## 6. Cue map

Tempo 96 BPM (bătaie 0,625 s), grilă liberă sub voce; marimba + vibrafon + bas rotund + kick scurt sec. Secțiuni: Intro (0–5,3) doar foley; Liniște (5,3–6,7); Separare (6,7–14,8) marimba arpegiată ușoară; Mecanism (14,8–30,1) vibrafon susținut, aerisit (suntem „înăuntru”); Închidere (30,1–35) marimba revine, accente pe aterizări; Coda (35–39) o notă de vibrafon după clicul final. Muzica la ~10 dB sub voce.

## 7. Sunet

| Secțiune | Ambianță | Foley principal | Muzică |
|---|---|---|---|
| Intro | ton de cameră | clic mecanic de pix (earshot), alunecare plastic | — |
| Liniște | ton de cameră | — | — |
| Separare | ton de cameră | whoosh-uri aerisite pe fiecare piesă, tick pe etichete, sâsâit de peniță pe cota | marimba |
| Mecanism | ton de cameră, mai închis | clic 1 / clic 2, scârțâit fin de rotire a camei, arc | vibrafon |
| Închidere | ton de cameră | clack-uri goale de plastic pe aterizări, thud la final | marimba |
| Coda | ton de cameră | clic final | o notă |

## 8. Subtitrări și titluri

Bandă centrată jos (în cei 12% de jos), Inter 600, alb cald #f1efe9, umbră moale, fără cutie; ≤ 2 rânduri. Etichete: index de două cifre în accent (#ff6b3d), nume în Inter 500 (română), spec în JetBrains Mono. Text „MODEL · dimensiuni publicate” mic, sus, în primele secunde și la final. Fără card de titlu separat (cârligul vine din clic).
