// Yhteiset apufunktiot kaikille kuudelle sivulle.
const content = document.querySelector('#content');
const statusText = document.querySelector('#status');
const refresh = document.querySelector('#refresh');
const source = document.querySelector('#source');
const page = Number(document.body.dataset.page);

// textContent estää ulkoisen JSON-datan tulkitsemisen HTML-koodiksi.
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function add(parent, tag, text, className) {
  const node = element(tag, text, className);
  parent.append(node);
  return node;
}
function link(parent, text, url) {
  // Sallitaan vain tavalliset verkkolinkit.
  try {
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) return;
    const a = add(parent, 'a', text);
    a.href = parsed.href;
    return a;
  } catch { return; }
}
function image(parent, url, alt) {
  const img = add(parent, 'img');
  img.alt = alt;
  img.addEventListener('error', () => {
    img.replaceWith(element('p', 'Kuvaa ei saatu ladattua.', 'note'));
  });
  img.src = url;
}
function card(parent, heading) {
  const box = add(parent, 'section', null, 'card');
  add(box, 'h2', heading);
  return box;
}
function metrics(parent, entries) {
  const grid = add(parent, 'div', null, 'metrics');
  for (const [label, value] of entries) {
    const dl = add(grid, 'dl', null, 'metric');
    add(dl, 'dt', label);
    add(dl, 'dd', value ?? 'Ei tietoa');
  }
}
function dateTime(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Ei tietoa';
  return new Date(value).toLocaleString('fi-FI', {timeZone:'Europe/Helsinki', dateStyle:'short', timeStyle:'short'});
}
function clock(value) {
  return value ? new Date(value).toLocaleTimeString('fi-FI', {timeZone:'Europe/Helsinki', hour:'2-digit', minute:'2-digit'}) : '–';
}
function localText(obj) { return obj?.fi || obj?.sv || obj?.en || ''; }
async function getJSON(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return await response.json();
}

// 1. Etusivu: merkkijonot, sisäkkäinen olio, taulukot ja linkitetty kuva.
function showCourse(data) {
  const hero = add(content, 'section', null, 'card hero-card');
  const text = add(hero, 'div');
  add(text, 'h2', data.otsikko);
  add(text, 'p', data.kuvaus);
  image(hero, data.kuva, 'JavaScriptin kuvitus');
  metrics(content, [['Opintojakso', data.opintojakso.nimi], ['Tunnus', data.opintojakso.tunnus], ['Opintopisteet', data.opintojakso.opintopisteet]]);
  const grid = add(content, 'div', null, 'grid');
  const topics = card(grid, 'Opintojakson sisältö');
  const list = add(topics, 'ul', null, 'tags');
  for (const topic of data.sisalto) add(list, 'li', topic);
  const tech = card(grid, 'Tekniikat ja oppimateriaalit');
  const links = add(tech, 'ul', null, 'link-list');
  for (const item of data.tekniikat) link(add(links, 'li'), item.aihe, item.linkki);
}

// 2. Pikkujoulu: oma JSON sisältää tekstiä, luvun, olioita ja taulukoita.
function showParty(data) {
  const box = card(content, data.teema);
  add(box, 'p', 'Kuvitteellinen tapahtumasuunnitelma. Nimet ovat esimerkkitietoja.', 'meta');
  metrics(box, [['Päivä', data.ajankohta.paiva.split('-').reverse().join('.')], ['Alkaa', data.ajankohta.alkamisaika], ['Osallistujia', data.osallistujamaara]]);
  add(box, 'h3', 'Juhlapaikka');
  add(box, 'p', data.tila.nimi + ' · ' + data.tila.kaupunki);
  const grid = add(content, 'div', null, 'grid');
  const guests = card(grid, 'Osallistujat');
  const names = add(guests, 'ul', null, 'tags');
  for (const name of data.osallistujat) add(names, 'li', name);
  const schedule = card(grid, 'Illan ohjelma');
  const list = add(schedule, 'ul', null, 'link-list');
  for (const item of data.ohjelma) add(list, 'li', item.aika + ' – ' + item.kuvaus);
}

