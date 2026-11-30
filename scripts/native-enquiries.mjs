import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const endpoint='https://portal.prunusmedia.com/api/public/owned-enquiry';
const previous='https://formspree.io/f/xdengqpe';
const widget='<div hidden aria-hidden="true"><label>Leave empty<input type="text" name="company_fax" tabindex="-1" autocomplete="off"></label></div><div class="cf-turnstile" data-sitekey="0x4AAAAAAGZd2MxUcOj4XJWv" data-action="jpc-contact" data-appearance="interaction-only"></div>';
const inputs=[];
function walk(dir){for(const item of readdirSync(dir,{withFileTypes:true})){
 if(item.name.startsWith('.')||['wp-content','wp-includes','node_modules','scripts'].includes(item.name))continue;
 const path=join(dir,item.name);if(item.isDirectory())walk(path);else if(path.endsWith('.html'))inputs.push(path);
}}
walk('.');
let count=0,quotes=0;
const edits=[];
for(const path of inputs){
 let c=readFileSync(path,'utf8');
 if(!c.includes(previous))continue;
 const forms=c.match(/<form\b[^>]*action="https:\/\/formspree\.io\/f\/xdengqpe"[^>]*>[\s\S]*?<\/form>/gi)||[];
 if(!forms.length)throw Error('Unrecognised form in '+path);
 c=c.replace(/<form\b[^>]*action="https:\/\/formspree\.io\/f\/xdengqpe"[^>]*>[\s\S]*?<\/form>/gi,m=>{
   const updated=m.replace(previous,endpoint);
   const submit=/<button\b[^>]*type=["']submit["'][^>]*>/i;
   return submit.test(updated)?updated.replace(submit,match=>widget+match):updated.replace('</form>',widget+'</form>');
 });
 if(path==='request-a-quote/index.html'){
   const from=/const formData\s*=\s*new FormData\(form\);/;
   if(!from.test(c))throw Error('Quote submission handler not found');
   c=c.replace(from,'const formData = new URLSearchParams(new FormData(form));\n        if(!formData.get("cf-turnstile-response")) throw new Error("Please complete the security check.");\n        formData.set("external_id",form.dataset.enquiryId ||= crypto.randomUUID());');
   const success=/submitButton\.textContent\s*=\s*"Estimate Sent";/;
   if(!success.test(c))throw Error('Quote success handler not found');
   c=c.replace(success,m=>m+'\n        delete form.dataset.enquiryId;\n        try{window.turnstile?.reset(form.querySelector(".cf-turnstile"));}catch{}');
   const start=c.indexOf('const formData = new URLSearchParams');
   const after=c.slice(start);if(!after.includes('catch (error) {'))throw Error('Quote error handler not found');
   c=c.slice(0,start)+after.replace('catch (error) {','catch (error) {\n        try{window.turnstile?.reset(form.querySelector(".cf-turnstile"));}catch{}');
   c=c.replaceAll('CALCULATED HIDDEN VALUES SENT TO FORMSPREE','CALCULATED HIDDEN VALUES SENT TO PRUNUS').replaceAll('Hidden data for Formspree.','Hidden data for Prunus.').replaceAll('Send to Formspree.','Send to Prunus.');
   quotes++;
 }
 if(c.includes(previous))throw Error('Old Formspree action still present in '+path);
 if(!/<\/body>/i.test(c))throw Error('Body ending missing in '+path);
 c=c.replace(/<\/body>/i,'<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script><script src="/prunus-native-enquiries.js" defer></script></body>');
 edits.push([path,c]);count+=forms.length;
 console.log('Native forms:',path,forms.length);
}
if(!count||quotes!==1)throw Error('Expected live forms and exactly one quote calculator');
if(!process.argv.includes('--check'))for(const [path,c] of edits)writeFileSync(path,c);
console.log('Verified '+count+' forms on '+edits.length+' pages; quote calculator preserved.');
