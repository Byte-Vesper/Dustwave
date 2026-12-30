// No private game content or authenticated responses are cached.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('Dustwave',{body:'Your partner submitted an action. Open the table to continue.',tag:'turn',icon:'/icon-192.png'}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const tab=windows.find(c=>new URL(c.url).origin===self.location.origin)
  if(tab)return tab.focus()
  return self.clients.openWindow('/')
 })())
})
