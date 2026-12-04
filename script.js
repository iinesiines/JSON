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
  // Ulkoisen datan URL-osoitteista hyväksytään vain HTTP(S)-kuvat.
  try { if (!['https:', 'http:'].includes(new URL(url).protocol)) return; }
  catch { return; }
  const img = add(parent, 'img');
  img.alt = alt;
  img.addEventListener('error', () => {
    img.replaceWith(element('p', 'Kuvaa ei saatu ladattua.', 'note'));
  });
  img.src = url;
  return img;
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
function localText(obj) { return typeof obj === 'string' ? obj : obj?.fi || obj?.sv || obj?.en || ''; }
// Puuttuva taulukko käsitellään tyhjänä; puuttuva yksittäinen arvo merkitään näkyviin.
function items(value) { return Array.isArray(value) ? value.filter(item => item != null) : []; }
function available(value) { return value == null || value === '' ? 'Ei tietoa' : value; }
function imageAge(value) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || timestamp > Date.now()) return 'Ei tietoa';
  const minutes = Math.floor((Date.now() - timestamp) / 60000);
  return minutes === 0 ? 'Alle minuutti' : minutes + ' min';
}
async function getJSON(url, timeout = 20000) {
  // fetch palauttaa vastauksen; response.json muuntaa sen JavaScript-olioksi tai taulukoksi.
  const response = await fetch(url, {cache:'no-store', signal: AbortSignal.timeout(timeout)});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  try { return await response.json(); }
  catch { throw new Error('Virheellinen JSON'); }
}

// 1. Etusivu: merkkijonot, sisäkkäinen olio, taulukot ja linkitetty kuva.
function showCourse(data) {
  const hero = add(content, 'section', null, 'card hero-card');
  const text = add(hero, 'div');
  add(text, 'h2', available(data.otsikko));
  add(text, 'p', available(data.kuvaus));
  if (!image(hero, data.kuva, 'JavaScriptin kuvitus')) add(hero, 'p', 'Kuvan osoite puuttuu tai on virheellinen.', 'note');
  metrics(content, [['Opintojakso', data.opintojakso?.nimi], ['Tunnus', data.opintojakso?.tunnus], ['Opintopisteet', data.opintojakso?.opintopisteet]]);
  const grid = add(content, 'div', null, 'grid');
  const topics = card(grid, 'Opintojakson sisältö');
  const list = add(topics, 'ul', null, 'tags');
  for (const topic of items(data.sisalto)) add(list, 'li', topic);
  if (!list.children.length) add(list, 'li', 'Sisältötietoja ei saatavilla.');
  const tech = card(grid, 'Tekniikat ja oppimateriaalit');
  const links = add(tech, 'ul', null, 'link-list');
  for (const item of items(data.tekniikat)) {
    const li = add(links, 'li');
    if (!link(li, available(item.aihe), item.linkki)) li.textContent = available(item.aihe) + ' – linkki ei saatavilla';
  }
  if (!links.children.length) add(links, 'li', 'Oppimateriaalitietoja ei saatavilla.');
}

// 2. Pikkujoulu: oma JSON sisältää tekstiä, luvun, olioita ja taulukoita.
function showParty(data) {
  const box = card(content, available(data.teema));
  add(box, 'p', 'Kuvitteellinen tapahtumasuunnitelma. Nimet ovat esimerkkitietoja.', 'meta');
  metrics(box, [['Päivä', typeof data.ajankohta?.paiva === 'string' ? data.ajankohta.paiva.split('-').reverse().join('.') : 'Ei tietoa'], ['Alkaa', data.ajankohta?.alkamisaika], ['Osallistujia', data.osallistujamaara]]);
  add(box, 'h3', 'Juhlapaikka');
  add(box, 'p', available(data.tila?.nimi));
  add(box, 'p', available(data.tila?.osoite) + ' · ' + available(data.tila?.kaupunki), 'meta');
  // Taulukon length kertoo nimien lukumäärän. Verrataan sitä JSON-tiedoston lukuun.
  if (items(data.osallistujat).length !== data.osallistujamaara) {
    add(box, 'p', 'Huom: osallistujamäärä ja nimilista eivät vastaa toisiaan.', 'note');
  }
  const grid = add(content, 'div', null, 'grid');
  const guests = card(grid, 'Osallistujat');
  const names = add(guests, 'ul', null, 'tags');
  for (const name of items(data.osallistujat)) add(names, 'li', name);
  if (!names.children.length) add(names, 'li', 'Nimilistaa ei saatavilla.');
  const schedule = card(grid, 'Illan ohjelma');
  const list = add(schedule, 'ul', null, 'link-list');
  for (const item of items(data.ohjelma)) add(list, 'li', available(item.aika) + ' – ' + available(item.kuvaus));
  if (!list.children.length) add(list, 'li', 'Ohjelmatietoja ei saatavilla.');
}

