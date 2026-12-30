'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = n => Math.round(n).toLocaleString('en-KE');
const money = n => 'KES ' + number(n);
const bounded = (n, fallback, min = 0, max = 10000000) => Number.isFinite(Number(n)) ? Math.min(max, Math.max(min, Number(n))) : fallback;
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const oldState = read('watamu-trip-v1');
const savedState = read('birthday-gateway-v2');
const saved = savedState && typeof savedState === 'object' ? savedState : oldState || {};
const validDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d + 'T00:00:00+03:00')) && new Date(d).toISOString().slice(0, 10) === d;
const state = {
  birthday: validDate(saved.birthday) ? saved.birthday : '2027-03-31',
  hotel: Object.hasOwn(hotels, saved.hotel) ? saved.hotel : 'butah',
  costs: Object.fromEntries(defaults.map(x => [x.key, bounded(saved.costs?.[x.key], x.value, 0, 1000000)])),
  bookings: bookings.map((_, i) => saved.bookings?.[i] === true),
  kit: kit.map((_, i) => saved.kit?.[i] === true),
  savings: bounded(saved.savings, 0),
  goal: bounded(saved.goal, 100000, 1),
  location: ['watamu', 'nairobi', 'mombasa'].includes(saved.location) ? saved.location : 'watamu',
  scene: ['morning','noon','dusk','night','rain'].includes(saved.scene) ? saved.scene : 'auto',
  splash: saved.splash !== false,
  reduceMotion: saved.reduceMotion === true
};
function persist() {
  try { localStorage.setItem('birthday-gateway-v2', JSON.stringify(state)); return true; }
  catch { toast('Couldn’t save. Browser storage is unavailable.'); return false; }
}
let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3500);
}
const motionMedia = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reduced = () => motionMedia.matches || state.reduceMotion;
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const timeFormat = new Intl.DateTimeFormat('en-KE', {timeZone:'Africa/Nairobi',hour:'2-digit',minute:'2-digit',hour12:true});
const place = () => state.location[0].toUpperCase() + state.location.slice(1);

// A split flap keeps the previous bottom and next top visible during each turn.
function flip(unit, value) {
  const tile = $('count-' + unit);
  const next = String(value).padStart(2, '0');
  const old = tile.dataset.value;
  if (old === next) return;
  tile.dataset.value = next;
  tile.classList.toggle('long', next.length === 3);
  tile.classList.toggle('longer', next.length > 3);
  tile.innerHTML = `<span>${next}</span>`;
  if (!old || reduced() || !tile.animate) return;
  const top = 'inset(0 0 50% 0)', bottom = 'inset(50% 0 0 0)';
  function leaf(text, clip, start, end, delay) {
    const page = document.createElement('span');
    page.className = 'leaf';
    page.textContent = text;
    page.setAttribute('aria-hidden','true');
    page.style.clipPath = clip;
    tile.append(page);
    const move = page.animate([start, end], {duration:215,delay,fill:'backwards',easing:delay?'ease-out':'ease-in'});
    move.onfinish = () => page.remove();
  }
  leaf(old, bottom, {}, {}, 215);
  leaf(old, top, {transform:'rotateX(0)'}, {transform:'rotateX(-90deg)',filter:'brightness(.4)'}, 0);
  leaf(next, bottom, {transform:'rotateX(90deg)',filter:'brightness(.4)'}, {transform:'rotateX(0)'}, 215);
}

