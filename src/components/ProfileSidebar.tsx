"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Building2,
  GraduationCap,
  Loader2,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type {
  CollegeDetail,
  CollegeSummary,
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

  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Sync displayed college name when preset changes
  useEffect(() => {
    if (profile.collegeName) {
      setCollegeQuery(profile.collegeName);
    }
  }, [profile.collegeId, profile.collegeName]);

  // Close college dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Fetch majors for currently selected college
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

  // Debounced live college search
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

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(profile);
  }

  return (
    <aside
      aria-label="Student profile and optimization parameters"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 flex flex-col gap-5 lg:sticky lg:top-6"
    >
      {/* Quick-start presets */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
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
                className={`text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer ${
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

      <hr className="border-[var(--border-hairline)]" />

      {/* Main live profile form */}
      <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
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
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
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

        {/* Major selector with projected pay */}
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
                Loading pay data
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
            className="w-full px-3 py-2.5 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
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
        <div className="grid grid-cols-3 gap-2.5">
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
              className="w-full px-2.5 py-2.5 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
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
                className="w-full pl-7 pr-3 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Housing radio group (3 mutually exclusive options -> visible radios per Modern Web Guidance) */}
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
                  className={`flex flex-col items-start px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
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
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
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
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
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
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-1 py-3 px-4 rounded-lg bg-[var(--ink-primary)] hover:bg-[#16365e] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Solving 6 pathways live...
            </>
          ) : (
            <>
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              Run 6-lever optimization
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