// 3. Sää: luetaan current_weather-olion eri ominaisuuksia.
function showWeather(data) {
  const w = data.current_weather;
  if (!w || typeof w !== 'object') { add(content, 'p', 'Ajankohtaista säätietoa ei palautunut.', 'note'); return; }
  const units = data.current_weather_units || {};
  const codes = {0:'Selkeää',1:'Enimmäkseen selkeää',2:'Puolipilvistä',3:'Pilvistä',45:'Sumua',48:'Huurresumua',51:'Heikkoa tihkusadetta',53:'Tihkusadetta',55:'Voimakasta tihkusadetta',56:'Jäätävää tihkusadetta',57:'Jäätävää tihkusadetta',61:'Heikkoa sadetta',63:'Sadetta',65:'Voimakasta sadetta',66:'Jäätävää sadetta',67:'Jäätävää sadetta',71:'Heikkoa lumisadetta',73:'Lumisadetta',75:'Voimakasta lumisadetta',77:'Lumijyväsiä',80:'Sadekuuroja',81:'Sadekuuroja',82:'Voimakkaita sadekuuroja',85:'Lumikuuroja',86:'Voimakkaita lumikuuroja',95:'Ukkosta',96:'Ukkosta ja rakeita',99:'Voimakasta ukkosta ja rakeita'};
  // WMO-sääkoodi on luku; siitä muodostetaan kuvaava teksti ja koristeellinen kuvake.
  const box = card(content, codes[w.weathercode] || 'Säätila ei tiedossa');
  const code = w.weathercode;
  const symbol = code === 0 || code === 1 ? (w.is_day === 0 ? '☾' : '☀') : code === 2 ? '⛅' : code === 3 ? '☁' : [45,48].includes(code) ? '≋' : [71,73,75,77,85,86].includes(code) ? '❄' : code >= 95 ? 'ϟ' : code >= 51 && code <= 82 ? '☂' : '–';
  const icon = element('span', symbol, 'weather-icon');
  icon.setAttribute('aria-hidden','true');
  box.querySelector('h2').prepend(icon);
  const directions = ['Pohjoinen','Koillinen','Itä','Kaakko','Etelä','Lounas','Länsi','Luode'];
  const direction = Number.isFinite(w.winddirection) ? directions[Math.round(((w.winddirection % 360 + 360) % 360) / 45) % 8] + ' (' + w.winddirection + '°)' : 'Ei tietoa';
  add(box, 'p', 'Säädatan aika: ' + (typeof w.time === 'string' ? w.time.replace('T', ' ') + ' (Suomen aikaa)' : 'Ei tietoa'), 'meta');
  const format = (v, unit) => v == null ? 'Ei tietoa' : v.toLocaleString('fi-FI') + ' ' + unit;
  metrics(box, [['Lämpötila',format(w.temperature,units.temperature || '°C')],['Tuulen nopeus',format(w.windspeed,units.windspeed || 'km/h')],['Tuulen suunta',direction],['Vuorokaudenaika', w.is_day === 1 ? 'Päivä' : w.is_day === 0 ? 'Yö' : 'Ei tietoa']]);
  add(box, 'p', 'Säätieto on Open-Meteon mallipohjainen nykyisen sään arvio.', 'meta');
}

