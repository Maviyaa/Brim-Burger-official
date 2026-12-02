const fs=require('fs');const esbuild=require('esbuild');const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');const {JSDOM}=require('jsdom');const sharp=require('sharp');
esbuild.buildSync({entryPoints:['src/components/locations-showcase.tsx'],outfile:'tmp/locations-preview.cjs',bundle:true,platform:'node',format:'cjs',jsx:'automatic',tsconfig:'tsconfig.json',external:['react','react-dom','next/link'],loader:{'.css':'empty'}});
const {LocationsShowcase}=require('../tmp/locations-preview.cjs');
(async()=>{for(const fullPage of [false,true]){
 const dom=new JSDOM(renderToStaticMarkup(React.createElement(LocationsShowcase,{fullPage})));
 const svg=dom.window.document.querySelector('svg.locations-globe');svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
 const xml=svg.outerHTML;const name=fullPage?'close':'world';fs.writeFileSync(`tmp/locations-globe-${name}.svg`,xml);
 await sharp(Buffer.from(xml)).resize(640,640).png().toFile(`tmp/locations-globe-${name}.png`);
 dom.window.close();console.log(`Rendered globe ${name} view.`);
}})();
