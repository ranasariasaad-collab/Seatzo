// Public event pages only. Never translate user-entered values or change IDs.
(()=>{
 if(/^\/admin\/?$/.test(location.pathname)||localStorage.ssLang!=='hi')return;
 document.documentElement.lang='hi';
 const copy={
 'Events':'इवेंट','Loading events…':'इवेंट लोड हो रहे हैं…','Loading events...':'इवेंट लोड हो रहे हैं…',
 'ON THE CALENDAR':'कैलेंडर पर','Find your event':'अपना इवेंट खोजें','Explore events':'इवेंट खोजें','Explore stadiums in 3D ↗':'3D में स्टेडियम देखें ↗',
 'View event →':'इवेंट देखें →','Explore in 3D ↗':'3D में देखें ↗','Open event':'इवेंट खोलें','My tickets':'मेरे टिकट','टिकट':'मेरे टिकट',
 'Grid':'ग्रिड','List':'सूची','All categories':'सभी श्रेणियाँ','All events':'सभी इवेंट','Playoffs':'प्लेऑफ़','Weekend':'सप्ताहांत','Available':'उपलब्ध',
 'Upcoming events':'आगामी इवेंट','Budget calendar':'बजट कैलेंडर','Refresh':'रिफ्रेश','Recently opened':'हाल ही में खोले गए','Explore stadiums':'स्टेडियम देखें',
 'Search match, venue or city':'मैच, स्टेडियम या शहर खोजें','Search events':'इवेंट खोजें','Event category':'इवेंट श्रेणी','Fixture filters':'मैच फ़िल्टर',
 'Sold out':'सभी सीटें बुक','Book tickets':'टिकट बुक करें','Join waitlist':'प्रतीक्षा सूची में जुड़ें','3D preview ↗':'3D पूर्वावलोकन ↗',
 'No matches':'कोई मैच नहीं मिला','No events scheduled yet':'अभी कोई इवेंट तय नहीं है','Try another category or search term.':'दूसरी श्रेणी या खोज शब्द आज़माएँ।',
 'New events will appear here automatically.':'नए इवेंट यहाँ अपने आप दिखेंगे।','Update failed. Tap Refresh.':'अपडेट नहीं हुआ। रिफ्रेश दबाएँ।',
 'Previous featured event':'पिछला प्रमुख इवेंट','Next featured event':'अगला प्रमुख इवेंट','Starting now':'अब शुरू हो रहा है','Set alert':'अलर्ट सेट करें',
 'Watching ✓':'नज़र रख रहे हैं ✓','Calendar ↓':'कैलेंडर ↓','Match alert':'मैच अलर्ट','Maximum price per seat (₹)':'प्रति सीट अधिकतम कीमत (₹)',
 'Any price':'कोई भी कीमत','Watch for seats at or below this price. Alerts appear while Events is open on this device.':'इस कीमत या इससे कम की सीटों पर नज़र रखें। इवेंट पेज खुला रहने पर अलर्ट दिखेगा।',
 'Save alert':'अलर्ट सेव करें','Remove':'हटाएँ','★ Saved':'★ सेव किया','☆ Save':'☆ सेव करें','Share':'शेयर','Weather ↗':'मौसम ↗',
 'Choose seats':'सीट चुनें','Checkout':'बुकिंग पूरी करें','Stadium map':'स्टेडियम का नक्शा','Tap a section':'सेक्शन चुनें',
 'Lower':'निचला','Upper':'ऊपरी','VIP':'VIP','Browse stands':'स्टैंड देखें','Find seats together':'साथ वाली सीटें खोजें','Sort stands':'स्टैंड क्रम',
 'Section number':'सेक्शन नंबर','Lowest price':'सबसे कम कीमत','Most available':'सबसे अधिक उपलब्ध','From':'से','Gate':'गेट','Seat sections by tier':'स्तर के अनुसार सीट सेक्शन',
 'Select a section to see rows and seat prices.':'पंक्तियाँ और कीमतें देखने के लिए सेक्शन चुनें।',
 'Describe your group':'अपने समूह की ज़रूरत बताएँ','4 seats under ₹6000':'₹6000 के अंदर 4 सीटें','Match':'खोजें','Tickets':'टिकट','Total budget (₹)':'कुल बजट (₹)',
 'What matters most?':'सबसे ज़रूरी क्या है?','Best view':'सबसे अच्छा दृश्य','Closest to the pitch':'पिच के सबसे पास','Seat preferences':'सीट की पसंद',
 'VIP only':'केवल VIP','Covered seating':'छत वाली सीटें','Family section':'परिवार सेक्शन','Near food':'खाने के पास','Step-free stand':'सीढ़ी रहित स्टैंड','Exclude flagged views':'बाधित दृश्य हटाएँ',
 'Facilities are listed by the organiser. Confirm access with the venue.':'सुविधाएँ आयोजक ने सूचीबद्ध की हैं। स्टेडियम से पहुँच की पुष्टि करें।',
 'Find best seats':'सबसे अच्छी सीटें खोजें','Hold for 5 min':'5 मिनट के लिए सीट रोकें','Preview seat ↗':'सीट देखें ↗','Leave waitlist':'प्रतीक्षा सूची छोड़ें',
 'No match. Check the budget or remove unconfirmed facility filters.':'कोई सीट नहीं मिली। बजट या सुविधा फ़िल्टर जाँचें।',
 'Enter 1–8 tickets and a valid non-negative budget.':'1–8 टिकट और शून्य या अधिक का सही बजट दर्ज करें।',
 'Availability or prices changed. Find seats again to refresh.':'उपलब्धता या कीमत बदली है। फिर से सीट खोजें।',
 '← Event':'← इवेंट','2D seats':'2D सीटें','Choose seats in 3D':'3D में सीट चुनें','Still loading. Choose 2D seats above to continue.':'अभी लोड हो रहा है। जारी रखने के लिए ऊपर 2D सीटें चुनें।',
 '3D view unavailable. Choose 2D seats above to continue.':'3D दृश्य उपलब्ध नहीं है। जारी रखने के लिए 2D सीटें चुनें।',
 'Choose up to 8 seats. Grey seats are unavailable.':'8 तक सीटें चुनें। ग्रे सीटें उपलब्ध नहीं हैं।','Select seats':'सीटें चुनें','Choose up to eight seats.':'अधिकतम आठ सीटें चुनें।',
 'Guests':'अतिथि','Extras & ID':'सुविधाएँ और पहचान अभ्यास','Review':'समीक्षा','Review reservation':'आरक्षण की समीक्षा','Preferences':'पसंद','Continue →':'आगे बढ़ें →','Back':'वापस','Enter a non-blank nickname without numbers':'बिना संख्या वाला नाम लिखें, खाली नहीं','Guest details':'अतिथि की जानकारी','Hold time remaining':'सीट रोकने का बचा समय','Use a nickname for each seat. No ID numbers needed.':'हर सीट के लिए छोटा नाम लिखें। पहचान संख्या की ज़रूरत नहीं है।',
 'Guest tickets stay in this browser while signed out. On a shared device, sign in before booking.':'साइन आउट होने पर अतिथि टिकट इसी ब्राउज़र में रहते हैं। साझा डिवाइस पर बुकिंग से पहले साइन इन करें।',
 'Optional extras':'वैकल्पिक सुविधाएँ','Snack box · ₹150':'स्नैक बॉक्स · ₹150','Parking · ₹100':'पार्किंग · ₹100','Payment preference':'भुगतान का पसंदीदा तरीका',
 'Bank':'बैंक','Card':'कार्ड','Split estimate':'बँटवारे का अनुमान','People':'लोग','Split between':'कितने लोगों में बाँटें','I confirm all attendees are 18 or older':'मैं पुष्टि करता/करती हूँ कि सभी उपस्थित लोग 18 वर्ष या अधिक के हैं',
 'Booking summary':'बुकिंग विवरण','Extras':'अतिरिक्त सुविधाएँ','Booking fees':'बुकिंग शुल्क','Promo code':'प्रोमो कोड','Apply code':'कोड लागू करें','Booking value':'बुकिंग मूल्य',
 'No payment will be collected. This reservation is for planning only and does not grant venue entry or services.':'कोई भुगतान नहीं लिया जाएगा। यह आरक्षण केवल योजना के लिए है और स्टेडियम में प्रवेश या सेवाएँ नहीं देता।',
 'Confirm reservation':'आरक्षण की पुष्टि करें','Release seats':'सीटें छोड़ें','Your tickets include a QR code per seat and a downloadable PDF. Extras are listed on the first ticket.':'हर सीट के टिकट में QR कोड और डाउनलोड करने योग्य PDF है। अतिरिक्त सुविधाएँ पहले टिकट पर हैं।',
 'Enter a nickname for each seat (1–30 characters, no numbers).':'हर सीट के लिए 1–30 अक्षरों का नाम लिखें, संख्या नहीं।',
 'Enter a nickname (1–30 characters, no numbers).':'1–30 अक्षरों का नाम लिखें, संख्या नहीं।','Apply your code or clear the field':'कोड लागू करें या फ़ील्ड खाली करें',
 'Aadhaar OTP':'आधार OTP','Simulation':'सिमुलेशन','Practice only · Mobile ending 0042. No SMS is sent. Use only the code shown here.':'केवल अभ्यास · मोबाइल 0042 पर समाप्त। कोई SMS नहीं भेजा जाता। केवल यहाँ दिखाया कोड उपयोग करें।',
 'Get practice code':'अभ्यास कोड प्राप्त करें','Practice code':'अभ्यास कोड','6 digits':'6 अंक','Verify':'सत्यापित करें','Get another code':'नया कोड प्राप्त करें',
 'Code expired. Get another practice code.':'कोड की समय सीमा समाप्त। नया अभ्यास कोड लें।','Enter the six digits shown above.':'ऊपर दिखाए गए छह अंक दर्ज करें।',
 'Practice check complete · No identity verified.':'अभ्यास पूरा · किसी की पहचान सत्यापित नहीं हुई।','Complete the practice check to continue.':'जारी रखने के लिए अभ्यास पूरा करें।',
 'Sample Aadhaar PDF':'नमूना आधार PDF','Optional':'वैकल्पिक','PDF up to 2 MB. Use a fictional document. Stays on this device.':'2 MB तक PDF। काल्पनिक दस्तावेज़ उपयोग करें। इसी डिवाइस पर रहता है।',
 'Preview PDF':'PDF देखें','Choose a PDF of 2 MB or less.':'2 MB या उससे छोटी PDF चुनें।','Choose a valid PDF document.':'सही PDF दस्तावेज़ चुनें।','Ready for local preview':'पूर्वावलोकन के लिए तैयार',
 'Free PDF download after booking. No email required.':'बुकिंग के बाद मुफ्त PDF डाउनलोड। ईमेल ज़रूरी नहीं।','PDF download available after booking.':'बुकिंग के बाद PDF डाउनलोड उपलब्ध है।',
 'Verify Gmail for automatic PDF delivery or download the PDF after booking.':'PDF ईमेल से पाने के लिए Gmail सत्यापित करें या बुकिंग के बाद PDF डाउनलोड करें।',
 'Your PDF will be emailed automatically.':'आपकी PDF अपने आप ईमेल होगी।','Your PDF will queue for up to 48 hours while email is offline.':'ईमेल ऑफ़लाइन होने पर PDF 48 घंटे तक कतार में रहेगी।',
 'Download your PDF to keep a copy on this device.':'इस डिवाइस पर कॉपी रखने के लिए PDF डाउनलोड करें।','Send your PDF to your linked Google account.':'PDF अपने जुड़े Google खाते पर भेजें।',
 'No tickets yet':'अभी कोई टिकट नहीं','Your reservations will appear here.':'आपके आरक्षण यहाँ दिखाई देंगे।','Find seats':'सीटें खोजें','Show QR':'QR दिखाएँ','Save offline':'ऑफ़लाइन सेव करें','Directions':'दिशा-निर्देश','Seat view ↗':'सीट का दृश्य ↗','Calendar':'कैलेंडर','Email':'ईमेल',
 'Manage ticket':'टिकट प्रबंधन','Transfer ticket':'टिकट ट्रांसफ़र करें','Cancel reservation':'आरक्षण रद्द करें','Download receipt':'रसीद डाउनलोड करें','Seat reservation':'सीट आरक्षण',
 'Cancelled':'रद्द','Archived':'पुराने','Checked in':'चेक-इन हुआ','Reservation':'आरक्षण','Reserved':'आरक्षित','Stand':'स्टैंड','Row':'पंक्ति','Seat':'सीट','Entry gate':'प्रवेश द्वार','Nearest exit gate':'नज़दीकी निकास द्वार',
 'Loading QR…':'QR लोड हो रहा है…','QR unavailable. Tap Show QR to retry.':'QR उपलब्ध नहीं। QR दिखाएँ दबाकर फिर कोशिश करें।',
 'Seatzo check-in only · No venue admission':'केवल Seatzo चेक-इन · स्टेडियम में प्रवेश मान्य नहीं','No charge · Not valid for venue entry':'कोई शुल्क नहीं · स्टेडियम में प्रवेश के लिए मान्य नहीं',
 'Resume checkout':'बुकिंग जारी रखें','Hold expired':'सीट रोकने का समय समाप्त','This hold expired.':'सीट रोकने का समय समाप्त हो गया।',
 'Fan access':'दर्शक लिंक','Copy link':'लिंक कॉपी करें','Copied':'कॉपी किया','Close':'बंद करें','Switch seats?':'सीटें बदलें?','Replace hold':'सीटें बदलें','Keep current seats':'मौजूदा सीटें रखें',
 'Cancel reservation?':'आरक्षण रद्द करें?','This will release your seat.':'इससे आपकी सीट खाली हो जाएगी।','Keep ticket':'टिकट रखें','Go back':'वापस जाएँ','Cancel':'रद्द करें',
 'Seatzo · Stadium explorer':'Seatzo · स्टेडियम खोजें','Seat previews and reservations only · No payment or venue admission':'केवल सीट का पूर्वावलोकन और आरक्षण · कोई भुगतान या स्टेडियम प्रवेश नहीं',
 '3D venue preview':'3D स्टेडियम का दृश्य','Guest nickname':'अतिथि का नाम','Accept pass':'पास स्वीकार करें','Claim transfer':'ट्रांसफ़र स्वीकार करें'
 };
 const patterns=[
 [/^(0[123]) · (Guests|Extras & ID|Extras|Review)$/,m=>m[1]+' · '+copy[m[2]]],
 [/^(\d+) upcoming · All times in IST$/,m=>m[1]+' आगामी इवेंट · सभी समय IST में'],
 [/^([\d,]+) seats available$/,m=>m[1]+' सीटें उपलब्ध'],
 [/^(\d+) available$/,m=>m[1]+' उपलब्ध'],
 [/^(\d+) sections$/,m=>m[1]+' सेक्शन'],
 [/^From (₹[\d,]+)$/,m=>m[1]+' से'],
 [/^(\d+) (?:seat|seats)$/,m=>m[1]+' सीटें'],
 [/^(\d+) left$/,m=>m[1]+' बची हैं'],
 [/^(\d+) active$/,m=>m[1]+' सक्रिय'],
 [/^Opening stand (\d+)…$/,m=>'स्टैंड '+m[1]+' खुल रहा है…'],
 [/^Practice code: (\d+) · valid for 2 minutes$/,m=>'अभ्यास कोड: '+m[1]+' · 2 मिनट तक मान्य'],
 [/^(\d+)% off seats$/,m=>'सीटों पर '+m[1]+'% छूट'],
 [/^(\d+)% applied$/,m=>m[1]+'% लागू'],
 [/^(\d+) · Row (\d+) · Seat (\d+)(.*)$/,m=>m[1]+' · पंक्ति '+m[2]+' · सीट '+m[3]+m[4]],
 [/^Gate (\d+)$/,m=>'गेट '+m[1]],
 [/^Stand (\d+)$/,m=>'स्टैंड '+m[1]],
 [/^Row (\d+) · (₹[\d,]+)$/,m=>'पंक्ति '+m[1]+' · '+m[2]]
 ];
 function translate(value){
  const key=value.trim();let out=Object.hasOwn(copy,key)?copy[key]:null;
  if(!out)for(const [pattern,format] of patterns){const m=key.match(pattern);if(m){out=format(m);break}}
  return out?value.replace(key,()=>out):value
 }
 function textNode(node){
  const p=node.parentElement;
  if(!p||p.closest('script,style,textarea,[contenteditable],.passStub b')||(p.tagName==='OPTION'&&!p.hasAttribute('value')))return;
  const next=translate(node.data);if(next!==node.data)node.data=next
 }
 function attributes(el){
  for(const attr of ['aria-label','title','placeholder','alt']){
   const value=el.getAttribute(attr);if(value){const next=translate(value);if(next!==value)el.setAttribute(attr,next)}
  }
 }
 function tree(node){
  if(node.nodeType===Node.TEXT_NODE)return textNode(node);
  if(node.nodeType!==Node.ELEMENT_NODE)return;
  attributes(node);
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){const n=walker.currentNode;if(n.nodeType===Node.TEXT_NODE)textNode(n);else attributes(n)}
 }
 tree(document.body);
 new MutationObserver(changes=>{for(const change of changes){
  if(change.type==='characterData')textNode(change.target);
  else if(change.type==='attributes')attributes(change.target);
  else for(const node of change.addedNodes)tree(node)
 }}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder','alt']});
 const scope=document.createElement('small');scope.textContent='इवेंट और बुकिंग पेज हिन्दी में हैं। स्टेडियम के नाम, 3D दृश्य, PDF और बाहरी सेवाएँ मूल भाषा में हैं।';document.querySelector('footer')?.append(scope);
})();
