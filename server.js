import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));
const dataDir = path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'store.json');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const initial = {
  opportunities: [
    { id: 'op-1', title: '52-Week Savings Challenge Workbook', audience: 'Adults building savings habits', problem: 'People need a simple visual structure to save consistently.', type: 'Workbook', score: 82, status: 'Researching', notes: 'Validate search demand, competitor reviews, and challenge variations.' },
    { id: 'op-2', title: 'Paycheck Budget Planner', audience: 'Hourly workers and paycheck-to-paycheck households', problem: 'Monthly budgets can be hard to manage when income arrives weekly or biweekly.', type: 'Planner', score: 76, status: 'Idea', notes: 'Explore weekly, biweekly, and irregular-income layouts.' },
    { id: 'op-3', title: 'Debt Payoff Progress Tracker', audience: 'People actively paying down consumer debt', problem: 'Progress is difficult to visualize and maintain motivation.', type: 'Tracker', score: 74, status: 'Idea', notes: 'Compare snowball and avalanche tracking formats without giving individualized financial advice.' }
  ],
  books: [],
  settings: { model: process.env.OPENAI_MODEL || 'gpt-6', monthlyCap: '5', imprint: 'Ultimate Empire Print', market: 'Amazon US', keyConfigured: Boolean(process.env.OPENAI_API_KEY) },
  activity: [{ id: 'a-1', message: 'Publishing workspace initialized', at: new Date().toISOString() }],
  automation: { paused: true, jobs: [], runs: [], usage: [] }
};
function load(){ try { return JSON.parse(fs.readFileSync(dataFile, 'utf8')); } catch { fs.writeFileSync(dataFile, JSON.stringify(initial,null,2)); return structuredClone(initial); } }
let store = load();
store.automation ||= { paused: true, jobs: [], runs: [], usage: [] };
store.automation.jobs ||= []; store.automation.runs ||= []; store.automation.usage ||= [];
store.analytics ||= { sales: [], expenses: [], imports: [] }; store.analytics.sales ||= []; store.analytics.expenses ||= []; store.analytics.imports ||= [];