let target, lastSecond, lastMinute, clockTimer;
function setBirthday() {
  target = Date.parse(state.birthday + 'T00:00:00+03:00');
  $('header-date').textContent = new Date(target).toLocaleDateString('en-GB', {timeZone:'Africa/Nairobi',day:'numeric',month:'long',year:'numeric'});
  lastSecond = lastMinute = null;
  startClock();
}
function startClock() {
  clearTimeout(clockTimer);
  tick();
}
function tick() {
  if (document.hidden) return;
  const now = Date.now();
  const left = Math.max(0, target - now);
  const seconds = Math.ceil(left / 1000);
  const justReached = !left && !$('countdown').classList.contains('done');
  if (seconds !== lastSecond || justReached) {
    const values = [Math.floor(seconds/86400), Math.floor(seconds/3600)%24, Math.floor(seconds/60)%60, seconds%60];
    ['days','hours','minutes','seconds'].forEach((unit, i) => flip(unit,values[i]));
    if (lastSecond === null || !left) {
      $('countdown-title').classList.toggle('celebrating', !left);
      $('countdown-title').innerHTML = left ? 'Chapter <em>26</em>' : 'Happy <em>birthday!</em>';
    }
    lastSecond = seconds;
  }
  if (lastMinute !== Math.floor(now/60000) || justReached) {
    $('countdown').classList.toggle('done',!left);
    $('now').textContent = timeFormat.format(now).toUpperCase();
    $('countdown-accessible').textContent = left ? `${Math.floor(seconds/86400)} days, ${Math.floor(seconds/3600)%24} hours and ${Math.floor(seconds/60)%60} minutes until your birthday.` : 'Happy birthday!';
    lastMinute = Math.floor(now/60000);
    renderScene();
  }
  clockTimer = setTimeout(tick, (left ? 1000 - now%1000 : 60000 - now%60000) + 5);
}

function renderSavings() {
  renderFunding();
  const percent = Math.min(100, 100 * state.savings / state.goal);
  const value = number(state.savings);
  $('saved-amount').textContent = value;
  $('saved-amount').parentNode.className = 'amount' + (value.length>8?' wider':value.length>6?' wide':value.length>3?' medium':'');
  $('savings-goal').textContent = number(state.goal);
  $('savings-percent').textContent = Math.floor(percent) + '%';
  $('fund-total').textContent = money(state.savings);
  $('fund-percent').textContent = $('savings-percent').textContent;
  $('fund-fill').style.width = percent + '%';
  $('savings-toggle').setAttribute('aria-label', 'Savings · ' + money(state.savings) + ' of ' + money(state.goal));
  $('savings-fill').style.width = percent + '%';
  $('savings-progress').setAttribute('aria-valuenow', Math.floor(percent));
  $('savings-progress').setAttribute('aria-valuetext', `${money(state.savings)} saved of ${money(state.goal)}`);
  $('savings-remaining').textContent = state.savings >= state.goal ? 'Goal reached!' : money(state.goal - state.savings) + ' left';
}
const amountInput = $('savings-input');
amountInput.value = number(state.savings);
amountInput.addEventListener('focus', () => amountInput.select());
amountInput.addEventListener('input', () => {
  const digits = amountInput.value.replace(/,/g,'');
  const valid = /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(amountInput.value) && +digits <= 10000000;
  amountInput.setCustomValidity(valid || !amountInput.value ? '' : 'Enter a whole amount between 0 and 10,000,000.');
});
amountInput.addEventListener('blur', () => {
  if (amountInput.validity.valid) amountInput.value = number(+amountInput.value.replace(/,/g,''));
});
let savedButtonTimer;
$('savings-form').onsubmit = e => {
  e.preventDefault();
  state.savings = +amountInput.value.replace(/,/g,'');
  amountInput.value = number(state.savings);
  renderSavings();
  if (persist()) {
    $('save-savings').textContent = 'Saved';
    clearTimeout(savedButtonTimer);
    savedButtonTimer = setTimeout(() => $('save-savings').textContent = 'Save',1600);
  }
  if (!reduced()) {
    $('pig').dispatchEvent(new Event('deposit'));
    window.gsap?.fromTo('#saved-amount',{y:6,opacity:.35},{y:0,opacity:1,duration:.38,clearProps:'transform,opacity'});
  }
};

