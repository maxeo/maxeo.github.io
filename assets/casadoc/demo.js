// I riquadri da provare: ognuno scarica il suo modulo solo quando sta per entrare nello schermo. Finché non è pronto resta l'immagine.
const host = (element) => element.querySelector('[data-demo-phone]');
let style;
const loadStyle = () => style ??= new Promise((done, fail) => {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./demo/demo.css', import.meta.url).href, onload: done, onerror: fail }));
});
async function start(element) {
  try {
    const [{ Phone }, { default: def }] = await Promise.all([import('./demo/kit.js'), import(`./demo/${element.dataset.demo}.js`), loadStyle()]);
    const live = document.createElement('div');
    live.className = 'dp';
    const title = element.querySelector('h3');
    new Phone(live, def, () => title.textContent);
    host(element).replaceChildren(live);
  } catch (error) {
    // resta l'immagine: la pagina si legge lo stesso
    console.warn(`Riquadro non caricato: ${element.dataset.demo}`, error);
  }
}
const near = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) {
    near.unobserve(entry.target);
    start(entry.target);
  }
}, { rootMargin: '500px 0px' });
for (const element of document.querySelectorAll('[data-demo]')) near.observe(element);
