// 纯代码 SVG 插画：统一线条/色板，按场景底图 + 词义物件组合，可重复使用、离线、零素材依赖。
import type { Word } from './data';
const BG:Record<string,[string,string]>={sapaan:['#eef4fb','#c9ddef'],kantor:['#eef1f6','#cfd8e6'],proyek:['#fdf3e7','#f3ddba'],asrama:['#eef7ee','#cde6cf'],jalan:['#eef6f8','#c7e3e8'],waktu:['#f3effa','#ddd2f0']};
const INK='#1d1d1f', BLUE='#0071e3', GREEN='#248a3d', ORANGE='#e07b24', RED='#d70015', GRAY='#8e8e93';
function backdrop(scene:string){
  const [a,b]=BG[scene]||BG.sapaan;
  const sky=`<rect width="320" height="200" fill="${a}"/><rect y="158" width="320" height="42" fill="${b}"/>`;
  if(scene==='proyek')return sky+`<g fill="#b9c4d4"><rect x="18" y="70" width="52" height="88"/><rect x="248" y="52" width="56" height="106"/></g><g stroke="${ORANGE}" stroke-width="5"><path d="M70 158V44h150M220 44v34M196 44v22"/></g><rect x="208" y="78" width="24" height="16" fill="${ORANGE}"/>`;
  if(scene==='kantor')return sky+`<g fill="#c3cede"><rect x="24" y="58" width="64" height="100"/><rect x="232" y="42" width="64" height="116"/></g><g fill="#fff" opacity=".75">${[0,1,2].map(r=>[0,1].map(c=>`<rect x="${36+c*26}" y="${72+r*26}" width="16" height="14"/><rect x="${244+c*26}" y="${56+r*26}" width="16" height="14"/>`).join('')).join('')}</g>`;
  if(scene==='asrama')return sky+`<path d="M28 158V96l52-34 52 34v62" fill="none" stroke="#a9c6ac" stroke-width="8"/><path d="M208 158V104l40-26 40 26v54" fill="none" stroke="#a9c6ac" stroke-width="8"/>`;
  if(scene==='jalan')return sky+`<path d="M0 176h320" stroke="#fff" stroke-width="5" stroke-dasharray="26 18"/><circle cx="278" cy="42" r="20" fill="#f5c542"/>`;
  if(scene==='waktu')return sky+`<circle cx="272" cy="44" r="24" fill="#fff" stroke="#c9bde0" stroke-width="5"/><path d="M272 30v14l10 7" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return sky+`<circle cx="46" cy="42" r="20" fill="#f5c542"/><g fill="#fff" opacity=".8"><ellipse cx="252" cy="44" rx="34" ry="13"/><ellipse cx="276" cy="36" rx="24" ry="11"/></g>`;
}
const P:Record<string,string>={
 doc:`<rect x="128" y="42" width="64" height="86" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M142 66h36M142 84h36M142 102h24" stroke="${GRAY}" stroke-width="5" stroke-linecap="round"/>`,
 chat:`<path d="M108 58h104v62H150l-26 24v-24h-16z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="140" cy="89" r="6" fill="${BLUE}"/><circle cx="160" cy="89" r="6" fill="${BLUE}"/><circle cx="180" cy="89" r="6" fill="${BLUE}"/>`,
 person:`<circle cx="160" cy="66" r="24" fill="#f2c49b"/><path d="M116 140c6-30 24-42 44-42s38 12 44 42" fill="${BLUE}"/>`,
 people:`<circle cx="132" cy="72" r="20" fill="#f2c49b"/><circle cx="190" cy="72" r="20" fill="#c98d5e"/><path d="M96 140c4-26 18-36 36-36s32 10 36 36M154 140c4-26 18-36 36-36s32 10 36 36" fill="${BLUE}" opacity=".9"/>`,
 check:`<circle cx="160" cy="92" r="46" fill="${GREEN}"/><path d="M136 92l17 17 34-36" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 cross:`<circle cx="160" cy="92" r="46" fill="${RED}"/><path d="M140 72l40 40M180 72l-40 40" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`,
 sun:`<circle cx="160" cy="92" r="34" fill="#f5c542"/><g stroke="#f5c542" stroke-width="7" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>{const r=a*Math.PI/180;return `<path d="M${160+46*Math.cos(r)} ${92+46*Math.sin(r)}L${160+60*Math.cos(r)} ${92+60*Math.sin(r)}"/>`}).join('')}</g>`,
 moon:`<path d="M196 48a52 52 0 1 0 34 84A62 62 0 0 1 196 48z" fill="#f5c542"/>`,
 bowl:`<path d="M104 96h112c0 30-24 48-56 48s-56-18-56-48z" fill="${BLUE}"/><ellipse cx="160" cy="94" rx="56" ry="12" fill="#fff"/><path d="M138 66c0-10 10-10 10-20M168 66c0-10 10-10 10-20" stroke="${GRAY}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
 drop:`<path d="M160 36c22 30 38 50 38 72a38 38 0 1 1-76 0c0-22 16-42 38-72z" fill="#3aa7e0"/>`,
 bed:`<rect x="92" y="104" width="136" height="34" rx="8" fill="${BLUE}"/><rect x="92" y="76" width="18" height="62" fill="#8a5a33"/><rect x="112" y="88" width="46" height="20" rx="9" fill="#fff"/><path d="M196 62h34l-34 26h34" stroke="${GRAY}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 car:`<path d="M92 118l16-34h74l28 34" fill="${BLUE}"/><rect x="84" y="112" width="152" height="30" rx="10" fill="${BLUE}"/><rect x="118" y="90" width="28" height="20" fill="#dff1ff"/><rect x="154" y="90" width="28" height="20" fill="#dff1ff"/><circle cx="118" cy="144" r="15" fill="${INK}"/><circle cx="202" cy="144" r="15" fill="${INK}"/>`,
 clock:`<circle cx="160" cy="92" r="50" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M160 62v30l22 14" stroke="${BLUE}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
 helmet:`<path d="M104 118a56 48 0 0 1 112 0z" fill="#f5c542"/><rect x="92" y="114" width="136" height="14" rx="7" fill="${ORANGE}"/><rect x="150" y="52" width="20" height="34" rx="8" fill="#f5c542"/>`,
 tool:`<path d="M196 52a30 30 0 0 0-38 38L96 152l20 20 62-62a30 30 0 0 0 38-38l-24 24-20-6-6-20z" fill="${GRAY}"/>`,
 door:`<rect x="126" y="38" width="68" height="112" rx="4" fill="#b5793f"/><circle cx="182" cy="96" r="5" fill="#f5c542"/>`,
 building:`<rect x="122" y="40" width="76" height="112" fill="#d7dee9"/><g fill="${BLUE}">${[0,1,2].map(r=>[0,1].map(c=>`<rect x="${136+c*30}" y="${56+r*30}" width="18" height="18"/>`).join('')).join('')}</g>`,
 box:`<path d="M104 76l56-26 56 26v58l-56 26-56-26z" fill="#d9a05b"/><path d="M104 76l56 26 56-26M160 102v58" stroke="#a9742f" stroke-width="5" fill="none"/>`,
 arrowL:`<path d="M216 92H116M148 58l-34 34 34 34" stroke="${BLUE}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 arrowR:`<path d="M104 92h100M172 58l34 34-34 34" stroke="${BLUE}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 arrowU:`<path d="M160 142V54M126 86l34-34 34 34" stroke="${BLUE}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 stop:`<polygon points="132,44 188,44 220,76 220,118 188,150 132,150 100,118 100,76" fill="${RED}"/><rect x="124" y="86" width="72" height="16" rx="8" fill="#fff"/>`,
 calendar:`<rect x="108" y="52" width="104" height="96" rx="10" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="108" y="52" width="104" height="26" fill="${RED}"/><circle cx="136" cy="104" r="7" fill="${BLUE}"/><circle cx="160" cy="104" r="7" fill="${GRAY}"/><circle cx="184" cy="104" r="7" fill="${GRAY}"/>`,
 bulb:`<circle cx="160" cy="84" r="36" fill="#f5c542"/><rect x="146" y="118" width="28" height="18" rx="4" fill="${GRAY}"/><path d="M160 30v-8M108 52l-8-8M212 52l8-8" stroke="#f5c542" stroke-width="7" stroke-linecap="round"/>`,
 warn:`<path d="M160 42l58 104H102z" fill="#f5c542" stroke="${ORANGE}" stroke-width="5" stroke-linejoin="round"/><rect x="154" y="86" width="12" height="34" fill="${INK}"/><circle cx="160" cy="132" r="7" fill="${INK}"/>`,
 money:`<circle cx="160" cy="92" r="46" fill="#f5c542" stroke="#d9a05b" stroke-width="5"/><text x="160" y="108" font-size="44" text-anchor="middle" fill="#8a5a00" font-family="sans-serif" font-weight="700">Rp</text>`,
 ruler:`<rect x="92" y="78" width="136" height="34" rx="5" fill="#f5c542" transform="rotate(-18 160 92)"/><g stroke="${INK}" stroke-width="4">${[0,1,2,3,4].map(i=>`<path d="M${112+i*26} ${104-i*8}v-14"/>`).join('')}</g>`,
 flame:`<path d="M160 34c8 34 44 48 44 84a44 44 0 1 1-88 0c0-24 16-36 24-54 6 12 12 16 20 18-4-16-4-32 0-48z" fill="${ORANGE}"/>`,
 snow:`<g stroke="#3aa7e0" stroke-width="7" stroke-linecap="round"><path d="M160 42v100M116 67l88 50M204 67l-88 50"/></g>`,
 phone:`<rect x="128" y="36" width="64" height="112" rx="12" fill="${INK}"/><rect x="136" y="50" width="48" height="76" fill="#dff1ff"/><circle cx="160" cy="136" r="5" fill="#fff"/>`,
 key:`<circle cx="128" cy="92" r="30" fill="none" stroke="#d9a05b" stroke-width="12"/><path d="M150 112l58 38M196 138v22M178 126v18" stroke="#d9a05b" stroke-width="12" stroke-linecap="round"/>`,
};
const MAP:Record<string,string>={halo:'chat','selamat pagi':'sun','terima kasih':'person','sama-sama':'chat',maaf:'person',permisi:'arrowR','apa kabar':'chat',baik:'check',nama:'doc',saya:'person',anda:'person',dia:'person',kami:'people',kita:'people',mereka:'people',tolong:'warn',silakan:'door','sampai jumpa':'arrowR',ya:'check',tidak:'cross',
kantor:'building',dokumen:'doc',laporan:'doc',rapat:'people','tanda tangan':'doc',setuju:'check',periksa:'doc',kirim:'arrowR',terima:'box',arsip:'box',jadwal:'calendar',selesai:'check',belum:'clock',sudah:'check',penting:'bulb',masalah:'warn',solusi:'bulb',catatan:'doc',komputer:'phone',internet:'phone',
proyek:'building',lapangan:'helmet',bangunan:'building',beton:'box',besi:'tool',gambar:'doc',ukuran:'ruler',kualitas:'check',aman:'helmet',helm:'helmet',pekerja:'person',mandor:'person',material:'box',alat:'tool',rusak:'warn',perbaiki:'tool',pasang:'tool',bongkar:'tool',lantai:'building',pintu:'door',
makan:'bowl',minum:'drop',air:'drop',nasi:'bowl',ayam:'bowl',pedas:'flame',enak:'check',kamar:'bed',tidur:'bed',mandi:'drop',panas:'sun',dingin:'snow',bersih:'check',kotor:'warn',beli:'money',
pergi:'arrowR',datang:'arrowL',pulang:'bed',jalan:'arrowU',mobil:'car',motor:'car',jauh:'arrowR',dekat:'check',kiri:'arrowL',kanan:'arrowR',lurus:'arrowU',berhenti:'stop',tunggu:'clock',cepat:'arrowR',lambat:'clock',
'hari ini':'calendar',besok:'sun',kemarin:'moon',sekarang:'clock',pagi:'sun',siang:'sun',malam:'moon',jam:'clock',satu:'check',dua:'people'};
export function illustration(w:Word,cls='illus'):string{
  return `<svg class="${cls}" viewBox="0 0 320 200" role="img" aria-label="${w.zh}" xmlns="http://www.w3.org/2000/svg">${backdrop(w.scene)}${P[MAP[w.idn]||'chat']}</svg>`;
}
export function dialogueIllustration(scene:string):string{
  const fake={scene,zh:'对话',idn:'halo'} as Word; return illustration(fake);
}
