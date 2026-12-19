
import { useEffect, useState } from "react";

import {
  BrainCircuit,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
  LoaderCircle,
  CircleAlert,
  CheckCircle2,
  FileSearch,
  History,
  CalendarDays,
} from "lucide-react";

import {
  analyzeIncident,
  getIncidentAnalyses,
} from "../api/aiService";

// Extract a section from previously stored analysis text
function extractSection(text, currentLabel, nextLabel) {
  if (!text) return "";

  const startToken = `${currentLabel}:`;
  const start = text.indexOf(startToken);

  if (start === -1) return "";

  const contentStart = start + startToken.length;

  let end = text.length;

  if (nextLabel) {
    const nextIndex = text.indexOf(
      `\n\n${nextLabel}:`,
      contentStart
    );

    if (nextIndex !== -1) {
      end = nextIndex;
    }
  }

  return text.slice(contentStart, end).trim();
}

// Convert database records into frontend analysis objects
function normalizeAnalysis(item) {
  const storedText = item.analysis || "";

  const evidenceText = extractSection(
    storedText,
    "Evidence",
    "Limitations"
  );

  return {
    ...item,

    root_cause:
      item.root_cause ||
      extractSection(storedText, "Root Cause", "Analysis"),

    analysis:
      extractSection(storedText, "Analysis", "Confidence") ||
      storedText,

    confidence:
      item.confidence ||
      extractSection(storedText, "Confidence", "Evidence") ||
      "Not specified",

    evidence:
      item.evidence ||
      (evidenceText
        ? evidenceText.split(";").map((value) => value.trim())
        : []),

    limitations:
      item.limitations ||
      extractSection(storedText, "Limitations", null) ||
      "Not specified",

    recommendations: Array.isArray(item.recommendations)
      ? item.recommendations
      : [],
  };
}

// Format timestamps
function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString();
}