// 4. Tapahtumat: data-taulukon sisällä on monikielisiä olioita ja hintataulukoita.
function showEvents(data) {
  const grid = add(content,'div',null,'grid');
  const count = add(content,'p',null,'meta');
  let shown = 0;
  const seen = new Set();
  // Rajapinta jakaa tapahtumat sivuihin. meta.next sisältää seuraavan sivun osoitteen.
  function appendEvents(result) {
    for (const event of items(result.data)) {
      if (event.id && seen.has(event.id)) continue;
      if (event.id) seen.add(event.id);
      shown++;
      const box = add(grid,'article',null,'card event-card');
      const name = localText(event.name) || 'Nimetön tapahtuma';
      const photo = items(event.images).find(item => item.url);
      if (photo) {
        const img = image(box,photo.url,localText(photo.alt_text) || 'Tapahtumakuva: ' + name);
        if (img) { img.loading = 'lazy'; img.className = 'event-image'; }
        if (photo.photographer_name) add(box,'p','Kuva: ' + photo.photographer_name,'meta');
        if (photo.license) add(box,'p','Kuvan lisenssi: ' + (localText(photo.license) || 'Katso lähde'),'meta');
      }
      add(box,'p',dateTime(event.start_time), 'event-date');
      add(box,'h2',name);
      if (event.event_status === 'EventCancelled') add(box,'p','Peruttu','note');
      if (event.event_status === 'EventPostponed') add(box,'p','Siirretty','note');
      if (event.end_time) add(box,'p','Päättyy: ' + dateTime(event.end_time),'meta');
      add(box,'p','Paikka: Malmitalo' + (localText(event.location_extra_info) ? ' · ' + localText(event.location_extra_info) : ''),'meta');
      const description = localText(event.short_description);
      if (description) add(box,'p',description);
      const prices = items(event.offers).map(offer => offer.is_free === true ? 'Maksuton' : localText(offer.price) || (offer.is_free === false ? 'Maksullinen – hintaa ei ilmoitettu' : 'Hintaa ei ilmoitettu'));
      add(box,'p','Hinta: ' + (prices.length ? [...new Set(prices)].join(' / ') : 'Ei hintatietoa'),'event-price');
      const url = localText(event.info_url) || localText(event.offers?.[0]?.info_url) || event['@id'];
      if (url) link(add(box,'p',null,'event-link'),'Lisätiedot: ' + name,url);
    }
    count.textContent = shown ? `Näytetään ${shown} tapahtumaa (hakutuloksia yhteensä ${result.meta?.count ?? shown}).` : 'Tulevia tapahtumia ei löytynyt.';
  }
  appendEvents(data);
  let next = data.meta?.next;
  const controls = add(content,'div',null,'more-controls');
  const more = add(controls,'button','Näytä lisää tapahtumia');
  more.type = 'button';
  more.hidden = !next;
  const message = add(controls,'p',null,'meta');
  message.setAttribute('role','status');
  more.addEventListener('click',async () => {
    more.disabled = true;
    message.textContent = 'Ladataan lisää…';
    try {
      const url = new URL(next,source.href);
      if (url.hostname !== 'api.hel.fi') throw new Error('Tuntematon tietolähde');
      url.protocol = 'https:';
      const result = await getJSON(url.href);
      appendEvents(result);
      next = result.meta?.next;
      more.hidden = !next;
      message.textContent = next ? 'Lisää tapahtumia ladattu.' : 'Kaikki tapahtumat on näytetty.';
    } catch { message.textContent = 'Lisää tapahtumia ei saatu haettua. Yritä uudelleen.'; }
    finally { more.disabled = false; }
  });
}