// A property estimate is separate from a manually entered accommodation allowance.
const stays = {
  butah: {site:'https://www.butahgardens.com/', detail:'Pool and sun loungers at Butah Gardens'},
  lily: {site:'https://www.booking.com/hotel/ke/aquarius-amp-lily-palm-beach-resort-watamu2.html', detail:'Pool and gardens at Lily Palm Resort'}
};
function renderStay() {
  const key = state.hotel, stay = stays[key];
  const [hotel,town] = hotels[key].name.split(', ');
  $('hotel-photo').src = 'assets/stays/'+key+'.webp';
  $('hotel-photo').alt = stay.detail;
  $('hotel-link').href = stay.site;
  $('hotel-link').textContent = hotel;
  $('hotel-link').title = 'View ' + hotel;
  $('hotel-place').textContent = town + ', Kenya';
  $('hotel-estimate').textContent = money(hotels[key].price) + ' est.';
  document.querySelectorAll('[data-hotel]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hotel===key));
}
function openStayPicker(open) {
  if (open && !$('hotel-options').children.length) {
    $('hotel-options').innerHTML = Object.entries(hotels).map(([k,h]) =>
      `<button data-hotel="${k}" aria-pressed="${state.hotel===k}"><img src="assets/stays/${k}.webp" alt=""><span>${esc(h.name)}<small>${money(h.price)} · 3 nights</small></span>${icon('check')}</button>`
    ).join('');
  }
  $('hotel-picker').hidden=!open;
  $('hotel-toggle').setAttribute('aria-expanded',open);
  document.querySelector('.stay-actions').inert=open;
  document.querySelector('.stay-info').inert=open;
  (open ? document.querySelector('#hotel-options [aria-pressed=true]') : $('hotel-toggle')).focus({preventScroll:true});
}
$('hotel-toggle').onclick=()=>openStayPicker(true);
document.querySelector('.close-picker').onclick=()=>openStayPicker(false);
function selectStay(e) {
  const hotel=e.target.closest('[data-hotel]')?.dataset.hotel;
  if (!hotel) return;
  state.hotel=hotel;
  document.querySelector('[data-cost="hotel"]').value = state.costs.hotel = hotels[hotel].price;
  persist(); renderStay(); updateTotal(); updateRoutes();
  if (!$('hotel-picker').hidden) openStayPicker(false);
}
$('hotel-options').onclick=selectStay;

const spending = [
  ['Accommodation','Stay','#fe7d50'],
  ['Transport','Transport','#987cef'],
  ['Birthday dinner','Dhow dinner','#f7bd47'],
  ['Excursions','Excursions','#55a9dc'],
  ['Extras','Meals & extras','#55b497']
];
function renderFunding() {
  const left=totalCost()-state.savings;
  $('saved-for-trip').textContent=money(state.savings)+' saved';
  $('to-fund').textContent=left>0?money(left)+' left':'Fully funded';
}
function renderAllocation(total) {
  const ring=$('segments');
  $('planned-total').textContent=number(total);
  $('planned-total').classList.toggle('long', total>=1000000);
  let start=0;
  const arcs=[],rows=[];
  for (const [group,title,color] of spending) {
    const items=defaults.filter(x=>x.group===group);
    const subtotal=items.reduce((v,item)=>v+state.costs[item.key],0);
    const fraction=total ? subtotal/total*100 : 0;
    const gap=fraction===100 ? 0 : Math.min(fraction*.12,.82);
    if (fraction) {
      arcs.push(`<circle cx="60" cy="60" r="51" pathLength="100" stroke="${color}" stroke-dasharray="${fraction-gap} 100" stroke-dashoffset="${-start}" />`);
    }
    start+=fraction;
    rows.push(`<button data-category="${items[0].key}" title="Edit ${title.toLowerCase()}"><i style="background:${color}"></i>${title}<strong>${number(subtotal)}</strong></button>`);
  }
  ring.innerHTML = arcs.join('') || '<circle cx="60" cy="60" r="51" stroke="#ddd6c8"/>';
  $('breakdown').innerHTML=rows.join('');
  renderFunding();
}

function totalCost() { return defaults.reduce((sum,x) => sum + state.costs[x.key],0); }
function updateTotal() {
  const cost = totalCost(), diff = state.goal - cost;
  $('budget-total').textContent = money(cost);
  renderAllocation(cost);
  $('budget-remaining').textContent = diff === 0 ? 'Matches your savings goal' : money(Math.abs(diff)) + (diff>0?' under':' over') + ' your savings goal';
}
$('cost-fields').innerHTML = defaults.map(x => `<label class="budget-row">${esc(x.label)}<input data-cost="${x.key}" type="number" min="0" max="1000000" step="1" required inputmode="numeric" aria-label="${esc(x.label)} in KES" value="${state.costs[x.key]}"></label>`).join('') +
  '<h3>Hotel options</h3>' + Object.entries(hotels).map(([k,h]) => `<button class="hotel" data-hotel="${k}" aria-pressed="${state.hotel===k}">${esc(h.name)} · ${money(h.price)}</button>`).join('');
$('cost-fields').oninput = ({target:field}) => {
  if (!field.validity.valid) return;
  state.costs[field.dataset.cost] = +field.value;
  persist(); updateTotal();
};
$('cost-fields').addEventListener('change', ({target:field}) => {
  if (!field.validity.valid) { field.value = state.costs[field.dataset.cost]; toast('Enter a whole cost from 0 to 1,000,000.'); }
});
$('cost-fields').onclick = selectStay;
renderStay();

// Every stop is on the board. Keep the original provider notes one click away.
const agenda = [
  ['Birthday toast', 'Ride to Nairobi SGR', 'Security & boarding', 'Train to Mombasa', 'Rest on the train'],
  ['Arrive in Mombasa', 'Collect the car', 'Drive to Kilifi', 'Kilifi breakfast', 'Drive to Watamu', 'Drop bags at hotel', 'Lunch', 'Hotel check-in', 'Swim at Garoda', 'Dinner at the hotel'],
  ['Hotel breakfast', 'Meet boat crew', 'Glass-bottom boat', 'Snorkel the reef', 'Back to shore', 'Seafood lunch', 'Rest & change', 'Arrive at LichtHaus', 'Boat to Musafir', 'Sunset & cocktails', 'Dhow dinner', 'Return boat & taxi', 'Back to the hotel'],
  ['Breakfast', 'Tour Gede Ruins', 'Photos at Gede', 'Lunch', 'Drive to Marafa', 'Hell’s Kitchen', 'Guided canyon walk', 'Golden hour photos', 'Drive to Watamu', 'Dinner at the hotel'],
  ['Breakfast', 'Last beach photos', 'Check out', 'Drive to Mombasa', 'Return car & lunch', 'SGR security', 'Train to Nairobi', 'Arrive in Nairobi']
];
const headings = ['Birthday night','Coastal drive','Marine & dhow','Gede & Marafa','Homeward'];
const dayIcons = ['cake','car','sail','camera','train'];
function timeLabel(value) {
  const m = value.match(/^(\d+)\.(\d+) (am|pm)$/);
  if (!m) return value === 'Overnight' ? 'Night' : 'Early';
  return String((Number(m[1])%12) + (m[3]==='pm'?12:0)).padStart(2,'0')+':'+m[2];
}
function updateRoutes() {
  days.forEach((d,i) => {
    const stops = d.route.map(x => (x === 'HOTEL' ? hotels[state.hotel].name : x) + ', Kenya');
    const params = new URLSearchParams({api:'1', origin:stops[0],destination:stops.at(-1), travelmode:d.mode==='rail'?'transit':'driving'});
    if (stops.length > 2) params.set('waypoints', stops.slice(1,-1).join('|'));
    $('map-'+i).href = 'https://www.google.com/maps/dir/?' + params;
    $('route-'+i).textContent = state.hotel==='butah'||!i ? d.rstats : 'Driving time varies with hotel';
    $('stay-'+i).textContent = hotels[state.hotel].name;
  });
}
function renderBoard() {
  $('board').innerHTML = days.map((day,i) => {
    const [date,month] = day.date.split(' ');
    const events = day.events.map(([time,detail],j) =>
      `<li><details class="stop"><summary><time aria-label="${esc(time)}">${timeLabel(time)}</time><span>${esc(agenda[i][j])}</span></summary><p>${esc(detail)}</p></details></li>`
    ).join('');
    return `<article id="day-${i}" class="day" aria-labelledby="title-${i}">
      <header class="day-head">
        <button class="grip" title="Drag day to move, or use arrow keys" aria-label="Move ${day.weekday} with the arrow keys">${icon('grip')}</button>
        <div class="day-date"><strong>${date}</strong> <em>${month[0]+month.slice(1).toLowerCase()}</em><span>${day.weekday}</span></div>
        <h2 id="title-${i}">${icon(dayIcons[i])}${headings[i]}</h2>
      </header>
      <ol id="stops-${i}">${events}</ol>
      <nav class="event-pages" aria-label="${day.weekday} schedule pages">
        <button data-page-step="-1" aria-label="Earlier stops on ${day.weekday}">${icon('chevron')}</button>
        <span id="page-${i}" aria-live="polite"></span>
        <button data-page-step="1" aria-label="Later stops on ${day.weekday}">${icon('chevron')}</button>
      </nav>
      <div class="day-foot">
        <a id="map-${i}" target="_blank" rel="noopener" aria-label="View ${day.weekday} route in Maps">${icon('map')} Route</a>
        <button aria-controls="notes-${i}" aria-expanded="false">Notes ${icon('chevron')}</button>
      </div>
      <div class="notes" id="notes-${i}" hidden><h3>${esc(day.rtitle)}</h3><p id="route-${i}"></p>
        <p>${esc(day.note)}</p><p id="stay-${i}"></p><h3>Shot list</h3><p>${esc(day.shots)}</p>
      </div>
    </article>`;
  }).join('');
  const pageSize=3;
  function showStops(card, page) {
    const stops=[...card.querySelectorAll('ol > li')];
    const pages=Math.ceil(stops.length/pageSize);
    card.dataset.page=Math.max(0,Math.min(pages-1,page));
    const current=Number(card.dataset.page);
    stops.forEach((stop,n)=>{stop.hidden=Math.floor(n/pageSize)!==current;stop.querySelector('details').open=false;});
    card.querySelector('.event-pages span').textContent=(current+1)+' / '+pages;
    card.querySelector('[data-page-step="-1"]').disabled=current===0;
    card.querySelector('[data-page-step="1"]').disabled=current===pages-1;
  }
  document.querySelectorAll('.day').forEach(card=>{
    showStops(card,0);
    card.querySelectorAll('[data-page-step]').forEach(button=>button.onclick=()=>showStops(card,Number(card.dataset.page)+Number(button.dataset.pageStep)));
    card.querySelector('.day-foot button').onclick=()=>{
      const notes=card.querySelector('.notes'),open=notes.hidden;
      notes.hidden=!open;
      card.classList.toggle('show-notes',open);
      card.querySelector('.day-foot button').setAttribute('aria-expanded',open);
      if(open)notes.scrollTop=0;
    };
    card.querySelectorAll('details').forEach(detail=>detail.addEventListener('toggle',()=>{
      if(detail.open)card.querySelectorAll('details').forEach(other=>{if(other!==detail)other.open=false;});
    }));
  });
  $('day-tabs').innerHTML=days.map((d,i)=>`<button data-view-day="${i}" aria-pressed="${i===0}"><small>${d.weekday.slice(0,3)}</small>${d.date.toLowerCase()}</button>`).join('');
  function viewDay(index) {
    document.querySelectorAll('.day').forEach((card,i)=>card.classList.toggle('selected-day',i===index));
    document.querySelectorAll('[data-view-day]').forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.viewDay)===index));
  }
  $('day-tabs').onclick=e=>{const button=e.target.closest('button');if(button)viewDay(Number(button.dataset.viewDay));};
  viewDay(0);
  updateRoutes();
}
$('copy-plan').onclick = copyPlan;

