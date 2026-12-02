const fs=require('fs');
const polygonsFrom=source=>source.features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(rings=>({rings,bounds:[Math.min(...rings[0].map(p=>p[0])),Math.min(...rings[0].map(p=>p[1])),Math.max(...rings[0].map(p=>p[0])),Math.max(...rings[0].map(p=>p[1]))]}));
const polygons=polygonsFrom(JSON.parse(fs.readFileSync('assets/maps/ne_110m_land.geojson','utf8')));
const regionalPolygons=polygonsFrom(JSON.parse(fs.readFileSync('assets/maps/ne_50m_land.geojson','utf8')));
function inside(x,y,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
const onLand=(lon,lat,shapes)=>shapes.some(({rings,bounds:b})=>lon>=b[0]&&lon<=b[2]&&lat>=b[1]&&lat<=b[3]&&inside(lon,lat,rings[0])&&!rings.slice(1).some(r=>inside(lon,lat,r)));
const points=[];
for(let lat=-83;lat<84;lat+=1.7){const step=1.7/Math.max(.15,Math.cos(lat*Math.PI/180));for(let lon=-180;lon<180;lon+=step)if(onLand(lon,lat,polygons))points.push([+lon.toFixed(2),+lat.toFixed(2)]);}
fs.writeFileSync('src/data/globe-land.json',JSON.stringify(points));
const region=[];
for(let lat=47;lat<62;lat+=.2){const step=.2/Math.cos(lat*Math.PI/180);for(let lon=-14;lon<8;lon+=step)if(onLand(lon,lat,regionalPolygons))region.push([+lon.toFixed(3),+lat.toFixed(3)]);}
const shores=[];
for(const {rings,bounds:b} of regionalPolygons){
 if(b[2]<-17||b[0]>11||b[3]<45||b[1]>64)continue;
 for(const ring of rings){let segment=[];let previous;
  for(const p of ring){const current=[+p[0].toFixed(3),+p[1].toFixed(3)];
   if(p[0]>-17&&p[0]<11&&p[1]>45&&p[1]<64){if(!segment.length&&previous)segment.push(previous);segment.push(current);}
   else if(segment.length){segment.push(current);if(segment.length>1)shores.push(segment);segment=[];}
   previous=current;
  }
  if(segment.length>1)shores.push(segment);
 }
}
fs.writeFileSync('src/data/globe-uk.json',JSON.stringify({points:region,shores}));
console.log({worldPoints:points.length,regionalPoints:region.length,coastSegments:shores.length,regionalBytes:fs.statSync('src/data/globe-uk.json').size});