// 5. Kamera: jokaiselle JSON-vastauksen preset-tunnukselle rakennetaan kuvan URL.
async function showCameras(data) {
  // Aseman metatiedot voivat sisältää kuvakulmien nimet. Jos niitä ei saada,
  // varsinaiset kamerakuvat näytetään silti tunnuksen ja numeron avulla.
  let names = {};
  try {
    const metadata = await getJSON('https://tie.digitraffic.fi/api/weathercam/v1/stations/C01513', 5000);
    for (const preset of items(metadata.properties?.presets || metadata.presets)) {
      names[preset.id] = localText(preset.presentationName) || localText(preset.name);
    }
  } catch { /* Nimet ovat lisätietoa; kuvat eivät riipu niistä. */ }
  const grid = add(content,'div',null,'grid');
  const presets = items(data.presets).filter(preset => typeof preset.id === 'string' && preset.id);
  if (!presets.length) { add(content,'p','Kamerakuvia ei löytynyt.','note'); return; }
  for (const [index, preset] of presets.entries()) {
    const figure = add(grid,'figure',null,'card camera');
    const url = 'https://weathercam.digitraffic.fi/' + encodeURIComponent(preset.id) + '.jpg';
    const name = names[preset.id] || 'Kuvakulma ' + (index + 1);
    // Päivitystunniste estää selainta näyttämästä vanhaa välimuistikuvaa.
    const freshUrl = url + '?v=' + Date.now();
    image(figure,freshUrl,'Pakilan kelikamerakuva: ' + name + ' (' + preset.id + ')');
    const caption = add(figure,'figcaption');
    add(caption,'h2','Pakila · ' + name);
    add(caption,'p','Kuvausaika: ' + dateTime(preset.measuredTime),'meta');
    add(caption,'p','Kuvan ikä haettaessa: ' + imageAge(preset.measuredTime),'meta');
    add(caption,'p','Kameratunnus: ' + preset.id,'meta');
    link(caption,'Avaa kamerakuva',freshUrl);
  }
  add(content,'p','Asema: ' + available(data.id) + ' · Tiedot päivitetty ' + dateTime(data.dataUpdatedTime),'meta');
  add(content,'p','Sivu päivittää kuvat automaattisesti 10 minuutin välein, kun välilehti on näkyvissä.','meta');
}

