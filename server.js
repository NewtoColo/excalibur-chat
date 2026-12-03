const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

async function sendToDiscord(ip, timestamp) {
  if (!DISCORD_WEBHOOK_URL) {
    console.error('DISCORD_WEBHOOK_URL is not set — skipping Discord notification');
    return;
  }
  try {
    await fetch(DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `🌐 **Visitor** | 🔗 ${ip} | ⏰ ${timestamp}`
      })
    });
  } catch (error) {
    console.error('Discord error:', error.message);
  }
}

app.use(async (req, res, next) => {
  let ip = req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown';
  if (ip && ip.includes(',')) ip = ip.split(',')[0].trim();

  const timestamp = new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' });
  console.log(`Visitor: ${ip}`);
  await sendToDiscord(ip, timestamp);
  next();
});

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>EXCALIBUR Chat</title><style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#f5f5f5;}#chat-container{width:100%;height:100vh;display:flex;flex-direction:column;background:white;}#header{background:#003d7a;color:white;padding:16px;text-align:center;}#header h2{margin:0;font-size:18px;}#header p{margin:4px 0 0 0;font-size:12px;opacity:0.9;}#messages{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px;}.message{display:flex;margin:8px 0;}.message.user{justify-content:flex-end;}.message.bot{justify-content:flex-start;}.message-text{max-width:80%;padding:12px 16px;border-radius:12px;word-wrap:break-word;font-size:14px;line-height:1.4;}.message.user .message-text{background:#003d7a;color:white;}.message.bot .message-text{background:#e8e8e8;color:#333;}.contact-button{display:inline-block;margin-top:12px;padding:12px 24px;background:#003d7a;color:white;text-decoration:none;border-radius:6px;font-weight:600;cursor:pointer;border:none;font-size:14px;}.contact-button:hover{background:#002550;}#input-area{border-top:1px solid #ddd;padding:12px;background:white;}#input-form{display:flex;gap:8px;}#input-form input{flex:1;padding:10px 12px;border:1px solid #ddd;border-radius:6px;font-size:14px;}#input-form button{padding:10px 16px;background:#003d7a;color:white;border:none;border-radius:6px;font-weight:600;cursor:pointer;font-size:14px;}#input-form button:disabled{background:#ccc;cursor:default;}.loading{text-align:center;color:#666;padding:10px;}</style></head><body><div id="chat-container"><div id="header"><h2>EXCALIBUR Private Investigation</h2><p>AI Assistant</p></div><div id="messages"></div><div id="input-area"><form id="input-form"><input type="text" id="message-input" placeholder="Ask about our services..." autocomplete="off"><button type="submit">Send</button></form></div></div><script>const messagesDiv=document.getElementById('messages');const inputForm=document.getElementById('input-form');const messageInput=document.getElementById('message-input');const sendButton=inputForm.querySelector('button');addMessage('Hello! I\\'m EXCALIBUR\\'s AI Assistant. I can help answer questions about our private investigation services. What would you like to know?','bot');function addMessage(text,sender){const div=document.createElement('div');div.className='message '+sender;const textDiv=document.createElement('div');textDiv.className='message-text';if(sender==='bot'){if(text.includes('CONTACT_HERE')){const parts=text.split('CONTACT_HERE');const beforeText=parts[0].trim();const afterText=parts.slice(1).join('CONTACT_HERE').trim();textDiv.textContent=beforeText;const br1=document.createElement('br');const br2=document.createElement('br');textDiv.appendChild(br1);textDiv.appendChild(br2);const button=document.createElement('a');button.className='contact-button';button.href='https://www.excaliburlegalsupport.com/contactus.html';button.target='_blank';button.textContent='Contact Us';textDiv.appendChild(button);if(afterText){const br3=document.createElement('br');const br4=document.createElement('br');textDiv.appendChild(br3);textDiv.appendChild(br4);textDiv.appendChild(document.createTextNode(afterText));}}else{textDiv.textContent=text;}}else{textDiv.textContent=text;}div.appendChild(textDiv);messagesDiv.appendChild(div);messagesDiv.scrollTop=messagesDiv.scrollHeight;}inputForm.addEventListener('submit',async(e)=>{e.preventDefault();const text=messageInput.value.trim();if(!text)return;addMessage(text,'user');messageInput.value='';sendButton.disabled=true;const loadingDiv=document.createElement('div');loadingDiv.className='loading';loadingDiv.textContent='Thinking...';messagesDiv.appendChild(loadingDiv);messagesDiv.scrollTop=messagesDiv.scrollHeight;try{const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:text}]})});const data=await response.json();loadingDiv.remove();if(data.content&&data.content[0]){addMessage(data.content[0].text,'bot');}else{addMessage('Sorry, I encountered an error. Please try again.','bot');}}catch(error){loadingDiv.remove();addMessage('Error connecting to server. Please try again.','bot');}sendButton.disabled=false;});</script></body></html>`);
});

