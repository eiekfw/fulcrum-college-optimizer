"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Download,
  FileSearch,
  FileUp,
  GraduationCap,
  Loader2,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  parseAwardLetterText,
  SAMPLE_AWARD_LETTER,
} from "@/lib/award-parser";
import {
  extractTextFromPdfFile,
  generateSampleAwardPdfBlob,
} from "@/lib/pdf-client";
import type {
  CollegeDetail,
  CollegeSummary,
  DegreeType,
  HousingOption,
  MajorSummary,
  StudentProfileInput,
} from "@/lib/gradbuddy-types";
import { STUDENT_PRESETS, US_STATES } from "@/lib/presets";
import { formatCurrency } from "./formatters";

interface ProfileSidebarProps {
  profile: StudentProfileInput;
  activePresetId: string | null;
  loading: boolean;
  onSelectPreset: (presetId: string) => void;
  onChangeProfile: (next: StudentProfileInput) => void;
  onSubmit: (profile: StudentProfileInput) => void;
}

const HOUSING_OPTIONS: Array<{ value: HousingOption; label: string; hint: string }> = [
  { value: "on_campus", label: "On campus", hint: "Dorm & meal plan" },
  { value: "off_campus_not_with_family", label: "Off campus", hint: "Shared apartment" },
  { value: "off_campus_with_family", label: "With family", hint: "Commuter" },
];

