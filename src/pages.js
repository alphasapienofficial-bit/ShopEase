// Styles added to the Workout and Recipes pages so they match Home. The page files stay as they are.
import archivo from '@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?url';
import figtree from '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2?url';

const url = (path) => new URL(path, location.href).href;
const wide = 'font-family: var(--display); font-stretch: 125%; letter-spacing: -.03em;';

export const pageCss = `
@font-face { font-family: 'Archivo Variable'; src: url(${url(archivo)}) format('woff2'); font-weight: 100 900; font-stretch: 62% 125%; }
@font-face { font-family: 'Figtree Variable'; src: url(${url(figtree)}) format('woff2'); font-weight: 300 900; }
:root { --display: 'Archivo Variable', sans-serif !important; --body: 'Figtree Variable', sans-serif !important; }

/* Room for the tab bar */
body { padding-top: 16px !important; padding-bottom: 130px !important; }
.toast { bottom: 96px !important; }
/* File downloads do not work inside the app */
[data-m="dl"], #bar { display: none !important; }

/* Type */
body { font-size: 1rem; font-weight: 500; line-height: 1.45; }
.hero h1 { ${wide} font-size: 1.875rem; font-weight: 750; line-height: 1.15; }
.edh h2, .cf h2, .day h2 { ${wide} font-size: 1.3125rem; font-weight: 700; line-height: 1.2; }
.num, .steps > li::before { ${wide} font-weight: 700; }
.hero p, .label, .ing li.hd { font-size: .8125rem; font-weight: 500; letter-spacing: .07em; }
.label { color: var(--muted); }
.hero .count { font-size: 1.0625rem; font-weight: 500; opacity: 1; }
.nm b, .steps b, .r .w b, .er b { font-size: 1.0625rem; font-weight: 600; letter-spacing: 0; }
.r .w b { font-size: 1rem; }
.nm span, .r .w span, .er span, .day > p, .dh p, .hint { font-size: .875rem; }
.ing li, .steps p, .sub li, .note, .search { font-size: 1rem; line-height: 1.5; }
.ing li b, .steps em, .stats b, .btn, .chip, .r.head, .r input, .f > span, .f legend, .seg label, .more > summary, .toast button { font-weight: 600; }
`;