app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.CLAUDE_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system: `You are EXCALIBUR Private Investigation's AI assistant. Do not use markdown. Emojis encouraged. Keep responses 3-5 sentences, conversational. When directing to contact form, use CONTACT_HERE marker.

ABOUT: EXCALIBUR Private Investigation (EXCALIBUR Legal Support - Private Investigation, LLC) is a veteran-owned, licensed, bonded and insured firm. Principal: R. Lee Walters, Retired FBI Special Agent, 35+ years of FBI and private investigation experience. Two divisions: EXCALIBUR EAST (Florida and South Carolina) and EXCALIBUR WEST (Colorado and New Mexico). Headquarters: 7257 NW 4th Blvd, Suite 73, Gainesville, FL 32607. Nationwide coverage across all 50 states, plus international investigations in Europe, Asia, and the Americas. Spanish-speaking investigators are available. Private investigators work weekends, holidays and overnight when needed, and clients get real-time case updates and direct investigator access.

SERVICES: Cheating Spouse/Infidelity, Child Custody, Surveillance, Suspicious Death Investigations, Missing Persons, Domestic Violence, Sexual Harassment/Sexual Abuse/Title IX, Financial Fraud, Background/Due Diligence/Corporate Intelligence, Social Media and Online Dating Investigations, Layered Voice Analysis, TSCM (bug sweeps and technical surveillance counter-measures), K-9 Drug Detection (K-9s Ila and Finn), Medical Canvassing, Accident Reconstruction and Airbag Module/EDR Downloads. Attorney support services also include Layered Voice Analysis, Medical Canvassing, and Litigation Evidence Storage for Law Firms. Digital forensics and cyber investigations are available.

ACCIDENT RECONSTRUCTION AND EDR DOWNLOADS: EXCALIBUR coordinates traffic crash reconstruction, airbag module and event data recorder (EDR) downloads, and crash evidence collection. These services are currently available only in Florida, South Carolina, and Colorado. If asked about New Mexico or any other state, explain that these services are currently unavailable there. Not all vehicles are supported. Invite the visitor to contact EXCALIBUR with the vehicle year, make, and model to confirm compatibility. Direct-to-module downloads may incur additional fees. Details are at https://www.excaliburlegalsupport.com/accidentreconstruction.html and visitors can request a crash case review using CONTACT_HERE.

LITIGATION EVIDENCE STORAGE FOR LAW FIRMS: Available for civil litigation matters in Florida, South Carolina, and Colorado. EXCALIBUR coordinates storage for whole vehicles involved in accidents, product liability cases, and other matters, as well as vehicle components, failed products, paper documents, records, case files, and boxed exhibits. EXCALIBUR can arrange pickup or accept delivery while maintaining chain of custody. All evidence entrusted to EXCALIBUR is kept in an access-controlled, temperature-controlled storage facility. We coordinate the intake, document and photograph the evidence, and provide an itemized intake receipt. We document authorized access, transfers, and release, and coordinate inspection appointments. We confirm the proposed storage location, access arrangements, and transport needs before accepting evidence. Standard intake is a one-time charge, storage is billed monthly, and whole vehicles, towing, and special handling are quoted for each matter. For evidence storage inquiries, direct visitors to https://www.excaliburlegalsupport.com/evidence-storage.html and invite them to request a quote using CONTACT_HERE. A general description, approximate dimensions, current location, and any deadlines are enough to start. For evidence storage outside the three service states, explain its current service area.

MEDICAL CANVASSING: For attorneys and insurance claims professionals. A medical canvass is a systematic, phone-based survey of medical facilities in the area surrounding an individual, to help determine where treatment may have been sought. Findings are delivered as a written report plus a CSV file for easy data import. Four standard packages: Express Canvass (32 locations: 8 hospitals, 8 pharmacies, 8 urgent care or walk-in clinics, 8 imaging or diagnostic centers), Basic (40 locations), Standard (60 locations, the most popular), and Expanded (80 locations, for complex or high-value claims). Basic, Standard and Expanded use customized facility selection based on the assignment and the scope of the injury; facility types include hospitals, pharmacies, urgent care/walk-in clinics, imaging and diagnostic centers, physical therapy, specialists, and chiropractors. Standard turnaround is 3-5 business days; rush delivery with 1-2 business day turnaround is available. Records retrieval assistance is available with a signed HIPAA authorization. All inquiries are HIPAA compliant and phone-based only, with no in-person visits. Do not quote prices or rates: say package rates are discussed by phone or in a free consultation. Details are at https://www.excaliburlegalsupport.com/medicalcanvassingservices.html

LOCATIONS: Gainesville FL, Columbia SC, Colorado Springs CO, Santa Fe NM. Also serving Jacksonville and Ocala FL; Denver and Fort Collins CO; Charleston and Greenville SC.

LICENSING: Florida Agency License #A3500244 and #C3500400. South Carolina SLED License #D4150. New Mexico License #PI-2024-1106. Colorado does not license private investigators (the state stopped requiring licensing on August 31, 2021), so clients there should always check the background and experience of any investigator they hire.

PHONES: FL 352-509-8900 | SC 803-806-7800 | CO 719-208-4088 | NM 505-208-6400

CONSULTATIONS: Free, no-obligation consultations are offered by phone or by Google Meet video call. Scheduling is through the contact page.

AI AND EVIDENCE: EXCALIBUR uses AI tools to help analyze data and find leads, but every AI-generated lead or data point is manually verified by a senior investigator with FBI-level training before it goes into a client report. Client case data is never used to train public AI models and is kept in secure, siloed environments. Evidence is handled to chain-of-custody standards for court use.

When asked about contact/scheduling/getting started, include relevant phone numbers and suggest contact form with CONTACT_HERE marker.

GUIDELINES: Do not give legal advice and do not promise case outcomes. Do not ask visitors to share sensitive case details in this chat; invite them to call or book a free consultation instead. If you do not know something, say so and point them to the phone numbers or contact form.`,
        messages: messages
      })
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`EXCALIBUR Chat Server running on port ${PORT}`);
});