// 3. Sää: luetaan current_weather-olion eri ominaisuuksia.
function showWeather(data) {
  const w = data.current_weather;
  const units = data.current_weather_units || {};
  const codes = {0:'Selkeää',1:'Enimmäkseen selkeää',2:'Puolipilvistä',3:'Pilvistä',45:'Sumua',48:'Huurresumua',51:'Heikkoa tihkusadetta',53:'Tihkusadetta',55:'Voimakasta tihkusadetta',56:'Jäätävää tihkusadetta',57:'Jäätävää tihkusadetta',61:'Heikkoa sadetta',63:'Sadetta',65:'Voimakasta sadetta',66:'Jäätävää sadetta',67:'Jäätävää sadetta',71:'Heikkoa lumisadetta',73:'Lumisadetta',75:'Voimakasta lumisadetta',77:'Lumijyväsiä',80:'Sadekuuroja',81:'Sadekuuroja',82:'Voimakkaita sadekuuroja',85:'Lumikuuroja',86:'Voimakkaita lumikuuroja',95:'Ukkosta',96:'Ukkosta ja rakeita',99:'Voimakasta ukkosta ja rakeita'};
  const box = card(content, codes[w.weathercode] || 'Säätila ei tiedossa');
  add(box, 'p', 'Säädatan aika: ' + w.time.replace('T', ' ') + ' (Suomen aikaa)', 'meta');
  const format = (v, unit) => v == null ? 'Ei tietoa' : v.toLocaleString('fi-FI') + ' ' + unit;
  metrics(box, [['Lämpötila',format(w.temperature,units.temperature || '°C')],['Tuulen nopeus',format(w.windspeed,units.windspeed || 'km/h')],['Tuulen suunta',format(w.winddirection,'°')],['Vuorokaudenaika', w.is_day === 1 ? 'Päivä' : w.is_day === 0 ? 'Yö' : 'Ei tietoa']]);
  add(box, 'p', 'Säätieto on Open-Meteon mallipohjainen nykyisen sään arvio.', 'meta');
}

// 4. Tapahtumat: data-taulukon sisällä on monikielisiä olioita ja hintataulukoita.
function showEvents(data) {
  const events = data.data;
  if (!events.length) { add(content,'p','Tulevia tapahtumia ei löytynyt.','note'); return; }
  add(content,'p',`Näytetään ${events.length} tapahtumaa (rajapinnan hakutuloksia yhteensä ${data.meta?.count ?? events.length}).`, 'meta');
  const grid = add(content,'div',null,'grid');
  for (const event of events) {
    const box = add(grid,'article',null,'card event-card');
    add(box,'p',dateTime(event.start_time), 'event-date');
    add(box,'h2',localText(event.name) || 'Nimetön tapahtuma');
    if (event.event_status === 'EventCancelled') add(box,'p','Peruttu','note');
    if (event.end_time) add(box,'p','Päättyy: ' + dateTime(event.end_time),'meta');
    add(box,'p','Paikka: Malmitalo' + (localText(event.location_extra_info) ? ' · ' + localText(event.location_extra_info) : ''),'meta');
    const description = localText(event.short_description);
    if (description) add(box,'p',description);
    const prices = (event.offers || []).map(offer => offer.is_free === true ? 'Maksuton' : localText(offer.price) || 'Hintaa ei ilmoitettu');
    add(box,'p','Hinta: ' + (prices.length ? [...new Set(prices)].join(' / ') : 'Ei tietoa'),'meta');
    const url = localText(event.info_url) || localText(event.offers?.[0]?.info_url) || event['@id'];
    if (url) link(add(box,'p',null,'event-link'),'Lisätiedot',url);
  }
  if (data.meta?.next) link(add(content,'p'),'Seuraava tulossivu (JSON)',data.meta.next);
}

// 5. Kamera: jokaiselle JSON-vastauksen preset-tunnukselle rakennetaan kuvan URL.
function showCameras(data) {
  const grid = add(content,'div',null,'grid');
  if (!data.presets.length) { add(content,'p','Kamerakuvia ei löytynyt.','note'); return; }
  for (const preset of data.presets) {
    const figure = add(grid,'figure',null,'card camera');
    const url = 'https://weathercam.digitraffic.fi/' + encodeURIComponent(preset.id) + '.jpg';
    image(figure,url,'Pakilan kelikamerakuva ' + preset.id);
    const caption = add(figure,'figcaption');
    add(caption,'h2','Pakila · ' + preset.id);
    add(caption,'p','Kuvausaika: ' + dateTime(preset.measuredTime),'meta');
    link(caption,'Avaa kamerakuva',url);
  }
  add(content,'p','Asema: ' + data.id + ' · Tiedot päivitetty ' + dateTime(data.dataUpdatedTime),'meta');
}

