// Firebase (mesma versão da 4.5, para reaproveitar a cópia offline do aparelho) e fontes, tudo dentro do APK.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
const out = "public/vendor"; mkdirSync(out + "/fonts", { recursive: true });
for (const f of ["app", "auth", "firestore"]) cpSync(`node_modules/firebase/firebase-${f}-compat.js`, `${out}/firebase-${f}-compat.js`);
let css = "";
for (const [pkg, fam, ws] of [["barlow-condensed", "Barlow Condensed", [600, 700]], ["ibm-plex-sans", "IBM Plex Sans", [400, 500, 600]]])
  for (const w of ws) for (const sub of ["latin-ext", "latin"]) {
    const n = `${pkg}-${sub}-${w}-normal.woff2`;
    cpSync(`node_modules/@fontsource/${pkg}/files/${n}`, `${out}/fonts/${n}`);
    const range = sub === "latin" ? "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" : "U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB";
    css += `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(fonts/${n}) format("woff2");unicode-range:${range}}\n`;
  }
writeFileSync(out + "/fonts.css", css);
