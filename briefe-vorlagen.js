/* Organisierd: Vorlagen für Briefe und E-Mails (nur Texte und Regeln, kein Programm).
   Pro Sprache ein Block (de, später fr, it, en) mit t = Titel, s = Betreff, b = Text.

   Textregeln: Leerzeile = neuer Absatz. [ich|wir] = Einzahl|Mehrzahl. {x} = Angabe.
   Am Anfang eines Absatzes: @f @n @b = nur Ton freundlich, neutral, bestimmt. ?x = nur wenn x ausgefüllt ist.

   lab: mail = E-Mail genügt, brief = Papier mit Unterschrift von Hand, unklar = der Vertrag entscheidet.
   Rechtliche Hinweise nur mit Quelle, sonst als «eigene Einschätzung» kennzeichnen. */
(function(){
'use strict';
const Q={
or266l:{l:'Merkblatt Kanton Schwyz, OR 266l',u:'https://www.sz.ch/public/upload/assets/8301/Merkblatt_Kuendigung_von_Wohn-_und_Geschaeftsraeumen.pdf?fp=3'},
vvg:{l:'Versicherungsvertragsgesetz, Art. 35a',u:'https://fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/oc/2020/884/de/pdf-a/fedlex-data-admin-ch-eli-oc-2020-884-de-pdf-a.pdf'},
bag:{l:'Bundesamt für Gesundheit, Versichererwechsel',u:'https://www.bag.admin.ch/dam/de/sd-web/92VbSMPCd--v/PG27-FB-Versichererwechsel_DE.pdf'},
handy:{l:'moneyland, Handy-Abo kündigen',u:'https://www.moneyland.ch/de/handy-abo-wie-kuendigen'},
abo:{l:'Mobiliar, Abo kündigen',u:'https://www.mobiliar.ch/ratgeber/abo-kuendigen'},
srf:{l:'SRF Espresso, «schriftlich» in Verträgen',u:'https://www.srf.ch/sendungen/kassensturz-espresso/espresso/e-mail-oder-brief-schriftlich-kuendigen-was-bedeutet-das-in-vertraegen'},
umzug:{l:'ch.ch, An- und Abmelden',u:'https://www.ch.ch/de/wohnen/umzug/ab-und-anmelden-bei-der-wohngemeinde/'},
senk:{l:'Gerichte Zürich, Mietzinssenkung (OR 270a)',u:'https://www.gerichte-zh.ch/de/themen/miete/mietzinsgestaltung/mietzinssenkung'},
mangel:{l:'Gerichte Zürich, Mängel und Hinterlegung',u:'https://www.gerichte-zh.ch/de/themen/miete/rechte-und-pflichten/maengel-der-mietsache/hinterlegung'},
zeugnis:{l:'SECO, Arbeitszeugnis',u:'https://www.seco.admin.ch/de/faq-arbeitszeugnis'},
helsana:{l:'helsana.ch, Versicherung kündigen',u:'https://www.helsana.ch/content/helsana/de/private/services/versicherung/kuendigen.html'}};

const KF=[['','Weiss ich nicht'],['d30','30 Tage'],['m1','1 Monat'],['m2','2 Monate'],['d60','60 Tage'],['m3','3 Monate'],['m6','6 Monate']];
const FORM=['form','Was steht im Vertrag zur Kündigung?','select',{o:[['','Weiss ich nicht'],['schrift','«schriftlich» oder «eingeschrieben»'],['mail','«per E-Mail» oder «in Textform»']],hint:'Schau unter «Kündigung» in den Vertragsbedingungen. Davon hängt ab, ob eine E-Mail genügt.'}];
const same=L=>L.map(x=>[x,x]);
const BEST='Bitte bestätigen Sie [mir|uns] die Kündigung und das Vertragsende bis am {antwort} schriftlich{permail}.';
const NAECHST='?termin Sollte die Kündigung auf dieses Datum nicht möglich sein, gilt sie auf den nächstmöglichen Termin.';
const OBJEKT=['objekt','Welche Wohnung?','text',{req:1,ph:'z. B. 3.5-Zimmer-Wohnung, 2. Stock, Musterstrasse 1, 8000 Zürich'}];

/* Felder: [Kürzel, Frage, Art (text, date, select, money, area), {req = nötig, reqIf, when = nur zeigen wenn, o = Auswahl, def = Vorgabe, hint, ph = Beispiel, re = Seite neu zeichnen}]
   kind 'k' = Kündigung. art = Art des Vertrags, der gemerkt wird. rem = nach so vielen Tagen fragt die App, ob eine Antwort da ist (eigene Richtwerte, keine Fristen; änderbar über S.brem). */
const TPL=[
{id:'handy',nr:1,g:'Telefon und Internet',art:'handy',kind:'k',lab:'unklar',src:Q.handy,folder:'Telekom',ic:'Telekom',rem:10,
 why:'Jeder Anbieter regelt das anders. Beim eingeschriebenen Brief hast du einen Beweis.',
 kw:'handy handyabo natel abo mobile mobil telefon internet tv festnetz swisscom sunrise salt wingo yallo',
 tip:{t:'Nimmst du deine Nummer zum neuen Anbieter mit? Dann kündigt der neue Anbieter für dich, mit deiner Vollmacht. Du musst nicht selbst kündigen.',src:Q.handy},
 F:[['dienst','Was kündigst du?','select',{req:1,re:1,o:same(['Handy-Abo','Internet-Abo','Internet- und TV-Abo','Festnetz-Abo'])}],
  ['tel','Rufnummer','text',{ph:'z. B. 079 000 00 00',mode:'tel',reqIf:f=>f.dienst==='Handy-Abo'}],
  ['nr','Kundennummer','text',{ph:'steht oben auf der Rechnung'}],
  ['kf','Kündigungsfrist','select',{o:KF,hint:'Oft 1 oder 2 Monate. Steht im Vertrag.'}],
  ['ende','Ende der Mindestdauer','date',{hint:'Nur falls dein Vertrag noch eine Mindestdauer hat.'}],FORM],
 de:{t:'Handy- oder Internet-Abo kündigen',s:'Kündigung {dienst}',b:`@f Vielen Dank für die bisherige Zusammenarbeit.

Hiermit [kündige ich mein|kündigen wir unser] {dienst} {auftermin}.

?tel Rufnummer: {tel}

?nr Kundennummer: {nr}

${NAECHST}

@b Mit einer Verlängerung des Vertrags [bin ich|sind wir] nicht einverstanden.

${BEST}`}},
{id:'kk',nr:2,g:'Krankenkasse',art:'kk',kind:'k',lab:'unklar',src:Q.bag,folder:'Versicherung',ic:'Gesundheit',rem:30,multi:'kk',
 why:'Der Bund empfiehlt den eingeschriebenen Brief oder A-Post Plus. Einige Kassen nehmen auch ein Foto des unterschriebenen Briefs an.',
 kw:'krankenkasse krankenversicherung grundversicherung kvg okp prämie kasse css helsana swica',
 tip:{t:'Hast du noch offene Prämien oder Kostenbeteiligungen? Dann kannst du die Grundversicherung nicht wechseln. Bezahle sie zuerst.',src:Q.bag},
 F:[['nr','Deine Versichertennummer','text',{ph:'steht auf der Police der Kasse',hint:'Die Nummer der Krankenkasse, nicht die AHV-Nummer.'}]],
 de:{t:'Krankenkasse kündigen (Grundversicherung)',s:'Kündigung Grundversicherung per {termin}',b:`Hiermit [kündige ich meine|kündigen wir unsere] obligatorische Krankenpflegeversicherung (Grundversicherung nach KVG) per {termin} für:

{personen}

Die neue Versicherung wird Ihnen die lückenlose Weiterversicherung bestätigen. Zusatzversicherungen sind von dieser Kündigung nicht betroffen.

@f Vielen Dank für die bisherige Betreuung.

${BEST}`}},
{id:'wohnung',nr:3,g:'Wohnen',art:'miete',kind:'k',lab:'brief',src:Q.or266l,folder:'Wohnen',ic:'Wohnen',rem:14,multi:'miete',
 why:'Eine Wohnung kannst du nur auf Papier kündigen, von Hand unterschrieben. E-Mail, Fax oder Scan sind ungültig (OR 266l).',
 kw:'wohnung mietwohnung mietvertrag miete mieten ausziehen vermieter verwaltung zimmer studio',
 F:[OBJEKT,
  ['kf','Kündigungsfrist','select',{req:1,def:'m3',o:KF.filter(x=>['m3','m6'].includes(x[0])),hint:'Bei Wohnungen mindestens 3 Monate.'}],
  ['tm','Auf wann kann man kündigen?','select',{req:1,re:1,o:[['','Bitte wählen'],['alle','Ende jedes Monats, ausser Dezember'],['alle12','Ende jedes Monats'],['q3','Ende März, Juni und September'],['q2','Ende März und September'],['tman','Anderes Datum']],hint:'Steht im Mietvertrag. Steht dort nichts, gilt der ortsübliche Termin. Frag die Verwaltung oder die Schlichtungsbehörde.'}],
  ['ende','Frühestens kündbar auf','date',{hint:'Nur falls im Vertrag eine Mindestdauer steht.'}],
  ['neben','Auch Garage oder Parkplatz kündigen?','text',{ph:'z. B. Parkplatz Nr. 12 (leer = nein)'}],
  ['ehe','Wohnst du dort mit Ehepartner oder eingetragener Partnerin?','select',{req:1,re:1,o:[['','Bitte wählen'],['nein','Nein'],['ja','Ja']],hint:'Dann muss die andere Person schriftlich zustimmen, auch wenn sie nicht im Vertrag steht (OR 266m).'}],
  ['ehename','Name dieser Person','text',{when:f=>f.ehe==='ja',reqIf:f=>f.ehe==='ja',ph:'Vorname Nachname'}]],
 de:{t:'Wohnung kündigen',s:'Kündigung Mietvertrag: {objekt}',b:`Hiermit [kündige ich|kündigen wir] den Mietvertrag für die oben genannte Wohnung unter Einhaltung der Kündigungsfrist von {kft} auf den {termin}.

?neben Die Kündigung gilt auch für: {neben}

Sollte die Kündigung auf dieses Datum nicht möglich sein, gilt sie auf den nächstmöglichen Termin.

@f Vielen Dank für das gute Mietverhältnis.

Bitte bestätigen Sie [mir|uns] den Erhalt dieser Kündigung bis am {antwort}. Für die Wohnungsabgabe schlagen Sie [mir|uns] bitte einen Termin vor.

?mtel Sie erreichen [mich|uns] unter {mtel}.`}},
{id:'adresse',nr:4,g:'Wohnen',art:'',kind:'',lab:'mail',folder:'Wohnen',ic:'home',rem:0,viele:1,own:1,
 why:'Für eine Adressänderung ist keine Unterschrift vorgeschrieben (eigene Einschätzung). Manche Banken und Behörden wollen es über ihr Online-Konto.',
 kw:'adresse adressänderung umzug umziehen zügeln anschrift',
 tip:{t:'Die Gemeinde gehört nicht auf diese Liste. Melde dich dort separat ab und an, in der Regel innert 14 Tagen.',src:Q.umzug},
 F:[['nstr','Neue Strasse und Nummer','text',{req:1,ph:'z. B. Seeweg 4'}],['nplz','Neue PLZ','text',{req:1,ph:'z. B. 6003',mode:'numeric',plz:'nort'}],['nort','Neuer Ort','text',{req:1}],['ab','Gültig ab','date',{req:1}]],
 de:{t:'Adressänderung an alle melden',s:'Adressänderung per {ab}',b:`[Ich ziehe|Wir ziehen] um. Bitte passen Sie [meine|unsere] Adresse ab dem {ab} an.

?rnr Kundennummer: {rnr}

Bisherige Adresse:
{altadr}

Neue Adresse:
{neuadr}

Bitte senden Sie [mir|uns] eine kurze Bestätigung.

@f Vielen Dank für Ihre Hilfe.`}},
{id:'rechnung',nr:5,g:'Geld und Rechnungen',art:'',kind:'',lab:'mail',own:1,folder:'Sonstiges',ic:'bill',rem:7,
 why:'Für eine Rückfrage ist keine Unterschrift vorgeschrieben (eigene Einschätzung).',
 kw:'rechnung falsch falsche fehler reklamation reklamieren hoch doppelt mahnung bestreiten',
 F:[['betrag','Betrag der Rechnung','money',{req:1}],['rdat','Datum der Rechnung','date',{}],['nr','Rechnungs- oder Kundennummer','text',{}],
  ['grund','Was stimmt nicht?','select',{re:1,o:[['','Bitte wählen'],['Der Betrag ist höher als vereinbart.','Betrag zu hoch'],['Diese Leistung [habe ich|haben wir] nicht bestellt oder nicht erhalten.','Nicht bestellt oder erhalten'],['Diese Rechnung [habe ich|haben wir] bereits bezahlt.','Schon bezahlt'],['Diese Rechnung [habe ich|haben wir] doppelt erhalten.','Doppelt erhalten'],['x','Etwas anderes']]}],
  ['gtext','Beschreibe es kurz','area',{ph:'z. B. Vereinbart waren CHF 80, verrechnet wurden CHF 120.',reqIf:f=>!f.grund||f.grund==='x'}]],
 de:{t:'Falsche Rechnung melden',s:'Rückfrage zu Ihrer Rechnung{nrsub}',b:`[Ich habe|Wir haben] Ihre Rechnung{vomdat} über {betrag} erhalten. Beim Prüfen ist [mir|uns] etwas aufgefallen:

{grundtext}

@nf Könnten Sie das bitte kontrollieren und [mir|uns] eine korrigierte Rechnung senden? Bis dahin [warte ich|warten wir] mit der Zahlung und [bitte|bitten] Sie, die Rechnung nicht zu mahnen.

@b [Ich bin|Wir sind] mit dieser Rechnung nicht einverstanden. Bitte prüfen Sie sie und senden Sie [mir|uns] bis am {antwort} eine korrigierte Rechnung. Bis dahin [bezahle ich|bezahlen wir] den strittigen Betrag nicht. Bitte sehen Sie in dieser Zeit von Mahnungen ab.

@f Vielen Dank für Ihre Hilfe.`}},
{id:'raten',nr:6,g:'Geld und Rechnungen',art:'',kind:'',lab:'mail',own:1,folder:'Sonstiges',ic:'wallet',rem:14,
 why:'Für eine Anfrage ist keine Unterschrift vorgeschrieben (eigene Einschätzung). Die Abmachung gilt erst, wenn die Firma zustimmt.',
 kw:'raten ratenzahlung aufschub später zahlen stundung zahlungsfrist abzahlen abzahlung',
 tip:{t:'Mit dieser Bitte anerkennst du die Rechnung in der Regel. Stimmt sie nicht, nimm zuerst die Vorlage «Falsche Rechnung melden».'},
 F:[['was','Was möchtest du?','select',{req:1,re:1,def:'raten',o:[['raten','In Raten zahlen'],['auf','Später zahlen']]}],['betrag','Offener Betrag','money',{req:1}],['rdat','Datum der Rechnung','date',{}],['nr','Rechnungs- oder Kundennummer','text',{}],
  ['anz','Wie viele Raten?','select',{when:f=>f.was!=='auf',def:'3',o:['2','3','4','5','6','8','10','12'].map(x=>[x,x+' Raten'])}],
  ['start','Erste Rate am','date',{when:f=>f.was!=='auf',reqIf:f=>f.was!=='auf'}],
  ['bis','Zahlen bis am','date',{when:f=>f.was==='auf',reqIf:f=>f.was==='auf'}],['warum','Grund','area',{ph:'Nur wenn du etwas sagen willst'}]],
 de:{t:'Ratenzahlung oder Aufschub',s:'Bitte um {wasr}{nrsub}',b:`Ihre Rechnung{vomdat} über {betrag} [kann ich|können wir] im Moment nicht auf einmal bezahlen.

?warum {warum}

?israten Darum [schlage ich|schlagen wir] Ihnen vor: {ratentext}. Die erste Rate [bezahle ich|bezahlen wir] am {start}, die weiteren jeweils einen Monat später.

?isauf Darum [bitte ich|bitten wir] Sie, die Zahlungsfrist bis am {bis} zu verlängern. Bis dann [bezahle ich|bezahlen wir] den ganzen Betrag.

Bitte bestätigen Sie [mir|uns] bis am {antwort}, dass Sie einverstanden sind, und verzichten Sie bis dahin auf Mahnungen und Gebühren.

@f Vielen Dank für Ihr Verständnis.`}},
{id:'vers',nr:7,g:'Versicherungen',art:'vers',kind:'k',lab:'mail',src:Q.vvg,folder:'Versicherung',ic:'Versicherung',rem:30,
 why:'Seit 2022 genügt Text ohne Unterschrift, also auch eine E-Mail (VVG Art. 35a). Verlange immer eine Bestätigung.',
 kw:'versicherung hausrat hausratversicherung haftpflicht haftpflichtversicherung auto autoversicherung rechtsschutz police mobiliar axa',
 tip:{t:'Lange Verträge kannst du auf das Ende des 3. Jahres und danach jedes Jahr kündigen, mit 3 Monaten Frist.',src:Q.vvg},
 F:[['vart','Welche Versicherung?','select',{req:1,o:same(['Hausratversicherung','Privathaftpflichtversicherung','Hausrat- und Haftpflichtversicherung','Autoversicherung','Motorradversicherung','Rechtsschutzversicherung','Reiseversicherung','Tierversicherung'])}],
  ['nr','Policennummer','text',{req:1,ph:'steht oben auf der Police'}],['ende','Ablauf laut Police','date',{hint:'Steht auf der Police als «Ablauf» oder «Vertragsende».'}],
  ['kf','Kündigungsfrist','select',{def:'m3',o:KF,hint:'Meistens 3 Monate.'}]],
 de:{t:'Auto, Hausrat oder Haftpflicht kündigen',s:'Kündigung {vart}, Police {nr}',b:`Hiermit [kündige ich meine|kündigen wir unsere] {vart} mit der Policennummer {nr} ordentlich {auftermin}.

${NAECHST}

@f Vielen Dank für die bisherige Betreuung.

@b Mit einer Verlängerung des Vertrags [bin ich|sind wir] nicht einverstanden.

${BEST}`}},
{id:'abo',nr:8,g:'Freizeit und Abos',art:'abo',kind:'k',lab:'unklar',src:Q.abo,folder:'Sonstiges',ic:'cal',rem:10,
 why:'Es kommt auf den Vertrag an. Steht dort «schriftlich», reicht eine gewöhnliche E-Mail nicht.',
 kw:'fitness fitnessabo gym verein mitgliedschaft zeitschrift zeitung streaming abo abonnement',
 F:[['bez','Was kündigst du?','text',{req:1,ph:'z. B. Fitnessabo, Zeitschrift, Mitgliedschaft'}],['nr','Mitglied- oder Kundennummer','text',{}],['ende','Ende der Laufzeit','date',{hint:'Falls im Vertrag ein Enddatum steht.'}],['kf','Kündigungsfrist','select',{o:KF}],FORM],
 de:{t:'Fitness- oder anderes Abo kündigen',s:'Kündigung {bez}{nrsub}',b:`Hiermit [kündige ich|kündigen wir] {auftermin} den folgenden Vertrag: {bez}.

?nr Mitglied- oder Kundennummer: {nr}

${NAECHST}

@f Vielen Dank für die gute Zeit bei Ihnen.

@b Mit einer automatischen Verlängerung [bin ich|sind wir] nicht einverstanden.

${BEST}`}},
{id:'miete',nr:11,g:'Wohnen',art:'miete',kind:'',lab:'brief',ein:1,src:Q.senk,folder:'Wohnen',ic:'Wohnen',rem:30,multi:'miete',
 why:'Eine tiefere Miete musst du schriftlich verlangen, also auf Papier und von Hand unterschrieben (OR 270a).',
 kw:'miete mietzins mietzinssenkung mietreduktion mietsenkung senken senkung tiefere tiefer weniger zinssatz referenzzinssatz',
 tip:{t:'Die Senkung gilt ab dem nächsten Kündigungstermin. Der Brief muss ankommen, bevor die Kündigungsfrist dafür beginnt. Sende ihn darum bald.',src:{l:'Mobiliar, Mietzinsreduktion',u:'https://www.mobiliar.ch/ratgeber/mietzinsreduktion-referenzzinssatz'}},
 F:[OBJEKT,['netto','Miete pro Monat, ohne Nebenkosten','money',{req:1}],['satz','Referenzzinssatz im Vertrag','select',{req:1,o:window.MietRechnung?window.MietRechnung.SAETZE.map(x=>[String(x),window.MietRechnung.proz(x)]):[]}],
  ['vdat','Datum des Vertrags oder der letzten Anpassung','date',{req:1}]],
 de:{t:'Tiefere Miete verlangen',s:'Mietzinssenkung: {objekt}',b:`Hiermit [verlange ich|verlangen wir] gestützt auf Art. 270a OR, den Mietzins für die oben genannte Wohnung auf den nächstmöglichen Kündigungstermin zu senken.

Der heutige Nettomietzins von {nettot} beruht auf einem Referenzzinssatz von {satzt}. Dieser liegt jetzt bei {jetzt}. Daraus ergibt sich:

{mrechn}

@nf Bitte bestätigen Sie [mir|uns] die Senkung innert 30 Tagen schriftlich. Falls Sie nicht einverstanden sind, teilen Sie [mir|uns] bitte die Gründe und Ihre Berechnung mit.

@b Bitte bestätigen Sie [mir|uns] die Senkung innert 30 Tagen schriftlich. Lehnen Sie ab oder antworten Sie nicht, [werde ich|werden wir] an die Schlichtungsbehörde gelangen.

@f Vielen Dank für Ihre Prüfung.`}},
{id:'mangel',nr:9,g:'Wohnen',art:'miete',kind:'',lab:'mail',src:Q.mangel,folder:'Wohnen',ic:'Wohnen',rem:7,multi:'miete',
 why:'Melden kannst du einen Mangel per E-Mail. Willst du eine Frist setzen und die Miete hinterlegen, braucht es einen Brief.',
 kw:'mangel schaden defekt kaputt heizung schimmel wasser reparatur vermieter wohnung',
 F:[OBJEKT,['mangel','Was ist kaputt?','area',{req:1,ph:'z. B. Die Heizung im Wohnzimmer wird nicht mehr warm.'}],['seit','Seit wann?','date',{}],['zeit','Wann kann jemand vorbeikommen?','text',{ph:'z. B. werktags ab 17 Uhr'}]],
 de:{t:'Mangel in der Wohnung melden',s:'Mangel: {objekt}',b:`In der oben genannten Wohnung gibt es folgenden Mangel:

{mangel}

?seit Der Mangel besteht seit dem {seit}.

@nf Bitte lassen Sie den Mangel so rasch wie möglich beheben und melden Sie sich bei [mir|uns] wegen eines Termins.

@b Bitte lassen Sie den Mangel umgehend beheben und nennen Sie [mir|uns] bis am {antwort} einen Termin. Eine Herabsetzung des Mietzinses [behalte ich mir|behalten wir uns] vor.

?zeit [Ich bin|Wir sind] erreichbar: {zeit}

?mtel Telefon: {mtel}

@f Vielen Dank für Ihre Hilfe.`}},
{id:'zeugnis',nr:10,g:'Arbeit',art:'arbeit',kind:'',lab:'mail',src:Q.zeugnis,folder:'Arbeit',ic:'user',rem:14,
 why:'Ein Zeugnis kannst du jederzeit verlangen. Eine besondere Form ist nicht vorgeschrieben (eigene Einschätzung).',
 kw:'arbeitszeugnis zwischenzeugnis zeugnis arbeitsbestätigung arbeitgeber job stelle chef',
 F:[['zart','Was brauchst du?','select',{req:1,re:1,o:same(['Zwischenzeugnis','Arbeitszeugnis','Arbeitsbestätigung'])}],['stelle','Deine Stelle','text',{ph:'z. B. Detailhandelsfachfrau'}],['ende','Letzter Arbeitstag','date',{when:f=>f.zart==='Arbeitszeugnis'}]],
 de:{t:'Arbeits- oder Zwischenzeugnis verlangen',s:'Bitte um {zartein}',b:`@nf Bitte stellen Sie [mir|uns] {zartein} aus.

@b Hiermit [verlange ich|verlangen wir] {zartein}.

?stelle [Meine|Unsere] Stelle: {stelle}

?endez [Mein|Unser] letzter Arbeitstag: {endez}

?isvoll Das Zeugnis soll Auskunft geben über Art und Dauer des Arbeitsverhältnisses sowie über [meine|unsere] Leistungen und [mein|unser] Verhalten.

Bitte senden Sie es [mir|uns] bis am {antwort} zu.

@f Vielen Dank für Ihre Mühe.`}},
{id:'nachfrage',nr:0,g:'',art:'',kind:'',lab:'mail',folder:'',ic:'Briefe',rem:7,hidden:1,own:1,why:'Für eine Nachfrage ist keine Unterschrift nötig (eigene Einschätzung).',kw:'',F:[],
 de:{t:'Nachfragen',s:'Nachfrage: {refsubj}',b:`Am {refdat} [habe ich|haben wir] Ihnen {refvia} geschrieben: «{refsubj}». Bis heute [habe ich|haben wir] keine Antwort erhalten.

@nf Könnten Sie [mir|uns] bitte bis am {antwort} Bescheid geben?

@b Bitte antworten Sie [mir|uns] bis spätestens am {antwort}.

@f Vielen Dank für Ihre Hilfe.`}}];

/* Anbieter mit eigenen Regeln. Mobilfunk: moneyland, Stand Januar 2026. Helsana: eigene Webseite, gelesen am 23.12.2026.
   Adressen (to) nur, wenn sie auf der offiziellen Seite stehen. Nie raten. */
const mob=(re,n,k,t)=>({re,n,k,t,src:Q.handy,art:'handy'});
const ANB=[
mob(/swisscom|wingo|coop mobile|migros mobile|m-budget mobile/i,'Swisscom, Wingo, Coop Mobile und Migros Mobile','brief','Kündigen geht im Shop, am Telefon, im Chat oder mit eingeschriebenem Brief. Eine E-Mail zählt nur, wenn der von Hand unterschriebene Brief angehängt ist.'),
mob(/sunrise|yallo|lebara|ch mobile/i,'Sunrise, Yallo, Lebara und CH Mobile','brief','Der Anbieter will Kündigungen nur am Telefon oder im Chat. Laut Fachleuten ist das nicht zulässig. Ruf am besten an und sende den Brief zusätzlich eingeschrieben, dann hast du einen Beweis.'),
mob(/\bsalt\b|lidl connect|post mobile/i,'Salt, Lidl Connect und Post Mobile','brief','Kündigen geht am Telefon oder mit eingeschriebenem Brief.'),
mob(/quickline/i,'Quickline','brief','Kündigen geht am Telefon oder schriftlich.'),
mob(/aldi/i,'Aldi Suisse Mobile','mail','Kündigen geht per Post oder per E-Mail.'),
mob(/gomo/i,'Gomo','unklar','Kündigen geht über den Chat des Anbieters. Frag dort nach und bewahre die Antwort auf.'),
{re:/helsana/i,n:'Helsana',k:'unklar',art:'kk',src:Q.helsana,t:'Helsana nimmt auch ein Foto oder PDF des unterschriebenen Briefs per E-Mail an (kuendigungen@helsana.ch). Alle volljährigen Personen müssen unterschreiben.',
 to:{name:'Helsana Versicherungen AG',zus:'IDPH Kündigungen D-CH, Postfach',str:'',plz:'8081',ort:'Zürich',mail:'kuendigungen@helsana.ch'}}];

/* feste Wörter im Brief, pro Sprache */
const LANG={de:{sdh:'Sehr geehrte Damen und Herren',gt:'Guten Tag',f:'Sehr geehrte Frau ',h:'Sehr geehrter Herr ',ff:'Guten Tag Frau ',fh:'Guten Tag Herr ',gr:'Freundliche Grüsse',ein:'EINSCHREIBEN',zu:'Zustimmung der Ehepartnerin, des Ehepartners oder der eingetragenen Partnerschaft:'}};

window.BriefVorlagen={Q,KF,TPL,ANB,LANG};
})();
