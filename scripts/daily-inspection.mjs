import { readFile, writeFile, appendFile, readdir, rm, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const skipLighthouse = args.includes('--skip-lighthouse');
const skipLinks = args.includes('--skip-links');
const skipActions = args.includes('--skip-actions');

const siteUrl = (process.env.SITE_URL || 'https://mmmmh2o.github.io').replace(/\/+$/, '');
const mirrorUrl = (process.env.MIRROR_URL || 'https://hhomm.online/me').replace(/\/+$/, '');
const reportPath = resolve(process.env.INSPECTION_REPORT || 'inspection-report.json');
const markdownPath = resolve(process.env.INSPECTION_MD || 'inspection-report.md');
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const anomalies = [];
const report = {
  generatedAt: new Date().toISOString(),
  site: siteUrl,
  mirror: mirrorUrl,
  healthy: true,
  anomalies,
  checks: {},
};

function addAnomaly(area, message, detail) {
  anomalies.push({ area, message, detail: detail ?? null });
  console.log(`ANOMALY [${area}] ${message}`);
}

async function checkUrl(target) {
  const started = Date.now();
  try {
    const res = await fetch(target.url, {
      headers: { 'User-Agent': 'mmmmh2o-daily-inspection', 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(20000),
      redirect: 'follow',
    });
    const text = await res.text();
    const missing = [];
    if (res.status !== 200) missing.push(`HTTP ${res.status}`);
    for (const marker of target.expect || []) {
      if (!text.includes(marker)) missing.push(`missing marker: ${marker}`);
    }
    return {
      name: target.name,
      url: target.url,
      status: res.status,
      ok: missing.length === 0,
      missing,
      ms: Date.now() - started,
    };
  } catch (error) {
    return {
      name: target.name,
      url: target.url,
      status: 0,
      ok: false,
      missing: [String(error?.message || error)],
      ms: Date.now() - started,
    };
  }
}

const siteTargets = [
  { name: 'home-zh', url: `${siteUrl}/`, expect: ['now-panel', 'site-header'] },
  { name: 'home-en', url: `${siteUrl}/en/`, expect: ['now-panel', 'site-header'] },
  { name: 'notes-zh', url: `${siteUrl}/notes/`, expect: ['site-header'] },
  { name: 'notes-en', url: `${siteUrl}/notes/en/`, expect: ['site-header'] },
  { name: 'archives-zh', url: `${siteUrl}/notes/archives/`, expect: ['archive-year'] },
  { name: 'archives-en', url: `${siteUrl}/notes/en/archives/`, expect: ['archive-year'] },
  { name: 'tags-zh', url: `${siteUrl}/notes/tags/`, expect: ['tag-cloud'] },
  { name: 'tags-en', url: `${siteUrl}/notes/en/tags/`, expect: ['tag-cloud'] },
  { name: 'rss-zh', url: `${siteUrl}/notes/index.xml`, expect: ['<rss'] },
  { name: 'rss-en', url: `${siteUrl}/notes/en/index.xml`, expect: ['<rss'] },
  { name: 'sitemap', url: `${siteUrl}/sitemap.xml`, expect: ['<urlset'] },
  { name: 'robots', url: `${siteUrl}/robots.txt`, expect: ['Sitemap'] },
  { name: 'manifest', url: `${siteUrl}/manifest.json`, expect: ['standalone'] },
  { name: 'service-worker', url: `${siteUrl}/sw.js`, expect: ['CACHE_NAME'] },
  { name: 'offline', url: `${siteUrl}/offline.html`, expect: ['offline'] },
  { name: '404', url: `${siteUrl}/404.html`, expect: ['not-found-body'] },
  { name: 'mirror-home', url: `${mirrorUrl}/`, expect: ['now-panel'] },
  { name: 'mirror-notes', url: `${mirrorUrl}/notes/`, expect: ['site-header'] },
  { name: 'mirror-tags', url: `${mirrorUrl}/notes/tags/`, expect: ['tag-cloud'] },
];

const siteResults = [];
for (const target of siteTargets) {
  const result = await checkUrl(target);
  siteResults.push(result);
  if (!result.ok) addAnomaly('site', `${target.name} 检查失败：${result.missing.join(', ')}`, result);
}
report.checks.site = siteResults;

const REQUIRED_WORKFLOWS = [
  { name: 'Build blog', maxAgeHours: null },
  { name: 'Deploy mirror', maxAgeHours: 48 },
  { name: 'Link audit', maxAgeHours: 48 },
  { name: 'Accessibility audit (axe-core)', maxAgeHours: 48 },
  { name: 'Lighthouse CI', maxAgeHours: 240 },
  { name: 'Update homepage Now section', maxAgeHours: 48 },
  { name: 'Update project stats', maxAgeHours: 48 },
  { name: 'Scan project metadata', maxAgeHours: 48 },
  { name: 'pages-build-deployment', maxAgeHours: null },
];

async function checkActions() {
  if (skipActions) return { skipped: true };
  if (!token) return { skipped: true, reason: 'GITHUB_TOKEN not set' };
  const apiHeaders = {
    'User-Agent': 'mmmmh2o-daily-inspection',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    Authorization: `Bearer ${token}`,
  };
  try {
    const workflowsRes = await fetch('https://api.github.com/repos/mmmmh2o/mmmmh2o.github.io/actions/workflows?per_page=100', {
      headers: apiHeaders,
      signal: AbortSignal.timeout(20000),
    });
    if (!workflowsRes.ok) throw new Error(`workflows HTTP ${workflowsRes.status}`);
    const workflowsData = await workflowsRes.json();
    const workflows = Array.isArray(workflowsData.workflows) ? workflowsData.workflows : [];
    const results = [];
    const recentFailures = [];

    for (const required of REQUIRED_WORKFLOWS) {
      const workflow = workflows.find((item) => item.name === required.name);
      if (!workflow) {
        addAnomaly('actions', `${required.name} 工作流不存在`);
        results.push({ workflow: required.name, found: false, ok: false });
        continue;
      }
      const runsRes = await fetch(`https://api.github.com/repos/mmmmh2o/mmmmh2o.github.io/actions/workflows/${workflow.id}/runs?per_page=10`, {
        headers: apiHeaders,
        signal: AbortSignal.timeout(20000),
      });
      if (!runsRes.ok) throw new Error(`${required.name} runs HTTP ${runsRes.status}`);
      const runsData = await runsRes.json();
      const runs = Array.isArray(runsData.workflow_runs) ? runsData.workflow_runs : [];

      for (const run of runs) {
        if (run.status === 'completed' && ['failure', 'timed_out', 'startup_failure'].includes(run.conclusion) && Date.now() - Date.parse(run.updated_at || run.created_at) < 24 * 3600000) {
          recentFailures.push({ workflow: required.name, id: run.id, conclusion: run.conclusion, updatedAt: run.updated_at, htmlUrl: run.html_url });
        }
      }

      const matching = runs
        .filter((run) => run.status === 'completed' && !['cancelled', 'skipped'].includes(run.conclusion))
        .sort((a, b) => Date.parse(b.updated_at || b.created_at) - Date.parse(a.updated_at || a.created_at));
      const latest = matching[0];
      if (!latest) {
        addAnomaly('actions', `${required.name} 没有已完成运行`);
        results.push({ workflow: required.name, found: false, ok: false });
        continue;
      }
      const ageHours = (Date.now() - Date.parse(latest.updated_at || latest.created_at)) / 3600000;
      const stale = required.maxAgeHours != null && ageHours > required.maxAgeHours;
      const failed = latest.conclusion !== 'success';
      const ok = !failed && !stale;
      if (failed) {
        addAnomaly('actions', `${required.name} 最近运行 #${latest.run_number ?? latest.id} 结论为 ${latest.conclusion}`, { htmlUrl: latest.html_url });
      }
      if (stale) {
        addAnomaly('actions', `${required.name} 最近运行已 ${ageHours.toFixed(1)} 小时未更新（上限 ${required.maxAgeHours}h）`, { updatedAt: latest.updated_at, htmlUrl: latest.html_url });
      }
      results.push({
        workflow: required.name,
        workflowId: workflow.id,
        found: true,
        ok,
        id: latest.id,
        runNumber: latest.run_number ?? null,
        conclusion: latest.conclusion,
        event: latest.event,
        updatedAt: latest.updated_at,
        ageHours: Number(ageHours.toFixed(1)),
        htmlUrl: latest.html_url,
      });
    }

    recentFailures.sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
    return { checked: results.length, results, recentFailures };
  } catch (error) {
    addAnomaly('actions', `Actions API 检查失败：${String(error?.message || error)}`);
    return { error: String(error?.message || error) };
  }
}
report.checks.actions = await checkActions();

async function checkLinks() {
  if (skipLinks) return { skipped: true };
  const tempReport = join(root, 'inspection-link-audit.tmp.json');
  try {
    const res = spawnSync(process.execPath, [join(root, 'scripts/link-audit.mjs')], {
      cwd: root,
      env: { ...process.env, SITE_URL: siteUrl, LINK_AUDIT_REPORT: tempReport },
      encoding: 'utf8',
      timeout: 180000,
      maxBuffer: 10 * 1024 * 1024,
    });
    let data = null;
    if (existsSync(tempReport)) {
      data = JSON.parse(await readFile(tempReport, 'utf8'));
      await unlink(tempReport).catch(() => {});
    }
    const summary = data?.summary || null;
    const broken = Array.isArray(data?.broken) ? data.broken : [];
    const ok = res.status === 0 && summary && summary.broken === 0 && summary.missingAnchors === 0 && summary.sitemapBroken === 0;
    if (!ok) {
      const detail = summary
        ? `exit=${res.status}, broken=${summary.broken}, missingAnchors=${summary.missingAnchors}, sitemapBroken=${summary.sitemapBroken}`
        : `exit=${res.status}`;
      addAnomaly('links', `断链检查失败（${detail}）`, { stderr: String(res.stderr || '').slice(-800), broken: broken.slice(0, 10) });
    }
    return {
      ok,
      exitCode: res.status,
      summary,
      broken: broken.slice(0, 20),
      error: res.error ? String(res.error) : null,
    };
  } catch (error) {
    addAnomaly('links', `断链检查异常：${String(error?.message || error)}`);
    return { ok: false, error: String(error?.message || error) };
  }
}
report.checks.links = await checkLinks();

const LIGHTHOUSE_THRESHOLDS = {
  performance: 0.95,
  accessibility: 1,
  'best-practices': 1,
  seo: 1,
};

async function collectLighthouse(mode) {
  const config = join(root, `lighthouserc.${mode}.json`);
  const cli = join(root, 'node_modules/@lhci/cli/src/cli.js');
  const res = spawnSync(process.execPath, [cli, 'collect', `--config=${config}`, '--collect.numberOfRuns=1'], {
    cwd: root,
    env: process.env,
    encoding: 'utf8',
    timeout: 240000,
    maxBuffer: 10 * 1024 * 1024,
  });
  if (res.status !== 0) {
    throw new Error(`lhci collect ${mode} exit=${res.status}: ${String(res.stderr || res.stdout || '').slice(-800)}`);
  }
  const dir = join(root, '.lighthouseci');
  const files = (await readdir(dir)).filter((file) => file.startsWith('lhr-') && file.endsWith('.json'));
  const results = [];
  for (const file of files) {
    const lhr = JSON.parse(await readFile(join(dir, file), 'utf8'));
    const url = lhr.finalDisplayedUrl || lhr.requestedUrl || '';
    const scores = {};
    for (const key of Object.keys(LIGHTHOUSE_THRESHOLDS)) {
      scores[key] = lhr.categories?.[key]?.score ?? null;
    }
    results.push({
      url,
      formFactor: lhr.configSettings?.formFactor || mode,
      scores,
    });
  }
  return results;
}

async function checkLighthouse() {
  if (skipLighthouse) return { skipped: true };
  const before = anomalies.length;
  try {
    const mobile = await collectLighthouse('mobile');
    const desktop = await collectLighthouse('desktop');
    for (const result of [...mobile, ...desktop]) {
      for (const [category, minimum] of Object.entries(LIGHTHOUSE_THRESHOLDS)) {
        const score = result.scores[category];
        if (score == null || score < minimum) {
          addAnomaly('lighthouse', `${result.formFactor} ${result.url} ${category}=${score == null ? 'missing' : Math.round(score * 100)}（阈值 ${Math.round(minimum * 100)}）`, result);
        }
      }
    }
    if (mobile.length !== 4 || desktop.length !== 4) {
      addAnomaly('lighthouse', `Lighthouse 报告数量异常：mobile=${mobile.length}, desktop=${desktop.length}`);
    }
    await rm(join(root, '.lighthouseci'), { recursive: true, force: true }).catch(() => {});
    return { ok: anomalies.length === before, mobile, desktop };
  } catch (error) {
    addAnomaly('lighthouse', `Lighthouse 检查失败：${String(error?.message || error)}`);
    return { ok: false, error: String(error?.message || error) };
  }
}
report.checks.lighthouse = await checkLighthouse();

report.healthy = anomalies.length === 0;

const pct = (score) => (score == null ? '-' : String(Math.round(score * 100)));
function scoreLine(result) {
  if (!result) return '-';
  return `${pct(result.scores.performance)} / ${pct(result.scores.accessibility)} / ${pct(result.scores['best-practices'])} / ${pct(result.scores.seo)}`;
}
function lighthouseRows() {
  const mobile = report.checks.lighthouse?.mobile || [];
  const desktop = report.checks.lighthouse?.desktop || [];
  const urls = [...new Set([...mobile, ...desktop].map((r) => r.url))];
  return urls.map((url) => {
    const path = (() => {
      try {
        return new URL(url).pathname;
      } catch {
        return url;
      }
    })();
    const m = mobile.find((r) => r.url === url);
    const d = desktop.find((r) => r.url === url);
    return `| \`${path}\` | ${scoreLine(m)} | ${scoreLine(d)} |`;
  });
}

const lines = [];
lines.push('# 每日巡检报告');
lines.push('');
lines.push(`- 时间：${report.generatedAt}`);
lines.push(`- 站点：${siteUrl}`);
lines.push(`- 镜像：${mirrorUrl}`);
lines.push(`- 状态：${report.healthy ? '✅ 正常' : `❌ 发现 ${anomalies.length} 项异常`}`);
lines.push('');
if (anomalies.length) {
  lines.push('## 异常');
  lines.push('');
  for (const anomaly of anomalies) lines.push(`- **[${anomaly.area}]** ${anomaly.message}`);
  lines.push('');
}
lines.push('## 站点检查');
lines.push('');
lines.push('| 检查项 | 状态 | HTTP | 耗时 |');
lines.push('| --- | --- | --- | --- |');
for (const item of siteResults) lines.push(`| ${item.name} | ${item.ok ? '✅' : '❌'} | ${item.status || '-'} | ${item.ms}ms |`);
lines.push('');
lines.push('## Actions');
lines.push('');
if (report.checks.actions?.skipped) {
  lines.push(`- 已跳过${report.checks.actions.reason ? `：${report.checks.actions.reason}` : ''}`);
} else if (report.checks.actions?.error) {
  lines.push(`- 检查失败：${report.checks.actions.error}`);
} else {
  lines.push('| 工作流 | 最新运行 | 结论 | 更新时间 |');
  lines.push('| --- | --- | --- | --- |');
  for (const item of report.checks.actions?.results || []) {
    lines.push(`| ${item.workflow} | ${item.found ? `#${item.runNumber ?? item.id}` : '-'} | ${item.found ? `${item.ok ? '✅' : '❌'} ${item.conclusion}` : '未找到'} | ${item.updatedAt || '-'} |`);
  }
}
lines.push('');
lines.push('## 断链检查');
lines.push('');
if (report.checks.links?.skipped) {
  lines.push('- 已跳过');
} else if (report.checks.links?.summary) {
  const s = report.checks.links.summary;
  lines.push(`- ${s.pagesCrawled} 个页面、${s.urlsChecked} 个 URL（站内 ${s.internal}、站外 ${s.external}）、断链 ${s.broken}、缺失锚点 ${s.missingAnchors}、sitemap 异常 ${s.sitemapBroken}`);
} else {
  lines.push(`- 检查失败：${report.checks.links?.error || '无报告'}`);
}
lines.push('');
lines.push('## Lighthouse');
lines.push('');
if (report.checks.lighthouse?.skipped) {
  lines.push('- 已跳过');
} else if (report.checks.lighthouse?.error) {
  lines.push(`- 检查失败：${report.checks.lighthouse.error}`);
} else {
  lines.push('| 页面 | 移动端 P / A / BP / SEO | 桌面端 P / A / BP / SEO |');
  lines.push('| --- | --- | --- |');
  lines.push(...lighthouseRows());
  lines.push('');
  lines.push('- 阈值：性能 ≥ 95，无障碍 / 最佳实践 / SEO = 100。');
}
lines.push('');
const markdown = lines.join('\n');

await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
await writeFile(markdownPath, markdown + '\n', 'utf8');
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown + '\n', 'utf8').catch(() => {});
}
console.log(`Daily inspection: ${report.healthy ? 'HEALTHY' : `${anomalies.length} anomalies`}`);
console.log(`Report: ${reportPath}`);
console.log(`Summary: ${markdownPath}`);
process.exit(report.healthy ? 0 : 1);
