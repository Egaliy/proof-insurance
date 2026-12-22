// Stands in for the two address services, so the tests do not call them. `down` makes street search refuse.
const f=(type,housenumber,street,city,postcode)=>({geometry:{coordinates:[0,0]},properties:{countrycode:'GB',type,...(type==='street'?{name:street}:{housenumber,street}),city,postcode}})
const STREETS=[f('house','45','Gloucester Road','Bristol','BS7 8AD'),f('house','45','Gloucester Road','Bristol','BS16 4SH'),f('street',0,'Deansgate','Manchester','M3 4LQ'),f('house','221B','Baker Street','London','NW1 6XE'),f('street',0,'Baker Street','London','NW1 6XE')]
const CODES={NW16XE:{region:'London',country:'England',parish:null,admin_district:'Westminster'},BS14QA:{region:'South West',country:'England',parish:null,admin_district:'Bristol, City of'}}
const PLACES=[['Swanage','Town','BH19','Dorset'],['Swansea','City','SA1','Abertawe - Swansea'],['Leeds','City','LS1','Leeds']]
export async function fake(p){
  const s={down:false,streets:0,codes:0}
  await p.route('**/photon.komoot.io/**',r=>{s.streets++; return s.down?r.abort():r.fulfill({json:{features:STREETS}})})
  await p.route('**/api.postcodes.io/**',r=>{s.codes++; const u=new URL(r.request().url()),[,kind,id,more]=u.pathname.split('/')
    if(kind==='places') return r.fulfill({json:{result:PLACES.filter(x=>x[0].toLowerCase().startsWith(u.searchParams.get('q').toLowerCase())).map(([name_1,local_type,outcode,county_unitary])=>({name_1,local_type,outcode,county_unitary}))}})
    if(more) return r.fulfill({json:{result:[`${id}0AA`,`${id}0AB`].map(c=>`${c.slice(0,-3)} ${c.slice(-3)}`)}})
    return CODES[id]?r.fulfill({json:{result:{postcode:id,longitude:0,latitude:0,...CODES[id]}}}):r.fulfill({status:200,json:{result:null}})})
  return s
}