export function ProfileSidebar({
  profile,
  activePresetId,
  loading,
  onSelectPreset,
  onChangeProfile,
  onSubmit,
}: ProfileSidebarProps) {
  const [collegeQuery, setCollegeQuery] = useState(profile.collegeName ?? "");
  const [searchResults, setSearchResults] = useState<CollegeSummary[]>([]);
  const [searchingColleges, setSearchingColleges] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [collegeMajors, setCollegeMajors] = useState<MajorSummary[]>([]);
  const [loadingMajors, setLoadingMajors] = useState(false);
  const [majorFilter, setMajorFilter] = useState("");

  const [awardText, setAwardText] = useState<string>("");
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const inputMode = profile.inputMode ?? "estimate";

  const parsedAward = useMemo(
    () => (awardText.trim().length > 10 ? parseAwardLetterText(awardText) : null),
    [awardText]
  );

  useEffect(() => {
    if (profile.collegeName) {
      setCollegeQuery(profile.collegeName);
    }
  }, [profile.collegeId, profile.collegeName]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingMajors(true);
    fetch(`/api/colleges/${encodeURIComponent(profile.collegeId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((detail: CollegeDetail | null) => {
        if (!active || !detail) return;
        const list =
          detail.majors?.[profile.degreeType] ??
          detail.majors?.bachelors ??
          Object.values(detail.majors ?? {})[0] ??
          [];
        const offered = list
          .filter((m) => m.offering !== "not_offered")
          .sort((a, b) => {
            const aRep = a.at_school ? 1 : 0;
            const bRep = b.at_school ? 1 : 0;
            if (aRep !== bRep) return bRep - aRep;
            return a.name.localeCompare(b.name);
          });
        setCollegeMajors(offered.length > 0 ? offered : list.slice(0, 80));
      })
      .catch(() => {
        if (active) setCollegeMajors([]);
      })
      .finally(() => {
        if (active) setLoadingMajors(false);
      });
    return () => {
      active = false;
    };
  }, [profile.collegeId, profile.degreeType]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const timer = setTimeout(() => {
      setSearchingColleges(true);
      fetch(`/api/colleges?q=${encodeURIComponent(collegeQuery)}&limit=12`)
        .then((r) => r.json())
        .then((d: { colleges?: CollegeSummary[] }) => {
          setSearchResults(d.colleges ?? []);
        })
        .catch(() => setSearchResults([]))
        .finally(() => setSearchingColleges(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [collegeQuery, dropdownOpen]);

  const filteredMajors = majorFilter.trim()
    ? collegeMajors.filter(
        (m) =>
          m.name.toLowerCase().includes(majorFilter.toLowerCase()) ||
          m.cip_code.includes(majorFilter.trim())
      )
    : collegeMajors;

  const hasCurrentMajor = filteredMajors.some(
    (m) => m.name.toLowerCase() === profile.major.toLowerCase()
  );

  function switchInputMode(mode: "estimate" | "award_letter") {
    if (mode === "estimate") {
      onChangeProfile({
        ...profile,
        inputMode: "estimate",
        awardOverride: null,
      });
    } else {
      const text = awardText.trim() ? awardText : SAMPLE_AWARD_LETTER;
      if (!awardText.trim()) setAwardText(text);
      const parsed = parseAwardLetterText(text);
      onChangeProfile({
        ...profile,
        inputMode: "award_letter",
        workContribution: parsed.workStudyAmount || profile.workContribution,
        awardOverride: {
          tuition: parsed.tuition,
          roomAndBoard: parsed.roomAndBoard,
          otherExpenses: parsed.otherExpenses,
          grantsTotal: parsed.totalGrants,
          disguisedLoansTotal: parsed.disguisedLoansTotal,
        },
      });
    }
  }

  async function handlePdfUpload(file: File | null | undefined) {
    if (!file) return;
    setPdfLoading(true);
    setPdfStatus(null);
    try {
      const extracted = await extractTextFromPdfFile(file);
      if (!extracted) {
        setPdfStatus("No selectable text found in PDF. Try pasting text directly.");
        return;
      }
      setAwardText(extracted);
      const parsed = parseAwardLetterText(extracted);
      setPdfStatus(`Extracted "${file.name}" locally in browser (zero upload).`);
      if (parsed.tuition > 0) {
        const next: StudentProfileInput = {
          ...profile,
          inputMode: "award_letter",
          workContribution: parsed.workStudyAmount || profile.workContribution,
          awardOverride: {
            tuition: parsed.tuition,
            roomAndBoard: parsed.roomAndBoard,
            otherExpenses: parsed.otherExpenses,
            grantsTotal: parsed.totalGrants,
            disguisedLoansTotal: parsed.disguisedLoansTotal,
          },
        };
        onChangeProfile(next);
        onSubmit(next);
      }
    } catch (err) {
      setPdfStatus(err instanceof Error ? err.message : "Could not read PDF file.");
    } finally {
      setPdfLoading(false);
    }
  }

  function handleDownloadSamplePdf() {
    const blob = generateSampleAwardPdfBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Purdue-2026-Sample-Financial-Aid-Offer.pdf";
    a.click();
    URL.revokeObjectURL(url);
  }

  function applySampleAwardAndSolve() {
    setAwardText(SAMPLE_AWARD_LETTER);
    const parsed = parseAwardLetterText(SAMPLE_AWARD_LETTER);
    const next: StudentProfileInput = {
      ...profile,
      collegeId: "243780",
      collegeName: "Purdue University-Main Campus",
      major: "Computer Science",
      homeState: "IL",
      housing: "on_campus",
      parentContribution: 15000,
      workContribution: parsed.workStudyAmount,
      outsideScholarship: 0,
      inputMode: "award_letter",
      awardOverride: {
        tuition: parsed.tuition,
        roomAndBoard: parsed.roomAndBoard,
        otherExpenses: parsed.otherExpenses,
        grantsTotal: parsed.totalGrants,
        disguisedLoansTotal: parsed.disguisedLoansTotal,
      },
    };
    setCollegeQuery("Purdue University-Main Campus");
    onChangeProfile(next);
    onSubmit(next);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inputMode === "award_letter" && parsedAward && parsedAward.tuition > 0) {
      const next: StudentProfileInput = {
        ...profile,
        inputMode: "award_letter",
        awardOverride: {
          tuition: parsedAward.tuition,
          roomAndBoard: parsedAward.roomAndBoard,
          otherExpenses: parsedAward.otherExpenses,
          grantsTotal: parsedAward.totalGrants,
          disguisedLoansTotal: parsedAward.disguisedLoansTotal,
        },
      };
      onChangeProfile(next);
      onSubmit(next);
      return;
    }
    onSubmit(profile);
  }

  return (
    <aside
      aria-label="Student profile and optimization parameters"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 flex flex-col gap-4 lg:sticky lg:top-6"
    >
      {/* Dual Input Mode Switcher */}
      <div
        role="group"
        aria-label="Input mode"
        className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
      >
        <button
          type="button"
          onClick={() => switchInputMode("estimate")}
          className={`py-1.5 px-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
            inputMode === "estimate"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          Estimate from income
        </button>
        <button
          type="button"
          onClick={() => switchInputMode("award_letter")}
          className={`py-1.5 px-2 rounded-md text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
            inputMode === "award_letter"
              ? "bg-[var(--bg-surface)] text-[var(--accent-signal)] shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <FileSearch className="w-3.5 h-3.5" aria-hidden="true" />
          Audit award letter
        </button>
      </div>

      {/* Mode A: Sample Presets */}
      {inputMode === "estimate" ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--accent-signal)]" aria-hidden="true" />
              Sample rescue cases
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">1-click live solve</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {STUDENT_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  disabled={loading}
                  className={`text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                    isActive
                      ? "border-[var(--accent-signal)] bg-[var(--accent-soft)] text-[var(--ink-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] text-[var(--ink-primary)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{preset.label}</span>
                    <span
                      className={`text-[11px] font-medium ${
                        isActive ? "text-[var(--accent-signal)]" : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {preset.profile.homeState}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-snug">
                    {preset.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Mode B: Financial Aid Award Letter Paste & Deception Trap Auditor */
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-[var(--ink-primary)] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[var(--status-infeasible)]" aria-hidden="true" />
              Award letter trap detector
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSamplePdf}
                className="text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-0.5 cursor-pointer"
                title="Download a real sample PDF to test drag-and-drop parsing"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                Sample PDF
              </button>
              <button
                type="button"
                onClick={applySampleAwardAndSolve}
                disabled={loading}
                className="text-[11px] font-semibold text-[var(--accent-signal)] hover:underline cursor-pointer"
              >
                Load &amp; solve
              </button>
            </div>
          </div>

          {/* 100% Local Client-Side PDF Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handlePdfUpload(e.dataTransfer.files?.[0]);
            }}
            className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2.5 text-center"
          >
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Upload college financial aid award letter PDF"
              onChange={(e) => handlePdfUpload(e.target.files?.[0])}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              disabled={pdfLoading}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-signal)] cursor-pointer"
            >
              {pdfLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Extracting PDF locally...
                </>
              ) : (
                <>
                  <FileUp className="w-3.5 h-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
                  Upload or drop offer PDF (100% browser-local)
                </>
              )}
            </button>
            {pdfStatus && (
              <p className="text-[10px] text-[var(--status-feasible)] font-medium mt-1">
                {pdfStatus}
              </p>
            )}
          </div>
          <textarea
            aria-label="Paste college financial aid award letter text"
            rows={6}
            value={awardText}
            onChange={(e) => {
              setAwardText(e.target.value);
              const parsed = parseAwardLetterText(e.target.value);
              if (parsed.tuition > 0) {
                onChangeProfile({
                  ...profile,
                  inputMode: "award_letter",
                  workContribution: parsed.workStudyAmount,
                  awardOverride: {
                    tuition: parsed.tuition,
                    roomAndBoard: parsed.roomAndBoard,
                    otherExpenses: parsed.otherExpenses,
                    grantsTotal: parsed.totalGrants,
                    disguisedLoansTotal: parsed.disguisedLoansTotal,
                  },
                });
              }
            }}
            placeholder="Paste tuition, housing, grants, work-study, and loans from your offer letter..."
            className="w-full p-2.5 text-[11px] font-mono leading-relaxed rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
          />

          {parsedAward && parsedAward.tuition > 0 && (
            <div className="rounded-lg border border-[var(--status-infeasible-border)] bg-[var(--status-infeasible-bg)] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="font-sans text-[var(--ink-secondary)]">Letter claimed net:</span>
                <span className="line-through text-[var(--ink-muted)]">
                  {formatCurrency(parsedAward.claimedNetPrice)}/yr
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-sans font-bold text-[var(--status-infeasible)]">
                  True audited net price:
                </span>
                <span className="font-extrabold text-[var(--status-infeasible)]">
                  {formatCurrency(parsedAward.trueNetPrice)}/yr
                </span>
              </div>
              {parsedAward.traps.length > 0 && (
                <div className="pt-1.5 border-t border-red-200/80 space-y-1.5">
                  {parsedAward.traps.map((trap) => (
                    <div key={trap.id} className="text-[11px] leading-snug">
                      <div className="font-bold text-[var(--status-infeasible)] flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {trap.title}
                      </div>
                      <p className="text-[var(--ink-secondary)] mt-0.5">{trap.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <hr className="border-[var(--border-hairline)]" />

      {/* Main live profile form */}
      <form onSubmit={handleFormSubmit} className="flex flex-col gap-3.5">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-[var(--ink-secondary)]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Student profile</h2>
        </div>

        {/* College live search */}
        <div ref={searchBoxRef} className="relative">
          <label
            htmlFor="college-search"
            className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
          >
            Target university (6,000+ U.S. schools)
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="college-search"
              name="college"
              type="text"
              value={collegeQuery}
              onFocus={() => setDropdownOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setDropdownOpen(false);
                }
              }}
              onChange={(e) => {
                setCollegeQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search MIT, UCLA, Purdue, NYU..."
              autoComplete="off"
              spellCheck={false}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            />
          </div>

          {dropdownOpen && (
            <div
              role="listbox"
              aria-label="Matching universities"
              className="absolute z-30 mt-1 w-full bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg shadow-lg max-h-64 overflow-y-auto"
            >
              {searchingColleges ? (
                <div className="px-3 py-3 text-xs text-[var(--ink-muted)] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Searching IPEDS directory...
                </div>
              ) : searchResults.length === 0 ? (
                <div className="px-3 py-3 text-xs text-[var(--ink-muted)]">
                  No matching schools found. Try full name or acronym.
                </div>
              ) : (
                searchResults.map((school) => (
                  <button
                    key={school.unit_id}
                    type="button"
                    role="option"
                    aria-selected={school.unit_id === profile.collegeId}
                    onClick={() => {
                      const nextDeg = school.degrees.includes(profile.degreeType)
                        ? profile.degreeType
                        : school.degrees[0] ?? "bachelors";
                      setCollegeQuery(school.name);
                      setDropdownOpen(false);
                      onChangeProfile({
                        ...profile,
                        collegeId: school.unit_id,
                        collegeName: school.name,
                        degreeType: nextDeg,
                        housing: school.default_housing,
                      });
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] last:border-b-0 cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                      {school.name}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] flex items-center justify-between mt-0.5">
                      <span>
                        {school.city}, {school.state}
                      </span>
                      <span className="capitalize">{school.sector}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Major selector */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="major-select"
              className="text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Intended major
            </label>
            {loadingMajors && (
              <span className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                Loading pay
              </span>
            )}
          </div>
          <input
            type="text"
            aria-label="Filter majors"
            value={majorFilter}
            onChange={(e) => setMajorFilter(e.target.value)}
            placeholder="Filter majors (e.g., Nursing, Economics)..."
            className="w-full px-3 py-1.5 mb-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
          />
          <select
            id="major-select"
            name="major"
            value={profile.major}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                major: e.target.value,
              })
            }
            className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
          >
            {!hasCurrentMajor && <option value={profile.major}>{profile.major}</option>}
            {filteredMajors.slice(0, 150).map((m) => (
              <option key={m.cip_code} value={m.name}>
                {m.name}
                {m.pay?.amount ? ` (~${formatCurrency(m.pay.amount)}/yr)` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Home state & Family income */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label
              htmlFor="home-state"
              className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
            >
              Home state
            </label>
            <select
              id="home-state"
              name="homeState"
              value={profile.homeState}
              onChange={(e) =>
                onChangeProfile({ ...profile, homeState: e.target.value })
              }
              className="w-full px-2 py-2 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            >
              {US_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label
              htmlFor="family-income"
              className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
            >
              Annual family income
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--ink-muted)] font-mono">
                $
              </span>
              <input
                id="family-income"
                name="familyIncome"
                type="text"
                inputMode="numeric"
                value={profile.familyIncome}
                onChange={(e) => {
                  const num = Number(e.target.value.replace(/[^\d]/g, "")) || 0;
                  onChangeProfile({ ...profile, familyIncome: Math.min(1000000, num) });
                }}
                className="w-full pl-7 pr-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Housing radio group */}
        <fieldset>
          <legend className="text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
            Baseline housing
          </legend>
          <div className="grid grid-cols-3 gap-1.5">
            {HOUSING_OPTIONS.map((opt) => {
              const checked = profile.housing === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex flex-col items-start px-2 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    checked
                      ? "border-[var(--accent-signal)] bg-[var(--accent-soft)] text-[var(--ink-primary)] font-semibold"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="housing"
                    value={opt.value}
                    checked={checked}
                    onChange={() => onChangeProfile({ ...profile, housing: opt.value })}
                    className="sr-only"
                  />
                  <span>{opt.label}</span>
                  <span className="text-[10px] font-normal text-[var(--ink-muted)] mt-0.5">
                    {opt.hint}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Annual contributions */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label
              htmlFor="parent-contrib"
              className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1"
            >
              Family/yr
            </label>
            <input
              id="parent-contrib"
              name="parentContribution"
              type="text"
              inputMode="numeric"
              value={profile.parentContribution}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  parentContribution: Number(e.target.value.replace(/[^\d]/g, "")) || 0,
                })
              }
              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
          </div>
          <div>
            <label
              htmlFor="work-contrib"
              className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1"
            >
              Work/yr
            </label>
            <input
              id="work-contrib"
              name="workContribution"
              type="text"
              inputMode="numeric"
              value={profile.workContribution}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  workContribution: Number(e.target.value.replace(/[^\d]/g, "")) || 0,
                })
              }
              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
          </div>
          <div>
            <label
              htmlFor="outside-grant"
              className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1"
            >
              Outside aid/yr
            </label>
            <input
              id="outside-grant"
              name="outsideScholarship"
              type="text"
              inputMode="numeric"
              value={profile.outsideScholarship}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  outsideScholarship: Number(e.target.value.replace(/[^\d]/g, "")) || 0,
                })
              }
              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
          </div>
        </div>

        {/* Collapsible Current College / Grad School (College+) Options */}
        <details className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
          <summary className="text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer select-none">
            Current student / grad school options
          </summary>
          <div className="mt-2.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="degree-type"
                  className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1"
                >
                  Degree level
                </label>
                <select
                  id="degree-type"
                  value={profile.degreeType}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      degreeType: e.target.value as DegreeType,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-white"
                >
                  <option value="bachelors">Bachelor&apos;s</option>
                  <option value="masters">Master&apos;s (Grad)</option>
                  <option value="associates">Associate&apos;s</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="years-remaining"
                  className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1"
                >
                  Years remaining
                </label>
                <select
                  id="years-remaining"
                  value={profile.yearsRemaining ?? ""}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      yearsRemaining: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-white"
                >
                  <option value="">Default (full)</option>
                  <option value="1">1 year left</option>
                  <option value="2">2 years left</option>
                  <option value="3">3 years left</option>
                  <option value="4">4 years</option>
                </select>
              </div>
            </div>
            <div>
              <label
                htmlFor="existing-debt"
                className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1"
              >
                Existing student loans already owed ($)
              </label>
              <input
                id="existing-debt"
                type="text"
                inputMode="numeric"
                value={profile.existingDebtBalance ?? 0}
                onChange={(e) => {
                  const val = Number(e.target.value.replace(/[^\d]/g, "")) || 0;
                  onChangeProfile({
                    ...profile,
                    existingDebtBalance: val > 0 ? Math.min(250000, val) : undefined,
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border border-[var(--border-hairline)] bg-white"
              />
            </div>
          </div>
        </details>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-1 py-2.5 px-4 rounded-lg bg-[var(--ink-primary)] hover:bg-[#16365e] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Solving 7 pathways live...
            </>
          ) : (
            <>
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              {inputMode === "award_letter"
                ? "Audit offer & run 7-lever solve"
                : "Run 7-lever optimization"}
            </>
          )}
        </button>

        <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed flex items-start gap-1.5">
          <Building2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Live costs, grants, projected salaries, and metro living-wage caps are computed directly
            by GradBuddy&apos;s HiGHS solver. Family income is never stored.
          </span>
        </p>
      </form>
    </aside>
  );
}
