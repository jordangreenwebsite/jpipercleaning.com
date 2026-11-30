(() => {
 for(const form of document.querySelectorAll('form[action="https://portal.prunusmedia.com/api/public/owned-enquiry"]')){
   if(form.id==='jpq-form')continue;
   const button=form.querySelector('[type=submit]'),status=document.createElement('p');
   status.setAttribute('role','status');status.setAttribute('aria-live','polite');form.append(status);
   let id='';
   form.addEventListener('submit',async event=>{
     event.preventDefault();if(button?.disabled)return;
     const data=new URLSearchParams(new FormData(form));
     if(!data.get('cf-turnstile-response')){status.textContent='Please complete the security check.';return;}
     id ||= crypto.randomUUID();data.set('external_id',id);data.set('source_page',location.pathname);
     if(button)button.disabled=true;status.textContent='Sending your enquiry…';
     try{
       const response=await fetch(form.action,{method:'POST',body:data,headers:{Accept:'application/json'}});
       const result=await response.json();
       if(!response.ok||!result.ok)throw Error(result.message||'Unable to send your enquiry.');
       form.reset();id='';status.textContent='Thank you. Your enquiry has been received.';
     }catch(error){status.textContent=error.message+' Please try again or contact us directly.';}
     finally{if(button)button.disabled=false;try{window.turnstile?.reset(form.querySelector('.cf-turnstile'));}catch{}}
   });
 }
})();