let checkTab = 'bookings';
function renderCount() {
  const list = state[checkTab];
  $('all-count').textContent = (state.bookings.filter(Boolean).length + state.kit.filter(Boolean).length) + '/' + (bookings.length + kit.length);
  $('check-count').textContent = list.filter(Boolean).length + '/' + list.length;
}
function renderChecklist() {
  renderCount();
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === checkTab));
  $('tasks').innerHTML = (checkTab === 'bookings'? bookings : kit).map(([name,note],i) =>
    `<div class="task"><label><input type="checkbox" data-check="${i}" ${state[checkTab][i]?'checked':''}>${icon('check')}<span>${esc(name)}</span></label><button aria-expanded="false" aria-label="${esc(name)} details" aria-controls="note-${i}">${icon('chevron')}</button><p id="note-${i}" hidden>${esc(note)}</p></div>`
  ).join('');
  $('tasks').scrollTop = 0;
}
$('check-tabs').onclick = e => {
  if (!e.target.dataset.tab) return;
  checkTab = e.target.dataset.tab;
  renderChecklist();
};
$('tasks').onchange = ({target}) => {
  state[checkTab][target.dataset.check] = target.checked;
  persist(); renderCount();
};
$('tasks').onclick = e => {
  const button = e.target.closest('button');
  if (!button) return;
  const note = $(button.getAttribute('aria-controls'));
  note.hidden = !note.hidden;
  button.setAttribute('aria-expanded', !note.hidden);
  if (!note.hidden) note.scrollIntoView({block:'nearest'});
};

