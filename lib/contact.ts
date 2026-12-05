export const studioContact={
 phone:'+91 7676100579',
 address:'Municipal Office, Nehru Extension, Malur, Karnataka 563130, India',
};
export function whatsappLink(number:string,message:string){
 return 'https://wa.me/'+number.replace(/[^0-9]/g,'')+'?text='+encodeURIComponent(message);
}
export function studioMaps(address:string){
 return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address);
}
export function studioMapEmbed(address:string){
 return 'https://maps.google.com/maps?q='+encodeURIComponent(address)+'&z=16&output=embed';
}
export function followUpMessage(kind:string,id:string,title:string,demo=false,summary?:string){
 const descriptions:Record<string,string>={photo:'photography',design:'design',equipment:'rental',support:'studio'};
 return [
  'Hello NAGA Creative Studio, I would like to follow up on '+(kind==='order'?'an order':'a '+(descriptions[kind]||'studio')+' request')+'.',
  'Reference: '+id,
  title&&'Item or service: '+title,
  summary&&'Details: '+summary,
  demo&&'This reference was created in the website demo.',
 ].filter(Boolean).join('\n');
}
