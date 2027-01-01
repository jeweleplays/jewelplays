'use strict';
const slotEngine = (() => {
  const day = 86400000;
  function calendar(cfg, now = Date.now()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone:cfg.zone, year:'numeric',month:'2-digit',day:'2-digit'
    }).formatToParts(now);
    const read = key => +parts.find(p=>p.type === key).value;
    const start = Date.UTC(read('year'),read('month')-1,read('day'));
    return Array.from({length:cfg.rangeDays}, (_,i)=>{
      const d = new Date(start + i*day);
      const date = d.toISOString().slice(0,10);
      const weekday = d.getUTCDay();
      const reserved = cfg.blocked[weekday] || [];
      const hours = [...new Set([...cfg.daily,...(cfg.extra[weekday]||[]),...reserved])].sort((a,b)=>a-b);
      const slots = hours.map(hour=>{
        const id=date+'T'+String(hour).padStart(2,'0')+':00:00+03:00';
        const startMs=Date.parse(id);
        let status='available';
        if(reserved.includes(hour) || (cfg.exceptions[date]||[]).includes(hour)) status='booked';
        else if(startMs<=now) status='past';
        else if(startMs-now<cfg.noticeMinutes*60000) status='late';
        return {date,hour,id,startMs,endMs:startMs+cfg.minutes*60000,status};
      });
      return {date,weekday,slots};
    });
  }
  function valid(cfg,id,now){
    return calendar(cfg,now).some(d=>d.slots.some(t=>t.id===id && t.status==='available'));
  }
  function whatsapp(cfg,message){
    return 'https://wa.me/966'+cfg.contact.slice(1)+'?text='+encodeURIComponent(message);
  }
  return {calendar,valid,whatsapp};
})();
if(typeof module!=='undefined') module.exports=slotEngine;