function weatherPlaceholder(message) {
  $('temperature').textContent = '';
  $('weather-summary').textContent = place();
  $('weather-icon').querySelector('use').setAttribute('href','#i-cloud');
  $('weather-description').textContent = place() + ' weather';
  $('weather-status').textContent = $('weather-updated').textContent = message;
}
$('weather-toggle').onclick = () => {
  const details = $('weather-details');
  details.hidden = !details.hidden;
  $('weather-toggle').setAttribute('aria-expanded', !details.hidden);
  if (!details.hidden && !weatherData) refreshWeather();
};
async function copyPlan() {
  const text = 'CHAPTER 26 · WATAMU\n31 March to 4 April 2027 | 2 adults\nStay: '+hotels[state.hotel].name+'\n\n'+days.map(d=>d.weekday+' '+d.date+' · '+d.name+'\n'+d.events.map(x=>x.join(' | ')).join('\n')).join('\n\n')+'\n\n'+defaults.map(x=>x.label+': '+money(state.costs[x.key])).join('\n')+'\nTotal: '+money(totalCost())+'\nTimes and costs are estimates. Confirm with providers.';
  try { await navigator.clipboard.writeText(text); toast('Itinerary copied'); }
  catch { toast('Clipboard unavailable. Use your browser’s copy command.'); }
}