for (const job of store.automation.jobs) { if (job.status === 'running') { job.status = 'queued'; job.lastError = 'Previous run was interrupted by a server restart; queued for recovery.'; } }
for (const item of store.opportunities) { item.evidence ||= []; item.factors ||= {demand:2.5,competition:2.5,gap:2.5,audience:2.5,monetization:2.5,feasibility:2.5}; }
function save(){ fs.writeFileSync(dataFile, JSON.stringify(store,null,2)); }
function log(message){ store.activity.unshift({ id: `a-${Date.now()}`, message, at: new Date().toISOString() }); store.activity = store.activity.slice(0,50); save(); }
function analyticsSummary(){
 const sales=store.analytics.sales||[], expenses=store.analytics.expenses||[];
 const totalUnits=sales.reduce((n,x)=>n+(Number(x.units)||0)-(Number(x.returns)||0),0);
 const royalties=sales.reduce((n,x)=>n+(Number(x.royalties)||0),0);
 const costsUSD=expenses.filter(x=>(x.currency||'USD')==='USD').reduce((n,x)=>n+(Number(x.amount)||0),0); const costsNGN=expenses.filter(x=>x.currency==='NGN').reduce((n,x)=>n+(Number(x.amount)||0),0); const costs=costsUSD+costsNGN;
 const perBook={};
 for(const book of store.books){perBook[book.id]={bookId:book.id,title:book.title,units:0,royalties:0,expenses:0,net:0,records:0};}
 for(const row of sales){const k=row.bookId||'unmatched';perBook[k] ||= {bookId:k,title:row.title||'Unmatched book',units:0,royalties:0,expenses:0,net:0,records:0};perBook[k].units+=(Number(row.units)||0)-(Number(row.returns)||0);perBook[k].royalties+=Number(row.royalties)||0;perBook[k].records++;}
 for(const exp of expenses){const k=exp.bookId||'general';perBook[k] ||= {bookId:k,title:exp.bookId? 'Book expense':'General expenses',units:0,royalties:0,expenses:0,net:0,records:0};if((exp.currency||'USD')==='USD')perBook[k].expensesUSD=(perBook[k].expensesUSD||0)+(Number(exp.amount)||0);else perBook[k].expensesNGN=(perBook[k].expensesNGN||0)+(Number(exp.amount)||0);}
 for(const b of Object.values(perBook)){b.expensesUSD=b.expensesUSD||0;b.expensesNGN=b.expensesNGN||0;b.net=b.royalties-b.expensesUSD;}
 const byMonth={};for(const row of sales){const month=(row.month||row.date||row.importedAt||'').slice(0,7)||'Unknown';byMonth[month] ||= {month,units:0,royalties:0};byMonth[month].units+=(Number(row.units)||0)-(Number(row.returns)||0);byMonth[month].royalties+=Number(row.royalties)||0;}
 return {totalUnits,royalties,expenses:costsUSD,expensesNGN:costsNGN,net:royalties-costsUSD,books:Object.values(perBook).sort((a,b)=>b.royalties-b.royalties),months:Object.values(byMonth).sort((a,b)=>a.month.localeCompare(b.month)),salesCount:sales.length,expenseCount:expenses.length,imports:store.analytics.imports||[]};
}
function csvParse(text){const rows=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}else if(c==='"')quoted=true;else if(c===','){row.push(field);field='';}else if(c==='\n'){row.push(field.replace(/\r$/,''));field='';if(row.some(v=>v.trim()))rows.push(row);row=[];}else field+=c;}row.push(field.replace(/\r$/,''));if(row.some(v=>v.trim()))rows.push(row);if(!rows.length)return [];const headers=rows.shift().map(h=>h.trim().toLowerCase().replace(/[^a-z0-9]+/g,''));return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,(r[i]||'').trim()])));}
function pick(row,names){for(const n of names){if(row[n]!==undefined&&row[n]!=='' )return row[n];}return '';}
function parseMoney(v){const n=Number(String(v||'').replace(/[$,\s]/g,''));return Number.isFinite(n)?n:0;}
function bookMatch(row){const asin=pick(row,['asin','asin1','productid']);const isbn=pick(row,['isbn','isbn13']);const title=pick(row,['title','booktitle','titlename','producttitle']);return store.books.find(b=>asin&&String(b.asin||b.pubMetadata?.asin||'').toLowerCase()===asin.toLowerCase()||isbn&&String(b.isbn||b.pubMetadata?.isbn||'').replace(/[-\s]/g,'')===isbn.replace(/[-\s]/g,'')||title&&b.title.toLowerCase()===title.toLowerCase())||null;}
app.get('/api/analytics', (req,res)=>res.json(analyticsSummary()));
app.post('/api/analytics/sales', (req,res)=>{const r=req.body||{};const title=String(r.title||'').trim();if(!title)return res.status(400).json({error:'Book title is required'});const b=store.books.find(x=>x.id===r.bookId)||store.books.find(x=>x.title.toLowerCase()===title.toLowerCase());const row={id:`sale-${Date.now()}`,bookId:b?.id||r.bookId||'',title:b?.title||title,month:String(r.month||new Date().toISOString().slice(0,7)).slice(0,7),marketplace:r.marketplace||'Amazon US',format:r.format||'Paperback',units:Number(r.units)||0,returns:Number(r.returns)||0,royalties:Number(r.royalties)||0,pageReads:Number(r.pageReads)||0,source:'manual',importedAt:new Date().toISOString()};store.analytics.sales.push(row);save();log(`Added sales record for ${row.title}`);res.json(row);});
app.post('/api/analytics/expenses',(req,res)=>{const r=req.body||{};const amount=Number(r.amount);if(!r.description?.trim()||!Number.isFinite(amount)||amount<0)return res.status(400).json({error:'Expense description and non-negative amount are required'});const b=store.books.find(x=>x.id===r.bookId);const exp={id:`expense-${Date.now()}`,bookId:b?.id||'',description:r.description.trim(),category:r.category||'Other',amount,currency:r.currency||'USD',date:r.date||new Date().toISOString().slice(0,10),createdAt:new Date().toISOString()};store.analytics.expenses.unshift(exp);save();log(`Recorded expense: ${exp.description}`);res.json(exp)});
app.post('/api/analytics/import-csv',(req,res)=>{const csv=String(req.body?.csv||'');if(!csv.trim())return res.status(400).json({error:'CSV content is required'});const rows=csvParse(csv);if(!rows.length)return res.status(400).json({error:'CSV contains no data rows'});const batchId=`import-${Date.now()}`;let imported=0,skipped=0,unmatched=0;const seen=new Set((store.analytics.sales||[]).map(x=>x.importKey).filter(Boolean));for(const row of rows){const book=bookMatch(row);const title=pick(row,['title','booktitle','titlename','producttitle'])||book?.title||'Unmatched book';const key=[pick(row,['asin','asin1']),pick(row,['isbn','isbn13']),pick(row,['date','month','reportdate']),pick(row,['marketplace','marketplaceid']),pick(row,['format','producttype']),pick(row,['units','unitsordered','orders']),pick(row,['royalties','royalty','royaltyamount'])].join('|');if(seen.has(key)){skipped++;continue;}const monthRaw=pick(row,['month','date','reportdate']);const month=monthRaw?monthRaw.slice(0,7):new Date().toISOString().slice(0,7);const sales={id:`sale-${Date.now()}-${imported}`,importKey:key,batchId,bookId:book?.id||'',title,month,marketplace:pick(row,['marketplace','marketplaceid'])||'Amazon',format:pick(row,['format','producttype'])||'Unknown',units:parseMoney(pick(row,['units','unitsordered','orders','unitssold'])),returns:parseMoney(pick(row,['returns','unitsreturned'])),royalties:parseMoney(pick(row,['royalties','royalty','royaltyamount','netroyalties'])),pageReads:parseMoney(pick(row,['pagereads','kenppagesread'])),source:'csv',importedAt:new Date().toISOString()};if(!book)unmatched++;store.analytics.sales.push(sales);seen.add(key);imported++;}const record={id:batchId,filename:String(req.body?.filename||'sales.csv'),rows:rows.length,imported,skipped,unmatched,at:new Date().toISOString()};store.analytics.imports.unshift(record);save();log(`Imported ${imported} sales rows from CSV (${skipped} duplicates skipped)`);res.json(record);});
app.get('/api/analytics/export.csv',(req,res)=>{const rows=store.analytics.sales||[];const headers=['title','month','marketplace','format','units','returns','royalties','pageReads','source'];const escCsv=v=>`"${String(v??'').replace(/"/g,'""')}"`;const body=[headers.join(','),...rows.map(r=>headers.map(h=>escCsv(r[h])).join(','))].join('\r\n');res.setHeader('Content-Type','text/csv');res.setHeader('Content-Disposition','attachment; filename="ultimate-empire-sales.csv"');res.send(body);});
app.get('/api/analytics/report',(req,res)=>{const d=analyticsSummary();const month=new Date().toISOString().slice(0,7);const m=d.months.find(x=>x.month===month)||{month,units:0,royalties:0};const top=d.books.slice(0,5);const text=`ULTIMATE EMPIRE PRINT — MONTHLY REPORT\nMonth: ${month}\nCatalog units (net): ${d.totalUnits}\nRoyalties to date: $${d.royalties.toFixed(2)}\nRecorded USD expenses: $${d.expenses.toFixed(2)}\nRecorded NGN expenses: ₦${d.expensesNGN.toFixed(2)}\nEstimated net (USD royalties less USD expenses only): $${d.net.toFixed(2)}\nCurrent month units: ${m.units}\nCurrent month royalties: $${m.royalties.toFixed(2)}\n\nTOP BOOKS\n${top.map((b,i)=>`${i+1}. ${b.title} | ${b.units} units | $${b.royalties.toFixed(2)} royalties | $${b.net.toFixed(2)} net`).join('\n')||'No sales records yet.'}\n\nNote: Estimates use the records imported or manually entered in this app. They are not live KDP account data.`;res.setHeader('Content-Type','text/plain; charset=utf-8');res.setHeader('Content-Disposition',`attachment; filename="uep-report-${month}.txt"`);res.send(text);});
app.get('/api/state', (req,res)=>res.json({ ...store, settings: { ...store.settings, keyConfigured: Boolean(process.env.OPENAI_API_KEY) } }));
app.post('/api/opportunities', (req,res)=>{
 const {title,audience='',problem='',type='Planner',notes=''}=req.body||{};
 if(!title?.trim()) return res.status(400).json({error:'Title is required'});
 const item={id:`op-${Date.now()}`,title:title.trim(),audience,problem,type,notes,score:Math.max(0,Math.min(100,Number(req.body.score)||50)),status:'Idea'};
 store.opportunities.unshift(item); log(`Added opportunity: ${item.title}`); res.json(item);
});
app.patch('/api/opportunities/:id', (req,res)=>{
 const item=store.opportunities.find(x=>x.id===req.params.id); if(!item)return res.status(404).json({error:'Opportunity not found'});
 Object.assign(item,req.body); save(); res.json(item);
});
app.post('/api/opportunities/:id/evidence',(req,res)=>{
 const item=store.opportunities.find(x=>x.id===req.params.id); if(!item)return res.status(404).json({error:'Opportunity not found'});
 const {source='',url='',observation='',signal='neutral'}=req.body||{};
 if(!source.trim()||!observation.trim())return res.status(400).json({error:'Source and observation are required'});
 if(url && !/^https?:\/\//i.test(url))return res.status(400).json({error:'Evidence URL must start with http:// or https://'});
 item.evidence=item.evidence||[]; const evidence={id:`ev-${Date.now()}`,source:source.trim(),url:url.trim(),observation:observation.trim(),signal,addedAt:new Date().toISOString()}; item.evidence.unshift(evidence); save(); log(`Added market evidence for: ${item.title}`); res.json(evidence);
});
app.post('/api/opportunities/:id/score',(req,res)=>{
 const item=store.opportunities.find(x=>x.id===req.params.id); if(!item)return res.status(404).json({error:'Opportunity not found'});
 const keys=['demand','competition','gap','audience','monetization','feasibility']; const weights={demand:25,competition:20,gap:20,audience:15,monetization:10,feasibility:10}; const factors={};
 for(const key of keys){const value=Number(req.body?.[key]);if(!Number.isFinite(value)||value<0||value>5)return res.status(400).json({error:`${key} must be between 0 and 5`});factors[key]=value;}
 const score=Math.round(keys.reduce((sum,key)=>sum+(factors[key]/5)*weights[key],0)); item.factors=factors;item.score=score;item.scoreUpdatedAt=new Date().toISOString();item.scoreMethod='weighted-evidence-v1';save();log(`Re-scored opportunity (${score}/100): ${item.title}`);res.json({score,factors,weights});
});
app.delete('/api/opportunities/:id', (req,res)=>{store.opportunities=store.opportunities.filter(x=>x.id!==req.params.id);log('Removed an opportunity');res.json({ok:true});});
app.post('/api/books', (req,res)=>{
 const {title='Untitled Book',type='Workbook',audience='',status='Concept',description=''}=req.body||{};
 const book={id:`book-${Date.now()}`,title,type,audience,status,description,createdAt:new Date().toISOString(),manuscript:'',outline:'',metadata:{},quality:null};
 store.books.unshift(book); log(`Created book workspace: ${title}`); res.json(book);
});
app.get('/api/books/:id', (req,res)=>{const book=store.books.find(b=>b.id===req.params.id);if(!book)return res.status(404).json({error:'Book not found'});res.json(book);});
app.patch('/api/books/:id', (req,res)=>{const book=store.books.find(b=>b.id===req.params.id);if(!book)return res.status(404).json({error:'Book not found'});Object.assign(book,req.body);save();res.json(book);});
app.delete('/api/books/:id', (req,res)=>{store.books=store.books.filter(b=>b.id!==req.params.id);log('Deleted a book workspace');res.json({ok:true});});
app.post('/api/books/:id/qa',(req,res)=>{
 const book=store.books.find(b=>b.id===req.params.id);if(!book)return res.status(404).json({error:'Book not found'});
 const manuscript=String(req.body?.manuscript??book.manuscript??'');
 const words=manuscript.trim()?manuscript.trim().split(/\s+/).length:0;
 const headings=(manuscript.match(/^#{1,6}\s+.+$/gm)||[]).length;
 const blocks=manuscript.split(/\n\s*\n/).filter(x=>x.trim());
 const normalized=blocks.map(x=>x.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()).filter(x=>x.length>80);
 const seen=new Set();let duplicateBlocks=0;for(const block of normalized){if(seen.has(block))duplicateBlocks++;seen.add(block)}
 const placeholders=(manuscript.match(/\b(TODO|TBD|INSERT HERE|PLACEHOLDER|[\[<]ADD .*?[\]>])\b/gi)||[]).length;
 const filler=(manuscript.match(/\b(important to note|in conclusion|it.s important to|in today.s world|delve into|game changer)\b/gi)||[]).length;
 const hasIntro=/\b(introduction|getting started|how to use this book)\b/i.test(manuscript);
 const hasConclusion=/\b(conclusion|next steps|your next step|final thoughts)\b/i.test(manuscript);
 const hasSources=/\b(references|sources|further reading|works cited)\b/i.test(manuscript);
 const checks=[
  {name:'Manuscript contains substantive text',pass:words>=300,detail:`${words} words`,weight:10,block:words<100},
  {name:'Structured headings',pass:headings>=3,detail:`${headings} headings`,weight:10},
  {name:'Content depth',pass:blocks.length>=8,detail:`${blocks.length} content blocks`,weight:10},
  {name:'Introduction or usage guidance',pass:hasIntro,detail:hasIntro?'Detected':'Not detected',weight:8},
  {name:'Conclusion or next steps',pass:hasConclusion,detail:hasConclusion?'Detected':'Not detected',weight:7},
  {name:'No unresolved placeholders',pass:placeholders===0,detail:`${placeholders} possible placeholders`,weight:10,block:placeholders>0},
  {name:'Low exact paragraph duplication',pass:duplicateBlocks===0,detail:`${duplicateBlocks} repeated long blocks`,weight:10,block:duplicateBlocks>0},
  {name:'Limited generic filler phrases',pass:filler<=4,detail:`${filler} phrase matches`,weight:5},
  {name:'Source section for factual claims',pass:hasSources,detail:hasSources?'Detected':'No source section detected; review factual claims',weight:10},
  {name:'Minimum draft length',pass:words>=1500,detail:`${words} words; target depends on product format`,weight:10},
  {name:'Human originality review',pass:false,detail:'Required: automated checks cannot establish originality or copyright safety',weight:5,block:true},
  {name:'Human factual and financial review',pass:false,detail:'Required: verify claims, examples, formulas, and financial guidance',weight:5,block:true}
 ];
 const score=checks.reduce((sum,c)=>sum+(c.pass?c.weight:0),0);
 const blockers=checks.filter(c=>c.block&&!c.pass).map(c=>c.name);
 const report=`ADVANCED QUALITY REPORT — ${new Date().toLocaleString()}\n\nAutomated readiness score: ${score}/100\nWords: ${words} | Headings: ${headings} | Content blocks: ${blocks.length}\n\n${checks.map(c=>`${c.pass?'[PASS]':'[REVIEW]'} ${c.name} (${c.weight} pts) — ${c.detail}`).join('\n')}\n\nPUBLISHING GATE: ${blockers.length?'BLOCKED — human review and/or blocker resolution required':'Automated checks passed; human approval still required.'}\n\nLIMITATIONS: This report does not prove originality, authenticate citations, verify live market demand, establish legal/KDP compliance, or assess reader usefulness. It cannot replace a qualified human editor. A score is a triage aid, not a publication guarantee.`;
 book.qaReport=report;book.qaSummary={words,headings,blocks:blocks.length,score,total:100,passed:checks.filter(c=>c.pass).length,checks,blockers,publicationGate:blockers.length?'blocked':'human-review-required',checkedAt:new Date().toISOString()};save();log(`Ran advanced quality checks for: ${book.title}`);res.json({report,summary:book.qaSummary});
});
app.post('/api/books/:id/math-check',(req,res)=>{
 const book=store.books.find(b=>b.id===req.params.id);if(!book)return res.status(404).json({error:'Book not found'});
 const checks=Array.isArray(req.body?.checks)?req.body.checks:[];if(!checks.length||checks.length>100)return res.status(400).json({error:'Provide between 1 and 100 calculation checks.'});
 const results=checks.map((c,i)=>{const tolerance=Number.isFinite(Number(c.tolerance))?Math.max(0,Number(c.tolerance)):0.01;let calculated=null,expected=Number(c.expected),valid=Number.isFinite(expected),detail='';
  if(c.type==='sum'&&Array.isArray(c.values)&&c.values.length){const nums=c.values.map(Number);valid=valid&&nums.every(Number.isFinite);calculated=valid?nums.reduce((a,b)=>a+b,0):null;}
  else if(c.type==='savings'){const weekly=Number(c.weekly),weeks=Number(c.weeks);valid=valid&&Number.isFinite(weekly)&&weekly>=0&&Number.isInteger(weeks)&&weeks>0;calculated=valid?weekly*weeks:null;}
  else if(c.type==='percentage'){const part=Number(c.part),total=Number(c.total);valid=valid&&Number.isFinite(part)&&Number.isFinite(total)&&total!==0;calculated=valid?(part/total)*100:null;}
  else {valid=false;detail='Supported types: sum, savings, percentage.';}
  const passed=valid&&Math.abs(calculated-expected)<=tolerance;return {index:i+1,label:String(c.label||`Calculation ${i+1}`),type:c.type,calculated,expected,passed,detail:detail||(!valid?'Invalid inputs':passed?'Within tolerance':`Difference: ${(calculated-expected).toFixed(4)}`)};
 });
 const result={total:results.length,passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length,results,checkedAt:new Date().toISOString(),note:'Checks validate only the arithmetic represented by the supplied inputs. They do not prove that the source figures, assumptions, tax treatment, interest method, or workbook instructions are correct.'};
 book.mathReport=result;save();log(`Validated workbook calculations for: ${book.title}`);res.json(result);
});
app.post('/api/ai', async (req,res)=>{
 if(!process.env.OPENAI_API_KEY) return res.status(400).json({error:'OpenAI API key is not configured. Add it to the .env file, then restart the server.'});
 const {prompt,task='general'}=req.body||{}; if(!prompt?.trim())return res.status(400).json({error:'Prompt is required'});
 try{
  const budget=budgetState(); if(budget.ratesConfigured&&budget.spent>=budget.cap)return res.status(429).json({error:'Monthly API budget cap reached.'});
  const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||store.settings.model||'gpt-6',input:[{role:'system',content:[{type:'input_text',text:'You are an expert nonfiction publishing strategist, editor, and workbook designer for Project Ultimate Empire Print. Create genuinely useful, original, accurate, reader-first content. Avoid filler, unsupported claims, plagiarism, and misleading financial promises. For financial planner books, provide general educational organization tools, not personalized investment, legal, or tax advice. Use clear US English. Output clean structured Markdown.'}]},{role:'user',content:[{type:'input_text',text:`Task: ${task}\n\n${prompt}`}]}]})});
  const data=await response.json(); if(!response.ok) return res.status(response.status).json({error:data?.error?.message||'OpenAI API request failed'});
  const output=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
  const u=data.usage||{}, rates=configuredRates(); const it=Number(u.input_tokens)||0, ot=Number(u.output_tokens)||0; const cost=rates.input>0&&rates.output>0?(it*rates.input+ot*rates.output)/1000000:0; store.automation.usage.unshift({at:new Date().toISOString(),task,inputTokens:it,outputTokens:ot,cost,model:data.model||store.settings.model}); save();
  log(`AI task completed: ${task}`); res.json({output,usage:{inputTokens:it,outputTokens:ot,estimatedCost:cost}});
 }catch(e){res.status(500).json({error:e.message||'AI request failed'});}
});

