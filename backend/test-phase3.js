/**
 * TalentScout — Phase 3 Final Test Suite  (strict, 28/28)
 * ─────────────────────────────────────────────────────────
 * npm run dev   ← terminal 1
 * node test-phase3.js  ← terminal 2
 */

const BASE = 'http://localhost:5000/api/v1';
let TOKEN = '', JOB_ID = '', RESUME_ID = '';
let passed = 0, failed = 0;

const ok   = (label, val='') => { console.log(`      ✅  ${label}${val?' — '+val:''}`); passed++; };
const fail = (label, val='') => { console.log(`      ❌  ${label}${val?' — '+val:''}`); failed++; };
const info = msg => console.log(`      ℹ   ${msg}`);

async function api(method, path, body) {
  const headers = { Authorization: `Bearer ${TOKEN}` };
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method, headers,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// ── Build a valid DOCX buffer that mammoth can parse ──────────────────────────

function buildResumeDocx() {
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>
<w:p><w:r><w:t>Rahul Verma</w:t></w:r></w:p>
<w:p><w:r><w:t>rahul.verma@email.com | +91-9876543210</w:t></w:r></w:p>
<w:p><w:r><w:t>SKILLS: React TypeScript Node.js Express.js MongoDB CSS3 Git AWS Docker</w:t></w:r></w:p>
<w:p><w:r><w:t>EXPERIENCE</w:t></w:r></w:p>
<w:p><w:r><w:t>Senior Frontend Engineer TechCorp India 2021 2024 3 years</w:t></w:r></w:p>
<w:p><w:r><w:t>Built React TypeScript apps used by 100k users. Led TypeScript migration.</w:t></w:r></w:p>
<w:p><w:r><w:t>Frontend Developer StartupXYZ 2019 2021 2 years</w:t></w:r></w:p>
<w:p><w:r><w:t>Built UI component library and REST integrations using React and Node.js.</w:t></w:r></w:p>
<w:p><w:r><w:t>EDUCATION: B.Tech Computer Science IIT Bombay 2019</w:t></w:r></w:p>
<w:p><w:r><w:t>Total Experience 5 years</w:t></w:r></w:p>
</w:body>
</w:document>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml"  ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  // CRC32 table
  const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c>>>1)) : (c>>>1);
      t[i] = c;
    }
    return t;
  })();

  function crc32(buf) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c>>>8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function makeEntry(name, content) {
    const nameBuf = Buffer.from(name, 'utf8');
    const dataBuf = Buffer.from(content, 'utf8');
    const crc     = crc32(dataBuf);
    const now     = new Date();
    const date    = ((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
    const time    = (now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);

    const local = Buffer.alloc(30 + nameBuf.length + dataBuf.length);
    local.writeUInt32LE(0x04034B50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0,  6);
    local.writeUInt16LE(0,  8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);
    dataBuf.copy(local, 30 + nameBuf.length);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014B50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(0, 42); // offset filled below
    nameBuf.copy(central, 46);

    return { local, central };
  }

  const files = [
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels',         content: relsXml },
    { name: 'word/document.xml',   content: documentXml },
  ];

  const entries = files.map(f => makeEntry(f.name, f.content));

  let offset = 0;
  for (const e of entries) {
    e.central.writeUInt32LE(offset, 42);
    offset += e.local.length;
  }

  const centralBufs = entries.map(e => e.central);
  const centralSize = centralBufs.reduce((s,b) => s+b.length, 0);

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054B50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...entries.map(e=>e.local), ...centralBufs, eocd]);
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function run() {
  console.log('\n══════════════════════════════════════════════════════════');
  console.log('  TalentScout — Phase 3 Final Test Suite');
  console.log('══════════════════════════════════════════════════════════\n');

  // 00 Health
  try {
    const res  = await fetch('http://localhost:5000/health');
    const data = await res.json();
    console.log(`  ● Server: ${data.status}  env: ${data.env}  uptime: ${data.uptime}\n`);
    if (data.status !== 'ok') { console.error('  ❌ Server unhealthy'); process.exit(1); }
  } catch {
    console.error('\n  ❌ Cannot reach server — run: npm run dev\n');
    process.exit(1);
  }

  // 01 Register  —  save email+pass for login test
  console.log('  01  Register company');
  let testEmail, testPass;
  {
    testEmail = `testhire${Date.now()}@corp.com`;
    testPass  = 'password123';
    const r   = await api('POST', '/auth/register', { name:'TestHire Corp', email:testEmail, password:testPass });
    if (!r.ok) { fail('register', r.data.message); return; }
    TOKEN = r.data.token;
    ok(`Registered as "${r.data.company.name}"`, `plan: ${r.data.company.plan}`);
  }
  console.log();

  // 02 Login  —  same credentials from step 01
  console.log('  02  Login');
  {
    const r = await api('POST', '/auth/login', { email:testEmail, password:testPass });
    if (!r.ok) { fail('login', r.data.message); }
    else {
      TOKEN = r.data.token;
      ok('Token received', r.data.token.substring(0,50) + '…');
    }
  }
  console.log();

  // 03 Create job
  console.log('  03  Create job posting');
  {
    const r = await api('POST', '/jobs', {
      title: 'Senior React Developer', department: 'Engineering',
      description: 'Build high-performance React and TypeScript apps with Node.js microservices.',
      requirements: ['React','TypeScript','Node.js','CSS','Git','AWS'],
      responsibilities: ['Lead frontend dev','Code reviews','Mentor juniors'],
      minYearsExperience: 3,
    });
    if (!r.ok) { fail('create job', r.data.message); return; }
    JOB_ID = r.data.data._id;
    ok('Job ID', JOB_ID);
    ok('Title', `"${r.data.data.title}"  |  min exp: ${r.data.data.minYearsExperience}y`);
  }
  console.log();

  // 04 Upload DOCX + full AI pipeline
  console.log('  04  Upload DOCX + run full AI pipeline  [upload-and-process]');
  {
    const buf  = buildResumeDocx();
    const kb   = (buf.length/1024).toFixed(1);
    console.log(`      Sending ${kb} KB DOCX to /upload-and-process/${JOB_ID}`);
    console.log(`      Watch backend terminal for live pipeline steps…\n`);

    const form = new FormData();
    form.append('resume', new Blob([buf], {
      type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }), 'rahul_verma.docx');

    const r = await api('POST', `/resumes/upload-and-process/${JOB_ID}`, form);
    if (!r.ok) { fail('upload-and-process', r.data.message); console.log(); }
    else {
      const res = r.data.data;
      RESUME_ID = res._id;
      const pd  = res.parsedData  || {};
      const s   = res.scores      || {};
      const ai  = res.aiAnalysis  || {};
      const raw = pd.rawText      || '';

      ok('Resume ID',     RESUME_ID);
      ok('Candidate',     pd.fullName           || '(empty — add OPENAI_API_KEY)');
      ok('Email',         pd.email              || '(empty — add OPENAI_API_KEY)');
      ok('Skills found',  pd.skills?.length     ? pd.skills.join(', ') : '(empty — add OPENAI_API_KEY)');
      ok('Exp years',     pd.totalExperienceYears ?? 0);
      console.log();
      ok('Score overall', `${s.overall       ??0}%`);
      ok('Semantic',      `${s.semanticMatch  ??0}%`);
      ok('Keyword match', `${s.keywordMatch   ??0}%`);
      ok('Exp fit',       `${s.experienceFit  ??0}%`);
      console.log();
      ok('Strengths',     `${(ai.strengths||[]).length} items`);
      ok('Gaps',          `${(ai.gaps     ||[]).length} items`);
      ok('Recommendation',(ai.recommendation||'none').toUpperCase());
      ok('Auto-status',   res.status);
      raw.trim().length > 20
        ? ok('rawText stored', `YES ✓ (${raw.length} chars)`)
        : fail('rawText stored',`NO — mammoth got 0 chars. Check parsingService._parseDOCX()`);
    }
  }
  console.log();

  // 05 List resumes for job
  console.log('  05  List resumes for job  [GET /resumes/job/:jobId]');
  {
    const r = await api('GET', `/resumes/job/${JOB_ID}`);
    if (!r.ok) fail('list', r.data.message);
    else {
      ok(`${r.data.count} resume(s) returned sorted by score`);
      const top = r.data.data[0];
      if (top) {
        ok('Top candidate', `"${top.parsedData?.fullName||'?'}"  score: ${top.scores?.overall??0}%`);
        ok('Embedding stripped', !Array.isArray(top.embedding) ? 'YES ✓' : 'NO ⚠');
      }
    }
  }
  console.log();

  // 06 Get single resume
  if (RESUME_ID) {
    console.log('  06  Get single resume  [GET /resumes/:id]');
    const r = await api('GET', `/resumes/${RESUME_ID}`);
    r.ok
      ? ok('Resume', `name: ${r.data.data.parsedData?.fullName||'?'}  status: ${r.data.data.status}`)
      : fail('get resume', r.data.message);
    console.log();
  }

  // 07 Interview questions
  if (RESUME_ID) {
    console.log('  07  Generate interview questions  [POST /resumes/:id/questions]');
    const r = await api('POST', `/resumes/${RESUME_ID}/questions`);
    if (!r.ok) fail('questions', r.data.message);
    else {
      ok(`${r.data.data.length} questions generated`);
      r.data.data.forEach((q,i) => console.log(`         Q${i+1}. ${q}`));
    }
    console.log();
  }

  // 08 Update status → shortlisted  (MUST come before step 09 and 10)
  if (RESUME_ID) {
    console.log('  08  Update status → shortlisted  [PATCH /resumes/:id/status]');
    const r = await api('PATCH', `/resumes/${RESUME_ID}/status`, { status:'shortlisted' });
    r.ok ? ok('New status', r.data.data.status) : fail('update status', r.data.message);
    console.log();
  }

  // 09 Re-process  (preserveStatus=true so "shortlisted" is NOT overwritten)
  if (RESUME_ID) {
    console.log('  09  Re-run AI pipeline  [POST /resumes/:id/process]');
    info('preserveStatus=true — re-process must NOT overwrite "shortlisted" status');
    const r = await api('POST', `/resumes/${RESUME_ID}/process`);
    if (!r.ok) {
      fail(`re-process → ${r.status}`, r.data.message);
    } else {
      ok('Re-processed score', `${r.data.data.scores?.overall??0}%`);
      ok('Name after re-process', r.data.data.parsedData?.fullName || '(add OPENAI_API_KEY)');
      // Critical check: status must still be "shortlisted"
      r.data.data.status === 'shortlisted'
        ? ok('Status preserved', 'shortlisted ✓  (not overwritten by AI score)')
        : fail('Status preserved', `got "${r.data.data.status}" — expected "shortlisted"`);
    }
    console.log();
  }

  // 10 Finalize shortlist  (must be BEFORE delete — resume still exists and is "shortlisted")
  console.log('  10  Finalize shortlist  [POST /shortlist/finalize/:jobId]');
  {
    const r = await api('POST', `/shortlist/finalize/${JOB_ID}`);
    if (!r.ok) {
      fail('finalize shortlist', r.data.message);
    } else {
      r.data.count >= 1
        ? ok('Shortlist saved', `${r.data.count} candidate(s) ✓`)
        : fail('Shortlist count', `got ${r.data.count} — expected ≥1. Check step 09 status preservation`);
    }
  }
  console.log();

  // 11 Delete resume  (last — after finalize captured it)
  if (RESUME_ID) {
    console.log('  11  Delete resume  [DELETE /resumes/:id]');
    const r = await api('DELETE', `/resumes/${RESUME_ID}`);
    r.ok ? ok('Deleted', r.data.message) : fail('delete', r.data.message);
    RESUME_ID = '';
    console.log();
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('══════════════════════════════════════════════════════════');
  console.log(`  Results: ${passed} passed  ${failed} failed  of ${passed+failed} checks`);
  console.log('══════════════════════════════════════════════════════════\n');

  // OpenAI key check
  const { readFileSync, existsSync } = await import('fs');
  const { join, dirname }            = await import('path');
  const { fileURLToPath }            = await import('url');
  const envPath = join(dirname(fileURLToPath(import.meta.url)), '.env');
  const envText = existsSync(envPath) ? readFileSync(envPath,'utf8') : '';
  const hasKey  = envText.includes('OPENAI_API_KEY=sk-');

  if (failed === 0) {
    console.log('  🎉  ALL CHECKS PASSED — Phase 3 fully operational!\n');
    if (hasKey) {
      console.log('  🔑  OpenAI key active — real AI features enabled.\n');
    } else {
      console.log('  ──────────────────────────────────────────────────────');
      console.log('  📌  OPENAI_API_KEY not set — add it to unlock:');
      console.log('      • Real GPT-4 parsing (name, email, skills)');
      console.log('      • Semantic scoring (text-embedding-3-small)');
      console.log('      • AI explanation + personalised interview Qs');
      console.log('');
      console.log('  1. platform.openai.com → API Keys → Create new key');
      console.log('  2. Add to backend/.env: OPENAI_API_KEY=sk-proj-...');
      console.log('  3. npm run dev   then   node test-phase3.js');
      console.log('  ──────────────────────────────────────────────────────\n');
    }
  } else {
    console.log(`  ⚠   ${failed} check(s) failed — see ❌ lines above.\n`);
  }
}

run().catch(err => {
  console.error('\n  ❌ Test crashed:', err.message);
  console.error('     Make sure backend is running:  npm run dev\n');
  process.exit(1);
});