// Current model conditions, with honest freshness and offline states.
const locations = {watamu:{lat:-3.354,lng:40.022},nairobi:{lat:-1.2864,lng:36.8172},mombasa:{lat:-4.0435,lng:39.6682}};
let weatherController, weatherRequest = 0, weatherData = null, watamuWeather = null;
function validWeather(w) {
  return w && ['temperature_2m','apparent_temperature','relative_humidity_2m','wind_speed_10m','weather_code','time'].every(k => typeof w[k] === 'number' && Number.isFinite(w[k])) && w.temperature_2m > -100 && w.temperature_2m < 70 && w.relative_humidity_2m >= 0 && w.relative_humidity_2m <= 100 && w.wind_speed_10m >= 0;
}
function weatherDescription(code) {
  if (code === 0) return 'Clear';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorms';
}
function paintWeather(w, offline = false) {
  const stale = Date.now()/1000 - w.time > 7200;
  $('weather-summary').textContent = place() + ' · ' + weatherDescription(w.weather_code);
  $('temperature').textContent = Math.round(w.temperature_2m) + '°C';
  $('weather-description').textContent = (state.location==='watamu'?'':place()+' · ') + (offline ? 'Cached · ' : stale ? 'Earlier · ' : '') + weatherDescription(w.weather_code);
  $('weather-status').textContent = offline?'OFFLINE · CACHED':stale?'STALE DATA':'UPDATED';
  $('weather-updated').textContent = (offline?'SAVED':'AS OF') + ' ' + new Date(w.time*1000).toLocaleTimeString('en-GB',{timeZone:'Africa/Nairobi',hour:'2-digit',minute:'2-digit'}) + ' EAT';
  $('weather-updated').title = new Date(w.time*1000).toLocaleString('en-GB',{timeZone:'Africa/Nairobi'}) + ' EAT · current model conditions; refreshes every 10 minutes';
  $('weather-icon').querySelector('use').setAttribute('href',w.weather_code<=1?(w.is_day===0?'#i-moon':'#i-sun'):w.weather_code<=48?'#i-cloud':'#i-rain');
}
const scenes = {auto:'Auto', morning:'Morning', noon:'Noon', dusk:'Dusk', night:'Night', rain:'Rain'};
const sceneUrl = name => name === 'noon' ? 'hero.jpg' : 'assets/sky/' + name + '.webp';
const hourAtCoast = new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Nairobi',hour:'2-digit',hourCycle:'h23'});
let previewScene, lastScene, activeLayer=0;
function coastalScene(date = new Date()) {
  const hour = Number(hourAtCoast.format(date));
  if (hour < 6 || hour >= 19) return 'night';
  if (hour < 11) return 'morning';
  return hour < 17 ? 'noon':'dusk';
}
function renderScene() {
  const chosen = previewScene || state.scene;
  const phase = coastalScene();
  const raining = chosen === 'rain' || (chosen === 'auto' && watamuWeather &&
    Date.now()/1000-watamuWeather.time < 7200 && watamuWeather.weather_code >= 51);
  const name = chosen==='auto' ? (raining ? 'rain':phase) : chosen;
  $('sky').dataset.phase = phase;
  $('sky').classList.toggle('wet',!!raining);
  document.body.dataset.scene = name;
  if (lastScene===name) return;
  lastScene = name;
  const img = new Image();
  img.onload = () => {
    if (lastScene!==name) return;
    const layers = document.querySelectorAll('.landscape');
    const next = layers[1-activeLayer];
    if (!layers[activeLayer].classList.contains('visible')) next.style.transition='none';
    else next.style.transition='';
    next.style.backgroundImage = 'url("' + img.src + '")';
    next.classList.add('visible');
    layers[activeLayer].style.transition='';
    layers[activeLayer].classList.remove('visible');
    activeLayer=1-activeLayer;
  };
  img.onerror = () => {lastScene = null;};
  img.src=sceneUrl(name);
}
async function refreshWeather() {
  weatherController?.abort();
  const request = ++weatherRequest;
  const controller = weatherController = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),12000);
  const cache = key => {
    const w = read('birthday-weather-'+key);
    return validWeather(w) && Date.now()/1000-w.time < 86400 ? w : null;
  };
  const selected = state.location;
  weatherData = cache(selected);
  watamuWeather = cache('watamu');
  renderScene();
  if (weatherData) paintWeather(weatherData,true);
  else weatherPlaceholder('Checking weather…');
  $('refresh-weather').setAttribute('aria-busy','true');
  // The badge can show a different city while the beach always follows Watamu.
  async function load(key) {
    const point = locations[key];
    const query = new URLSearchParams({latitude:point.lat,longitude:point.lng,current:'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',timezone:'Africa/Nairobi',timeformat:'unixtime',forecast_days:'1'});
    try {
      const response = await fetch('https://api.open-meteo.com/v1/forecast?'+query,{signal:controller.signal});
      if (!response.ok) throw new Error('Weather unavailable');
      const {current} = await response.json();
      if (!validWeather(current)) throw new Error('Invalid weather response');
      if (request !== weatherRequest) return;
      try {localStorage.setItem('birthday-weather-'+key,JSON.stringify(current));} catch {}
      if (key === 'watamu') {watamuWeather = current; renderScene();}
      if (key === selected) {weatherData = current;paintWeather(current);}
    } catch {
      if (request!==weatherRequest || key!==selected) return;
      if (weatherData) paintWeather(weatherData,true);
      else weatherPlaceholder('Offline · retry');
    }
  }
  await Promise.all([...new Set([selected,'watamu'])].map(load));
  clearTimeout(timeout);
  if(request===weatherRequest) $('refresh-weather').removeAttribute('aria-busy');
}
$('refresh-weather').onclick = refreshWeather;
setInterval(()=>{if(!document.hidden)refreshWeather();},600000);
addEventListener('online',refreshWeather);