// 6. Junat: kaksi sisäkkäistä for-silmukkaa. Etsitään Helsingin lähtö ja
// sen jälkeen Keravan kaupallinen saapuminen samasta junasta.
function selectTrains(data, now = Date.now()) {
  const matches = [];
  for (let i = 0; i < data.length; i++) {
    const train = data[i];
    if (!train) continue;
    // Tavarajunat ja perutut junat eivät kuulu matkustajan hakutuloksiin.
    if (train.cancelled || !['Commuter','Long-distance'].includes(train.trainCategory)) continue;
    const rows = items(train.timeTableRows);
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
let trainFilter = 'all';
// Asemien nimet haetaan erillisestä metatiedosta. Jos haku ei onnistu,
// määränpään asemakoodi näytetään sellaisenaan ja aikataulut toimivat silti.
let stationNames = null;
async function showTrains(data) {
  if (!Array.isArray(data)) { add(content,'p','Junalistaa ei palautunut.','note'); return; }
  const matches = selectTrains(data);
  if (matches.length && !stationNames) {
    try {
      const metadata = await getJSON('https://rata.digitraffic.fi/api/v1/metadata/stations', 5000);
      if (Array.isArray(metadata)) {
        stationNames = {};
        for (const station of items(metadata)) {
          if (station.stationShortCode && station.stationName) stationNames[station.stationShortCode] = station.stationName;
        }
      }
    } catch { /* Asemakoodi riittää, jos lisätietoa ei saada. */ }
  }
  const filterBox = add(content,'div',null,'filter-box');
  const label = add(filterBox,'label','Junatyyppi');
  label.htmlFor = 'train-filter';
  const filter = add(filterBox,'select');
  filter.id = 'train-filter';
  for (const [value,name] of [['all','Kaikki matkustajajunat'],['Commuter','Lähijunat'],['Long-distance','Kaukojunat']]) {
    const option = add(filter,'option',name); option.value = value;
  }
  filter.value = trainFilter;
  const results = add(content,'div');
  function renderTable() {
  results.replaceChildren();
  const trains = matches.filter(item => trainFilter === 'all' || item.train.trainCategory === trainFilter).slice(0,20);
  if (!trains.length) { add(results,'p','Valittuja Keravalla pysähtyviä junia ei löytynyt.','note'); return; }
  const box = card(results,'Seuraavat lähdöt');
  add(box,'p','Näytetään enintään 20 junaa. Arvioitu aika näytetään, jos rajapinta tarjoaa sen. Määränpää on junan reitin viimeinen asema. Tiedot päivittyvät minuutin välein näkyvällä välilehdellä.','meta');
  const scroll = add(box,'div',null,'table-scroll');
  scroll.tabIndex = 0;
  scroll.setAttribute('role','region');
  scroll.setAttribute('aria-label','Juna-aikataulu, tarvittaessa vieritä sivusuunnassa');
  const table = add(scroll,'table');
  const thead = add(table,'thead');
  const header = add(thead,'tr');
  for (const name of ['Juna','Junatyyppi','Määränpää','Lähtö Helsinki','Saapuu Kerava','Raide (HKI)','Aikataulutilanne']) add(header,'th',name).scope = 'col';
  const body = add(table,'tbody');
  for (const item of trains) {
    const {train, departure, arrival} = item;
    const row = add(body,'tr');
    const name = train.commuterLineID || [train.trainType,train.trainNumber].filter(v => v != null).join(' ') || 'Ei tietoa';
    const rows = items(train.timeTableRows);
    const destination = rows[rows.length - 1]?.stationShortCode;
    const destinationName = stationNames?.[destination] || destination || 'Ei tietoa';
    const delay = departure.differenceInMinutes;
    const state = delay == null ? 'Ei aika-arviota' : delay > 0 ? '+' + delay + ' min' : delay < 0 ? delay + ' min' : 'Aikataulussa';
    add(row,'td',name);
    add(row,'td',train.trainCategory === 'Commuter' ? 'Lähijuna' : 'Kaukojuna');
    add(row,'td',destinationName);
    for (const timeRow of [departure, arrival]) {
      const cell = add(row,'td',dateTime(timeRow.scheduledTime));
      if (timeRow.liveEstimateTime) add(cell,'div','Arvio: ' + dateTime(timeRow.liveEstimateTime),'meta');
    }
    add(row,'td',departure.commercialTrack || '–');
    add(row,'td',state);
  }
  add(box,'p','Tarkista mahdolliset liikennemuutokset ennen matkaa.','meta');
  }
  filter.addEventListener('change', () => { trainFilter = filter.value; renderTable(); });
  renderTable();
}

const renderers = [showCourse,showParty,showWeather,showEvents,showCameras,showTrains];
async function load() {
  refresh.disabled = true;
  content.setAttribute('aria-busy','true');
  statusText.textContent = 'Ladataan tietoja…';
  // Säilytetään aiemmin haettu sisältö, jos seuraava verkkohaku epäonnistuu.
  let received = false;
  try {
    const data = await getJSON(source.href);
    if (!data || typeof data !== 'object') throw new Error('Virheellinen JSON');
    received = true;
    content.replaceChildren();
    await renderers[page](data);
    statusText.textContent = 'Tiedot haettu ' + clock(new Date().toISOString()) + ' (Suomen aikaa)';
  } catch (error) {
    const keepPrevious = !received && content.children.length > 0 && !content.querySelector('.error');
    if (!keepPrevious) content.replaceChildren();
    let reason = 'Tarkista verkkoyhteys. Rajapinta saattaa olla tilapäisesti poissa käytöstä.';
    if (error.name === 'TimeoutError') reason = 'Tietolähde ei vastannut ajoissa.';
    else if (error.message.startsWith('HTTP ')) reason = 'Tietolähde palautti virheen (' + error.message + ').';
    else if (error.message === 'Virheellinen JSON') reason = 'Tietolähteen vastaus ei ollut kelvollista JSON-dataa.';
    if (location.protocol === 'file:' && page === 1) reason = 'Avaa sivusto Live Serverillä tai GitHub Pagesissa, jotta paikallinen JSON voidaan hakea.';
    if (!keepPrevious) add(content,'p','Tietoja ei saatu ladattua. ' + reason + ' Yritä uudelleen Päivitä tiedot -painikkeella.','error');
    statusText.textContent = keepPrevious ? 'Päivitys epäonnistui – näytetään aiemmin haetut tiedot. ' + reason : 'Tietojen haku epäonnistui.';
    console.error(error);
  } finally {
    refresh.disabled = false;
    content.setAttribute('aria-busy','false');
  }
}
refresh.addEventListener('click',load);
load();
// Automaattinen päivitys vain näkyvällä välilehdellä. Ei keskeytetä junasuodattimen käyttöä.
if (page === 4 || page === 5) setInterval(() => {
  if (!document.hidden && !refresh.disabled && !content.contains(document.activeElement)) load();
}, page === 4 ? 10 * 60 * 1000 : 60 * 1000);
