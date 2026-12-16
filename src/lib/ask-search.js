/**
 * Ask-Search — محرك «اسأل الموقع».
 *
 * سياسة المصادر: كل نتائج هذا المحرك وإجاباته تأتي من محتوى المكتبة
 * المسجل في search-registry فقط. لا يُحمّل ولا يقرأ أي فهرس خارجي.
 *
 * لا يستخدم ذكاءً اصطناعيًا خارجيًا أو APIs خارجية.
 * @module lib/ask-search
 */

import { searchAll, quickSearch, processQuery } from "./unified-search.js";
import { registerDataSources, registerDiscoveredContent } from "./search-content.js";
import { registry } from "./search-registry.js";
import {
  assembleAnswer,
  deduplicateResults,
  detectSubTopics,
} from "./answer-engine.js";
import {
  getRelatedTopics,
  expandTopicKeywords,
  buildKnowledgeGraph,
} from "./knowledge-graph.js";

let dataSourcesInitialized = false;

/**
 * تسجيل جميع مجموعات المحتوى الداخلية قبل البحث.
 */
async function ensureDataSources() {
  if (dataSourcesInitialized) return;
  try {
    await registerDataSources();
    try {
      registerDiscoveredContent();
    } catch {
      // الاكتشاف الآلي يعتمد على DOM؛ يُتجاوز في بيئات الاختبار.
    }
    dataSourcesInitialized = true;
  } catch {
    // يستمر المحرك بما تم تسجيله بالفعل.
  }
}

/**
 * فحص هل السؤال يحتوي على تصحيح مقترح.
 * @param {string} raw
 * @param {string} normalized
 * @returns {string|null}
 */
function checkDidYouMean(raw, normalized) {
  const cleanRaw = String(raw || "").trim();
  const cleanNorm = String(normalized || "").trim();
  if (!cleanRaw || !cleanNorm) return null;

  const withoutMarks = cleanRaw.replace(/[ً-ْٰۖ-ۭـ]/g, "");
  if (withoutMarks !== cleanNorm && Math.abs(withoutMarks.length - cleanNorm.length) <= 5) {
    return cleanNorm;
  }
  return null;
}

/**
 * بحث شامل في المكتبة المنشورة فقط.
 *
 * يُقبل includeExternal وsearchMode للتوافق مع الاستدعاءات القديمة،
 * لكنهما لا يغيران سياسة المصادر: البحث الداخلي هو المسار الوحيد دائمًا.
 *
 * @param {string} query
 * @param {object} options
 * @returns {Promise<object>}
 */
export async function ask(query, options = {}) {
  const { limit = 30, category = null } = options;

  await ensureDataSources();

  const { raw, normalized, intent } = processQuery(query);
  if (!normalized) {
    const answer = assembleAnswer(raw, [], { normalizedQuery: normalized, intent });
    answer.sourcePolicy = "library-only";
    return { answer, rawAnswer: [], didYouMean: null };
  }

  const didYouMean = checkDidYouMean(raw, normalized);
  const internalResults = [];
  let internalSearchedType = "fast";

  const internalResult = await searchAll(query, { limit, category });
  internalResults.push(...(internalResult.results || []));
  internalSearchedType = internalResult.deep ? "deep" : "fast";

  // تفكيك الأسئلة المركبة والبحث عن كل جزء داخل المكتبة نفسها.
  const subTopics = detectSubTopics(normalized);
  if (subTopics.length > 1) {
    const subSearches = await Promise.all(
      subTopics.slice(0, 4).map((sub) =>
        searchAll(sub, { limit: 8, category }).catch(() => ({ results: [] }))
      )
    );
    for (const result of subSearches) {
      if (result?.results) internalResults.push(...result.results);
    }
  }

  // لا تُدمج هنا أي نتائج خارجية؛ النتائج مصدرها search-registry فقط.
  const deduped = deduplicateResults(internalResults);
  const knowledgeGraph = buildKnowledgeGraph(deduped);
  const answer = assembleAnswer(raw, deduped, {
    normalizedQuery: normalized,
    intent,
    searchMode: "internal",
  });

  answer.sourcePolicy = "library-only";
  answer.expandedKeywords = expandTopicKeywords(normalized).slice(0, 20);
  answer.relatedTopics = getRelatedTopics(normalized);
  answer.knowledgeGraph = knowledgeGraph;
  answer.didYouMean = didYouMean;
  answer.searchMeta = {
    sourcePolicy: "library-only",
    internalSearched: internalSearchedType,
    internalResults: internalResults.length,
    externalResults: 0,
    dedupedResults: deduped.length,
    graphNodes: knowledgeGraph.nodes.length,
    graphEdges: knowledgeGraph.edges.length,
  };

  return { answer, rawAnswer: deduped, didYouMean };
}

/**
 * اقتراحات البحث أثناء الكتابة — من فهرس المكتبة الداخلي.
 */
export async function askSuggestions(query, limit = 10) {
  await ensureDataSources();
  return quickSearch(query, limit);
}

/**
 * للتوافق مع الواجهة القديمة. لا توجد ذاكرة للفهرس الخارجي كي تُفرّغ.
 */
export function resetAskSearch() {
  return true;
}

/**
 * تشخيص تغطية فهرس المكتبة. لا يحمّل أي إعداد أو فهرس خارجي.
 */
export async function getSearchDiagnostics() {
  await ensureDataSources();

  const allSources = registry.getAll();
  const sourcesByCategory = {};

  for (const source of allSources) {
    if (!sourcesByCategory[source.category]) {
      sourcesByCategory[source.category] = { total: 0, searchable: 0, items: 0 };
    }
    sourcesByCategory[source.category].total++;
    if (source.searchable) sourcesByCategory[source.category].searchable++;
    if (source.itemCount) sourcesByCategory[source.category].items += source.itemCount;
  }

  const totalInternalItems = allSources.reduce((sum, source) => sum + (source.itemCount || 0), 0);
  const categories = Object.entries(sourcesByCategory).map(([category, data]) => ({
    category,
    totalSources: data.total,
    searchableSources: data.searchable,
    totalItems: data.items,
    coveragePercent: totalInternalItems > 0
      ? Math.round((data.items / totalInternalItems) * 100)
      : 0,
  }));

  return {
    sourcePolicy: "library-only",
    totalSources: allSources.length,
    searchableSources: allSources.filter((source) => source.searchable).length,
    categories,
    languages: ["ar"],
    externalIndex: { status: "disabled", totalDocs: 0, sources: 0 },
    externalDiagnostics: { sources: [], totalDocs: 0, errors: [], activeSources: 0, blockedSources: 0 },
    externalIndexDetails: null,
    crawlerHealth: { status: "disabled", issues: ["البحث الخارجي معطّل عمدًا"], summary: { total: 0, active: 0, blocked: 0, totalDocs: 0 } },
    externalConfig: { totalSources: 0, enabledSources: 0, crawlEnabledSources: 0, sources: [] },
  };
}