// Phase 7: persistent local job scheduler. Jobs never publish to KDP.
function monthUsage(){const prefix=new Date().toISOString().slice(0,7);return store.automation.usage.filter(x=>String(x.at).slice(0,7)===prefix).reduce((a,x)=>a+(Number(x.cost)||0),0)}
function configuredRates(){return {input:Number(process.env.OPENAI_INPUT_USD_PER_MILLION||store.settings.inputRate||0),output:Number(process.env.OPENAI_OUTPUT_USD_PER_MILLION||store.settings.outputRate||0)}}
function budgetState(){const rates=configuredRates(),cap=Number(store.settings.monthlyCap)||5;return {spent:monthUsage(),cap,ratesConfigured:rates.input>0&&rates.output>0,remaining:Math.max(0,cap-monthUsage())}}
async function executeAutomationJob(job){
 const run={id:`run-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,jobId:job.id,name:job.name,status:'running',startedAt:new Date().toISOString(),attempt:job.attempts+1};
 store.automation.runs.unshift(run);store.automation.runs=store.automation.runs.slice(0,100);job.status='running';job.attempts++;job.lastStartedAt=run.startedAt;save();
 try{
  if(!process.env.OPENAI_API_KEY) throw new Error('OpenAI API key is not configured.');
  const budget=budgetState(); if(budget.ratesConfigured&&budget.spent>=budget.cap) throw new Error('Monthly API budget cap reached. Automation paused until the next month or a budget adjustment.');
  const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||store.settings.model||'gpt-6',input:[{role:'system',content:[{type:'input_text',text:'You are the research and publishing operations assistant for Project Ultimate Empire Print. Do not invent live marketplace data, sales, rankings, reviews, citations, or search volumes. Clearly label hypotheses and research tasks. Do not publish or claim to publish anything. Use concise structured Markdown.'}]},{role:'user',content:[{type:'input_text',text:job.prompt}]}]})});
  const data=await response.json();if(!response.ok)throw new Error(data?.error?.message||'OpenAI API request failed');
  const output=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
  const usage=data.usage||{};const rates=configuredRates();const inputTokens=Number(usage.input_tokens)||0,outputTokens=Number(usage.output_tokens)||0;
  const cost=rates.input>0&&rates.output>0?(inputTokens*rates.input+outputTokens*rates.output)/1000000:0;
  store.automation.usage.unshift({at:new Date().toISOString(),jobId:job.id,runId:run.id,inputTokens,outputTokens,cost,model:data.model||store.settings.model});
  run.status='completed';run.output=output;run.finishedAt=new Date().toISOString();run.usage={inputTokens,outputTokens,estimatedCost:cost};
  job.status='completed';job.lastOutput=output;job.lastFinishedAt=run.finishedAt;job.lastError='';
  log(`Automation completed: ${job.name}`);
 }catch(err){
  run.status='failed';run.error=String(err.message||err);run.finishedAt=new Date().toISOString();
  job.lastError=run.error;job.status=job.attempts<job.maxAttempts?'retry_wait':'failed';job.nextRetryAt=job.status==='retry_wait'?new Date(Date.now()+Math.min(60,2**job.attempts)*60000).toISOString():null;
  log(`Automation failed: ${job.name} — ${run.error}`);
 }finally{
  if(job.status==='completed'||job.status==='failed'){job.nextRunAt=job.enabled?new Date(Date.now()+job.intervalMinutes*60000).toISOString():null;job.attempts=0;}
  save();
 }
}
let workerBusy=false;
async function automationTick(){
 if(workerBusy||store.automation.paused)return;
 const now=Date.now();
 const due=store.automation.jobs.find(j=>j.enabled&&((j.status==='queued')||(j.status==='retry_wait'&&j.nextRetryAt&&Date.parse(j.nextRetryAt)<=now)||(!j.nextRunAt&&j.status!=='running')||(j.nextRunAt&&Date.parse(j.nextRunAt)<=now)));
 if(!due)return;
 workerBusy=true;try{await executeAutomationJob(due)}finally{workerBusy=false}
}
setInterval(()=>{automationTick().catch(()=>{});},15000).unref?.();
app.get('/api/automation', (req,res)=>res.json({automation:store.automation,budget:budgetState()}));
app.post('/api/automation/pause',(req,res)=>{store.automation.paused=true;save();log('Automation paused');res.json({paused:true})});
app.post('/api/automation/resume',(req,res)=>{store.automation.paused=false;save();log('Automation resumed');res.json({paused:false})});
app.post('/api/automation/jobs',(req,res)=>{
 const {name,prompt,intervalMinutes=1440,maxAttempts=3}=req.body||{};
 if(!String(name||'').trim()||!String(prompt||'').trim())return res.status(400).json({error:'Job name and prompt are required.'});
 const interval=Math.max(60,Math.min(10080,Number(intervalMinutes)||1440));
 const job={id:`job-${Date.now()}`,name:String(name).trim().slice(0,100),prompt:String(prompt).trim().slice(0,12000),intervalMinutes:interval,maxAttempts:Math.max(1,Math.min(5,Number(maxAttempts)||3)),attempts:0,enabled:true,status:'scheduled',createdAt:new Date().toISOString(),nextRunAt:new Date(Date.now()+interval*60000).toISOString(),lastOutput:'',lastError:''};
 store.automation.jobs.unshift(job);save();log(`Scheduled automation: ${job.name}`);res.json(job);
});
app.post('/api/automation/jobs/:id/run',(req,res)=>{const job=store.automation.jobs.find(j=>j.id===req.params.id);if(!job)return res.status(404).json({error:'Job not found'});if(job.status==='running')return res.status(409).json({error:'Job is already running'});job.status='queued';job.nextRetryAt=null;save();res.json({queued:true,job});});
app.patch('/api/automation/jobs/:id',(req,res)=>{const job=store.automation.jobs.find(j=>j.id===req.params.id);if(!job)return res.status(404).json({error:'Job not found'});if(typeof req.body.enabled==='boolean'){job.enabled=req.body.enabled;if(!job.enabled)job.status='disabled';else if(job.status==='disabled'){job.status='scheduled';job.nextRunAt=new Date(Date.now()+job.intervalMinutes*60000).toISOString()}}save();res.json(job)});
app.delete('/api/automation/jobs/:id',(req,res)=>{store.automation.jobs=store.automation.jobs.filter(j=>j.id!==req.params.id);save();res.json({ok:true})});
app.post('/api/automation/retry/:id',(req,res)=>{const job=store.automation.jobs.find(j=>j.id===req.params.id);if(!job)return res.status(404).json({error:'Job not found'});job.status='queued';job.attempts=0;job.nextRetryAt=null;save();res.json({queued:true,job})});


app.post('/api/settings', (req,res)=>{const {model,monthlyCap,imprint,market,inputRate,outputRate}=req.body||{};store.settings={...store.settings,model:model||store.settings.model,monthlyCap:monthlyCap||store.settings.monthlyCap,imprint:imprint||store.settings.imprint,market:market||store.settings.market,inputRate:inputRate??store.settings.inputRate??'',outputRate:outputRate??store.settings.outputRate??''};save();res.json(store.settings);});

function xmlEscape(value=''){return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
function mdToHtml(md=''){return String(md).split(/\r?\n/).map(line=>{const t=line.trim();if(!t)return '';const h=t.match(/^(#{1,6})\s+(.+)$/);if(h)return `<h${h[1].length}>${xmlEscape(h[2])}</h${h[1].length}>`;if(/^[-*]\s+/.test(t))return `<p class="bullet">• ${xmlEscape(t.replace(/^[-*]\s+/,''))}</p>`;if(/^\d+\.\s+/.test(t))return `<p class="bullet">${xmlEscape(t)}</p>`;return `<p>${xmlEscape(t)}</p>`}).join('\n')}
function crc32(buf){let c=~0;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^~0)>>>0}
function zipStore(entries){const locals=[],centrals=[];let offset=0;for(const [name,content] of entries){const n=Buffer.from(name),d=Buffer.from(content),crc=crc32(d);const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0,6);h.writeUInt16LE(0,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(d.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(n.length,26);const local=Buffer.concat([h,n,d]);locals.push(local);const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0,8);c.writeUInt16LE(0,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(d.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);centrals.push(Buffer.concat([c,n]));offset+=local.length}const central=Buffer.concat(centrals),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...locals,central,end])}
function findBook(req,res){const book=store.books.find(b=>b.id===req.params.id);if(!book){res.status(404).json({error:'Book not found'});return null}if(!String(book.manuscript||'').trim()){res.status(400).json({error:'Add and save manuscript content before exporting.'});return null}return book}
app.get('/api/books/:id/export/print-html',(req,res)=>{const b=findBook(req,res);if(!b)return;const title=xmlEscape(b.title),body=mdToHtml(b.manuscript);const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>@page{size:6in 9in;margin:.7in}*{box-sizing:border-box}body{font-family:Georgia,serif;color:#222;line-height:1.55;font-size:11pt}h1,h2,h3{font-family:Arial,sans-serif;line-height:1.2;break-after:avoid}h1{font-size:25pt}h2{font-size:17pt;margin-top:24pt}h3{font-size:13pt}p{orphans:3;widows:3}.bullet{padding-left:14pt}.title-page{height:7.5in;display:flex;flex-direction:column;justify-content:center;text-align:center;break-after:page}.title-page h1{font-size:30pt}.imprint{margin-top:40pt;font:10pt Arial;letter-spacing:2px}.chapter{break-before:page}@media screen{body{max-width:6in;margin:30px auto;padding:35px;box-shadow:0 0 12px #bbb}}</style></head><body><section class="title-page"><h1>${title}</h1><p>${xmlEscape(b.audience||'')}</p><div class="imprint">${xmlEscape(store.settings.imprint||'Ultimate Empire Print')}</div></section><main>${body}</main></body></html>`;res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Disposition',`attachment; filename="${b.id}-print-interior.html"`);res.send(html)});
app.get('/api/books/:id/export/epub',(req,res)=>{const b=findBook(req,res);if(!b)return;const uid=`urn:uuid:${b.id}`,title=xmlEscape(b.title),author=xmlEscape(store.settings.imprint||'Ultimate Empire Print'),content=mdToHtml(b.manuscript);const xhtml=`<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title><link rel="stylesheet" type="text/css" href="styles.css"/></head><body><h1>${title}</h1>${content}</body></html>`;const opf=`<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">${uid}</dc:identifier><dc:title>${title}</dc:title><dc:creator>${author}</dc:creator><dc:language>en-US</dc:language><meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,'Z')}</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="content" href="content.xhtml" media-type="application/xhtml+xml"/><item id="css" href="styles.css" media-type="text/css"/></manifest><spine><itemref idref="content"/></spine></package>`;const nav=`<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><h1>Contents</h1><ol><li><a href="content.xhtml">${title}</a></li></ol></nav></body></html>`;const epub=zipStore([['mimetype','application/epub+zip'],['META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'],['OEBPS/content.opf',opf],['OEBPS/nav.xhtml',nav],['OEBPS/content.xhtml',xhtml],['OEBPS/styles.css','body{font-family:serif;line-height:1.5}h1,h2,h3{font-family:sans-serif}']]);res.setHeader('Content-Type','application/epub+zip');res.setHeader('Content-Disposition',`attachment; filename="${b.id}.epub"`);res.send(epub)});
app.get('/api/books/:id/export/cover.svg',(req,res)=>{const b=store.books.find(x=>x.id===req.params.id);if(!b)return res.status(404).json({error:'Book not found'});const title=xmlEscape(b.title),subtitle=xmlEscape(b.audience||'A practical planner and workbook');const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="2700" viewBox="0 0 1800 2700"><rect width="1800" height="2700" fill="#14251f"/><rect x="90" y="90" width="1620" height="2520" fill="none" stroke="#c8a96a" stroke-width="5"/><path d="M180 500H1620M180 2200H1620" stroke="#c8a96a" stroke-width="3"/><text x="900" y="850" fill="#e4c98e" font-family="Arial" font-size="42" letter-spacing="12" text-anchor="middle">ULTIMATE EMPIRE PRINT</text><text x="900" y="1230" fill="#fffaf0" font-family="Georgia" font-size="104" text-anchor="middle">${title.slice(0,54)}</text><text x="900" y="1450" fill="#d9d4c8" font-family="Arial" font-size="42" text-anchor="middle">${subtitle.slice(0,70)}</text><text x="900" y="2350" fill="#e4c98e" font-family="Arial" font-size="38" letter-spacing="8" text-anchor="middle">A PRACTICAL GUIDE</text></svg>`;res.type('image/svg+xml').attachment(`${b.id}-cover-concept.svg`).send(svg)});
app.get('/api/books/:id/preflight',(req,res)=>{const b=findBook(req,res);if(!b)return;const text=String(b.manuscript),words=text.trim().split(/\s+/).length,checks=[{name:'Title present',pass:Boolean(b.title?.trim()),detail:b.title||'Missing'},{name:'Manuscript saved',pass:words>0,detail:`${words} words`},{name:'Unresolved placeholders',pass:!(/\b(TODO|TBD|PLACEHOLDER|INSERT HERE)\b/i.test(text)),detail:'Search manuscript before upload'},{name:'Human QA completed',pass:Boolean(b.qaSummary),detail:b.qaSummary?'QA report exists; review its blockers':'Run advanced QA'},{name:'Calculation checks',pass:!b.mathReport||b.mathReport.failed===0,detail:b.mathReport?`${b.mathReport.passed}/${b.mathReport.total} passed`:'No math report; required for calculation-based books'},{name:'Cover reviewed',pass:false,detail:'Cover SVG is a concept only; create and inspect a full KDP-compliant cover'},{name:'Print dimensions and pagination',pass:false,detail:'Choose trim size, bleed, paper, page count, and verify final PDF in KDP tools'},{name:'Rights, originality, citations and KDP policies',pass:false,detail:'Manual review required'}];res.json({bookId:b.id,checks,passed:checks.filter(c=>c.pass).length,total:checks.length,ready:checks.every(c=>c.pass),warning:'Preflight is a preparation checklist, not KDP certification. HTML is a print-layout preview; it is not a print-ready PDF. Validate EPUB in Kindle Previewer and generate the final print PDF after selecting exact trim and bleed settings.'})});

app.get('/api/health',(req,res)=>res.json({ok:true,apiKeyConfigured:Boolean(process.env.OPENAI_API_KEY)}));
const port=process.env.PORT||3000; app.listen(port,()=>console.log(`Ultimate Empire Print is running at http://localhost:${port}`));