function AIAnalysisPanel({ incidentId }) {
  const [analyses, setAnalyses] = useState([]);
  const [selectedAnalysisId, setSelectedAnalysisId] =
    useState(null);

  const [historyLoading, setHistoryLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState("");

  // Load saved analyses when the selected incident changes
  useEffect(() => {
    let cancelled = false;

    getIncidentAnalyses(incidentId)
      .then((response) => {
        if (cancelled) return;

        const savedAnalyses = (
          response.analyses || []
        ).map(normalizeAnalysis);

        setAnalyses(savedAnalyses);

        setSelectedAnalysisId(
          savedAnalyses.length > 0
            ? savedAnalyses[0].id
            : null
        );

        setError("");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load saved AI analyses."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [incidentId]);

  // Generate a new AI analysis
  const handleAnalyze = async () => {
    if (!incidentId || generating) return;

    try {
      setGenerating(true);
      setError("");

      const response = await analyzeIncident(incidentId);

      if (!response.analysis) {
        throw new Error("AI analysis response was empty.");
      }

      const newAnalysis = {
        ...response.analysis,
        created_at: new Date().toISOString(),
      };

      setAnalyses((previous) => [
        newAnalysis,
        ...previous.filter(
          (item) => item.id !== newAnalysis.id
        ),
      ]);

      setSelectedAnalysisId(newAnalysis.id);

    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to generate AI analysis."
      );
    } finally {
      setGenerating(false);
    }
  };

  const analysis = analyses.find(
    (item) => item.id === selectedAnalysisId
  );

  const confidenceStyles = {
    HIGH: "bg-emerald-50 text-emerald-700",
    MEDIUM: "bg-blue-50 text-blue-700",
    LOW: "bg-amber-50 text-amber-700",
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 bg-linear-to-r from-[#F0FDFA] to-white p-5 sm:flex-row sm:items-center sm:justify-between">

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm">
            <BrainCircuit size={23} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              AI Diagnostics
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Powered by Groq AI
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={generating || !incidentId || historyLoading}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {generating ? (
            <>
              <LoaderCircle size={17} className="animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles size={17} />
              Analyze with AI
            </>
          )}
        </button>
      </div>

      <div className="space-y-5 p-5">

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <CircleAlert size={20} className="shrink-0 text-red-600" />

            <div>
              <p className="text-sm font-semibold text-red-800">
                AI Diagnostics Error
              </p>

              <p className="mt-1 text-sm text-red-700">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* History Loading */}
        {historyLoading && (
          <div className="flex flex-col items-center py-10">
            <LoaderCircle
              size={30}
              className="animate-spin text-[#0F766E]"
            />

            <p className="mt-3 text-sm text-slate-500">
              Loading saved AI analyses...
            </p>
          </div>
        )}

        {!historyLoading && (
          <>
            {/* Analysis History */}
            {analyses.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">

                <div className="mb-3 flex items-center gap-2">
                  <History size={18} className="text-[#0F766E]" />

                  <h3 className="text-sm font-bold text-slate-800">
                    Analysis History ({analyses.length})
                  </h3>
                </div>

                <select
                  value={selectedAnalysisId ?? ""}
                  onChange={(event) =>
                    setSelectedAnalysisId(
                      Number(event.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-[#0F766E]"
                >
                  {analyses.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      Analysis #{item.id} - {formatDate(item.created_at)}
                    </option>
                  ))}
                </select>

                {analysis?.created_at && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                    <CalendarDays size={14} />
                    Generated: {formatDate(analysis.created_at)}
                  </p>
                )}
              </div>
            )}

            {/* Empty State */}
            {analyses.length === 0 && !error && (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-[#0F766E]">
                  <Sparkles size={29} />
                </div>

                <h3 className="mt-4 text-base font-semibold text-slate-800">
                  No saved analysis yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Generate your first AI diagnosis to understand
                  the root cause and receive debugging recommendations.
                </p>
              </div>
            )}

            {/* Analysis Result */}
            {analysis && (
              <div className="space-y-5">

                {/* Root Cause */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={19} className="text-amber-600" />

                    <h3 className="text-sm font-bold text-amber-900">
                      Identified Root Cause
                    </h3>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-slate-700">
                    {analysis.root_cause || "Not available"}
                  </p>
                </div>

                {/* Detailed Analysis */}
                <div>
                  <div className="flex items-center gap-2">
                    <FileSearch size={19} className="text-[#0F766E]" />

                    <h3 className="text-sm font-bold text-slate-900">
                      Detailed Analysis
                    </h3>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                    {analysis.analysis}
                  </p>
                </div>

                {/* Confidence */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={19} className="text-[#0F766E]" />

                    <span className="text-sm font-semibold text-slate-800">
                      AI Confidence
                    </span>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      confidenceStyles[analysis.confidence] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {analysis.confidence || "Not specified"}
                  </span>
                </div>

                {/* Recommendations */}
                <div>
                  <div className="flex items-center gap-2">
                    <Lightbulb size={19} className="text-amber-500" />

                    <h3 className="text-sm font-bold text-slate-900">
                      Recommended Actions
                    </h3>
                  </div>

                  <div className="mt-3 space-y-3">
                    {analysis.recommendations?.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-xs font-bold text-[#0F766E]">
                          {index + 1}
                        </div>

                        <p className="text-sm leading-6 text-slate-600">
                          {item}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Evidence */}
                {analysis.evidence?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Supporting Evidence
                    </h3>

                    <div className="mt-3 space-y-2">
                      {analysis.evidence.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-2"
                        >
                          <CheckCircle2
                            size={16}
                            className="mt-0.5 shrink-0 text-emerald-600"
                          />

                          <p className="text-sm text-slate-600">
                            {item}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Limitations */}
                {analysis.limitations && (
                  <div className="rounded-xl bg-slate-50 p-4">
                    <h3 className="text-sm font-semibold text-slate-800">
                      Analysis Limitations
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {analysis.limitations}
                    </p>
                  </div>
                )}

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400">
                  <span>Provider: {analysis.provider}</span>
                  <span>Model: {analysis.model}</span>
                  <span>Analysis ID: #{analysis.id}</span>
                </div>

              </div>
            )}
          </>
        )}

      </div>
    </section>
  );
}

export default AIAnalysisPanel;
