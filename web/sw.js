importScripts('./part.js')
const active=new Map()
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('message',e=>{
 const {key,id,info}=e.data
 if(active.size>10)active.clear()
 active.set(id,{info,key})
 e.ports[0].postMessage(true)
})
self.addEventListener('fetch',e=>{
 const match=new URL(e.request.url).pathname.match(/\/play\/([a-f0-9]+)\.mp4$/)
 if(!match)return
 const item=active.get(match[1])
 if(!item){e.respondWith(new Response(null,{status:404}));return}
 const {info,key}=item
 const range=e.request.headers.get('range')
 const r=range&&/^bytes=(\d*)-(\d*)$/.exec(range)
 const first=!r?0:r[1]?+r[1]:Math.max(0,info.size-Number(r[2]))
 const last=r&&r[1]&&r[2]?Math.min(+r[2],info.size-1):info.size-1
 if(first>last){e.respondWith(new Response(null,{status:416,headers:{'Content-Range':'bytes */'+info.size}}));return}
 const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(last-first+1),'Cache-Control':'no-store'}
 if(r)headers['Content-Range']='bytes '+first+'-'+last+'/'+info.size
 let pos=first
 const body=new ReadableStream({
  async pull(controller){
   const i=Math.floor(pos/info.chunk)
   if(!item.pending||item.index!==i){item.index=i;item.pending=openPart(info,key,i)}
   const data=await item.pending
   const end=Math.min(last+1,i*info.chunk+data.byteLength)
   if(end<=pos)throw Error()
   controller.enqueue(new Uint8Array(data,pos%info.chunk,end-pos))
   pos=end
   if(pos>last)controller.close()
  }
 })
 e.respondWith(new Response(e.request.method==='HEAD'?null:body,{headers,status:r?206:200}))
})