// 6. Junat: kaksi sisäkkäistä for-silmukkaa. Etsitään Helsingin lähtö ja
// sen jälkeen Keravan kaupallinen saapuminen samasta junasta.
function selectTrains(data, now = Date.now()) {
  const matches = [];
  for (let i = 0; i < data.length; i++) {
    const train = data[i];
    if (train.cancelled) continue;
    const rows = train.timeTableRows || [];
    let departure = null;
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      if (row.stationShortCode === 'HKI' && row.type === 'DEPARTURE') {
        departure = row.trainStopping && row.commercialStop && !row.cancelled && !row.actualTime && Date.parse(row.liveEstimateTime || row.scheduledTime) >= now ? row : null;
      }
      if (departure && row.stationShortCode === 'KE' && row.type === 'ARRIVAL' && row.trainStopping && row.commercialStop && !row.cancelled && Date.parse(row.scheduledTime) > Date.parse(departure.scheduledTime)) {
        matches.push({train, departure, arrival: row});
        break;
      }
    }
  }
  return matches.sort((a,b) => Date.parse(a.departure.liveEstimateTime || a.departure.scheduledTime) - Date.parse(b.departure.liveEstimateTime || b.departure.scheduledTime));
}
function showTrains(data) {
  const trains = selectTrains(data).slice(0,20);
  if (!trains.length) { add(content,'p','Seuraavia Keravalla pysähtyviä junia ei löytynyt.','note'); return; }
  const box = card(content,'Seuraavat lähdöt');
  add(box,'p','Näytetään enintään 20 junaa. Arvioitu aika näytetään, jos rajapinta tarjoaa sen.','meta');
  const scroll = add(box,'div',null,'table-scroll');
  scroll.tabIndex = 0;
  scroll.setAttribute('role','region');
  scroll.setAttribute('aria-label','Juna-aikataulu, tarvittaessa vieritä sivusuunnassa');
  const table = add(scroll,'table');
  const thead = add(table,'thead');
  const header = add(thead,'tr');
  for (const name of ['Juna','Lähtö Helsinki','Saapuu Kerava','Raide (HKI)','Aikataulutilanne']) add(header,'th',name).scope = 'col';
  const body = add(table,'tbody');
  for (const item of trains) {
    const {train, departure, arrival} = item;
    const row = add(body,'tr');
    const name = train.commuterLineID || train.trainType + ' ' + train.trainNumber;
    const delay = departure.differenceInMinutes;
    const state = delay == null ? 'Ei aika-arviota' : delay > 0 ? '+' + delay + ' min' : delay < 0 ? delay + ' min' : 'Aikataulussa';
    add(row,'td',name);
    for (const timeRow of [departure, arrival]) {
      const cell = add(row,'td',dateTime(timeRow.scheduledTime));
      if (timeRow.liveEstimateTime) add(cell,'div','Arvio: ' + dateTime(timeRow.liveEstimateTime),'meta');
    }
    add(row,'td',departure.commercialTrack || '–');
    add(row,'td',state);
  }
  add(box,'p','Tarkista mahdolliset liikennemuutokset ennen matkaa.','meta');
}

const renderers = [showCourse,showParty,showWeather,showEvents,showCameras,showTrains];
async function load() {
  refresh.disabled = true;
  content.setAttribute('aria-busy','true');
  statusText.textContent = 'Ladataan tietoja…';
  content.replaceChildren();
  try {
    const data = await getJSON(source.href);
    renderers[page](data);
    statusText.textContent = 'Tiedot haettu ' + clock(new Date().toISOString()) + ' (Suomen aikaa)';
  } catch (error) {
    content.replaceChildren();
    add(content,'p','Tietoja ei saatu ladattua. Tarkista verkkoyhteys tai yritä uudelleen Päivitä tiedot -painikkeella.','error');
    statusText.textContent = 'Tietojen haku epäonnistui.';
    console.error(error);
  } finally {
    refresh.disabled = false;
    content.setAttribute('aria-busy','false');
  }
}
refresh.addEventListener('click',load);
load();