// Do not allocate a full-page WebGL surface until the visitor uses a mouse.
// A short, compositor-only ink trail keeps software-rendered browsers responsive.
function softInk() {
  const inputs = new AbortController();
  const colors=['#ff743d','#df86ee','#9973ff','#52bded'];
  let last=0;
  function paint(e) {
    if(e.pointerType==='touch' || e.buttons || e.timeStamp-last < 32)return;
    last=e.timeStamp;
    const bit=document.createElement('i');
    bit.className='mist';
    bit.style.left=e.clientX+'px';
    bit.style.top=e.clientY+'px';
    bit.style.setProperty('--ink-color',colors[Math.floor(last/440)%colors.length]);
    document.body.append(bit);
    const arc=Math.sin(last/140)*14;
    const effect=bit.animate([{opacity:.37,transform:'scale(.55)'},{opacity:.2,transform:`translate(${arc}px,-4px) scale(1.25)`},{opacity:0,transform:`translate(${arc*1.75}px,-15px) scale(1.35)`}],{duration:310});
    effect.onfinish=()=>bit.remove();
  }
  window.addEventListener('pointermove',paint,{passive:true,signal:inputs.signal});
  return ()=>{inputs.abort();document.querySelectorAll('.mist').forEach(n=>n.remove());};
}
let stopSplash;
function enableInk() {
  let cancelled=false, dispose;
  async function init() {
    try {
      await import('./assets/vendor/splash.js');
      if (!cancelled) dispose=window.startSplash($('fluid-canvas'));
    } catch { /* A blocked WebGL context can use the lightweight trail too. */ }
    if (!cancelled && !dispose) dispose=softInk();
  }
  function firstMove(e) {
    if (e.pointerType==='touch') return;
    window.removeEventListener('pointermove',firstMove);
    init();
  }
  window.addEventListener('pointermove',firstMove,{passive:true});
  return ()=>{cancelled=true;window.removeEventListener('pointermove',firstMove);dispose?.();};
}
function configureMotion() {
  document.body.classList.toggle('reduced-motion',reduced());
  const active=state.splash && !reduced() && finePointer.matches && !document.hidden;
  if(!active && stopSplash) {stopSplash();stopSplash=null;}
  if(active && !stopSplash) stopSplash=enableInk();
  document.dispatchEvent(new Event('motionchange'));
}
document.addEventListener('splashrestored',()=>{stopSplash=null;configureMotion();});
document.addEventListener('visibilitychange',()=>{
  configureMotion(); startClock();
  if(!document.hidden && (!weatherData || !watamuWeather || Date.now()/1000-weatherData.time>600 || Date.now()/1000-watamuWeather.time>600))refreshWeather();
});
motionMedia.addEventListener('change',()=>{configureMotion();startClock();});
finePointer.addEventListener('change',configureMotion);

renderSavings(); updateTotal(); renderBoard(); renderChecklist(); setBirthday(); refreshWeather(); configureMotion();
