async function openPart(info,key,index){
 const address='./'+info.id+'/'+index+'.bin'
 for(let i=0;i<3;i++){
  try{
   const res=await fetch(address,{cache:'no-store',referrerPolicy:'no-referrer'})
   if(!res.ok)throw Error()
   const data=await res.arrayBuffer()
   const iv=new Uint8Array(data,0,12)
   const additionalData=new TextEncoder().encode(info.id+':'+index+':'+info.size)
   return await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData},key,data.slice(12))
  }catch(err){if(i===2)throw err}
 }
}
