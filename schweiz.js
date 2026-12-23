/* Schweizer Termine, die für alle gelten: Feiertage je Kanton, Abstimmungen, Referenzzinssatz.
   Reine Daten und Datumsrechnung, für «Gut zu wissen» und die tägliche Mitteilung «Dein Tag». Kein Netz, keine persönlichen Daten.
   Pflege: ABST ergänzen, sobald der Bundesrat einen Termin beschlossen hat. REF jedes Jahr beim BWO nachsehen. Nie raten. */
(function(){
const SRC={
 fei:[{l:'Bundesamt für Justiz, kantonale Feiertage',u:'https://www.bj.admin.ch/dam/de/sd-web/MW4dthCLc4Nv/kant-feiertage.pdf'},{l:'SECO, den Sonntagen gleichgestellte Feiertage (Dez. 2024)',u:'https://www.seco.admin.ch/dam/de/sd-web/x5LtHPJdNis5/Anhang-Feiertage-Schweiz-Auszug-ArG-ArGV1-5-SECO-SB-2024-DE.pdf'}],
 vote:[{l:'admin.ch, Abstimmungstermine',u:'https://www.admin.ch/de/abstimmungstermine'}],
 wahl:[{l:'ch.ch, Wahlen 2027',u:'https://www.ch.ch/de/abstimmungen-und-wahlen/abstimmungs-und-wahlkalender'}],
 ref:[{l:'Bundesamt für Wohnungswesen, Referenzzinssatz',u:'https://www.bwo.admin.ch/de/referenzzinssatz'}]};
const K={AG:'Aargau',AR:'Appenzell Ausserrhoden',AI:'Appenzell Innerrhoden',BL:'Basel-Landschaft',BS:'Basel-Stadt',BE:'Bern',FR:'Freiburg',GE:'Genf',GL:'Glarus',GR:'Graubünden',JU:'Jura',LU:'Luzern',NE:'Neuenburg',NW:'Nidwalden',OW:'Obwalden',SH:'Schaffhausen',SZ:'Schwyz',SO:'Solothurn',SG:'St. Gallen',TI:'Tessin',TG:'Thurgau',UR:'Uri',VD:'Waadt',VS:'Wallis',ZG:'Zug',ZH:'Zürich'};
const D=(y,m,d)=>new Date(y,m-1,d),add=(x,n)=>new Date(x.getFullYear(),x.getMonth(),x.getDate()+n);
const iso=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
/* Ostersonntag (gregorianisch, Verfahren nach Meeus/Jones/Butcher) */
function ostern(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=b>>2,e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return D(y,Math.floor(n/31),n%31+1)}
/* n-ter Wochentag (0 = Sonntag) im Monat */
const nte=(y,m,wd,n)=>{const x=D(y,m,1);return add(x,(wd-x.getDay()+7)%7+(n-1)*7)};
/* Stephanstag und Berchtoldstag sind in einigen Kantonen Werktag, wenn sonst drei freie Tage aufeinanderfolgen (Vortag Montag oder Freitag) */
const kein3=x=>![1,5].includes(add(x,-1).getDay()),mo=x=>x.getDay()===1;
/* [Name, Datum, ganzer Kanton, nur teilweise frei oder Quellen nicht einig, Bedingung je Kanton].
   «Ganzer Kanton» steht nur, wo beide Quellen (BJ und SECO) übereinstimmen. */
const FEI=[
['Neujahr',y=>D(y,1,1),'*',''],
['Berchtoldstag',y=>D(y,1,2),'BE TG VD','ZH LU OW NW GL ZG FR SO SH JU SG VS AG NE',{AG:kein3,NE:mo}],
['Dreikönigstag',y=>D(y,1,6),'TI','UR SZ'],
['Tag der Republik',y=>D(y,3,1),'NE',''],
['Josefstag',y=>D(y,3,19),'SZ VS','UR NW TI SO'],
['Karfreitag',y=>add(ostern(y),-2),'AG AR AI BL BS BE FR GE GL GR JU LU NE NW OW SH SZ SO SG TG UR VD ZG ZH',''],
['Ostermontag',y=>add(ostern(y),1),'AR AI BL BS BE GE GL GR JU SH SG TI TG VD ZH','AG FR LU UR SZ OW NW ZG SO VS'],
['Näfelser Fahrt',y=>{const x=nte(y,4,4,1);return iso(x)===iso(add(ostern(y),-3))?add(x,7):x},'GL',''],
['Tag der Arbeit',y=>D(y,5,1),'BL BS JU NE SH ZH','SO AG TG TI'],
['Auffahrt',y=>add(ostern(y),39),'*',''],
['Pfingstmontag',y=>add(ostern(y),50),'AR AI BL BS BE GE GR JU SH SG TG VD ZH','AG FR GL LU UR SZ OW NW ZG SO VS TI'],
['Fronleichnam',y=>add(ostern(y),60),'AI JU LU NW OW SZ UR VS ZG','AG FR SO TI'],
['Unabhängigkeitstag',y=>D(y,6,23),'','JU'],
['Peter und Paul',y=>D(y,6,29),'','TI'],
['Bundesfeier',y=>D(y,8,1),'*',''],
['Mariä Himmelfahrt',y=>D(y,8,15),'LU NW OW SZ TI UR VS ZG','AG FR SO AI JU'],
['Genfer Bettag',y=>add(nte(y,9,0,1),4),'GE',''],
['Bettagsmontag',y=>add(nte(y,9,0,3),1),'VD',''],
['Bruder-Klausen-Fest',y=>D(y,9,25),'','OW'],
['Allerheiligen',y=>D(y,11,1),'GL LU NW OW SG SZ TI UR VS ZG','AG FR SO AI JU'],
['Mariä Empfängnis',y=>D(y,12,8),'NW OW UR VS ZG','AG FR LU SZ AI TI'],
['Weihnachten',y=>D(y,12,25),'*',''],
['Stephanstag',y=>D(y,12,26),'AR AI BL BS BE GL GR LU SH SG TG TI UR ZH','AG FR SO SZ OW NW ZG VS NE',{AG:kein3,AR:kein3,AI:kein3,UR:kein3,NE:mo}],
['Wiederherstellung der Republik',y=>D(y,12,31),'GE','']];
function feiertage(kanton,y){const k=Object.keys(K).find(x=>K[x]===kanton),has=s=>s==='*'||(k&&s.split(' ').includes(k));
 return FEI.filter(f=>has(f[2])||has(f[3])).map(f=>({f,x:f[1](y)})).filter(({f,x})=>!(f[4]&&f[4][k]&&!f[4][k](x))).map(({f,x})=>({d:iso(x),t:f[0],voll:has(f[2])})).sort((a,b)=>a.d<b.d?-1:1)}
/* Nur beschlossene Termine. Geprüft am 23.12.2026 */
const ABST=[
{d:'2027-02-28',t:'Eidgenössische Abstimmung',s:'Es geht um fünf Vorlagen.',fid:'fvote270228',src:SRC.vote},
{d:'2027-10-24',t:'National- und Ständeratswahlen',s:'Das Parlament wird neu gewählt.',fid:'fwahl271024',src:SRC.wahl}];
/* Bekanntgabe des Referenzzinssatzes. Geprüft am 23.12.2026 */
const REF=['2027-03-01','2027-06-01','2027-09-01','2027-12-01'];
window.Schweiz={SRC,ostern:y=>iso(ostern(y)),feiertage,ABST,REF};
})();
