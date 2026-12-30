"use client";

import { useState } from "react";
import { fa } from "@/lib/fa";
import { EDUCATION_STAGES, initialGrade, STUDY_FIELDS, isStudyField } from "@/lib/grades";

export default function GradeFields({ initial, initialField }: { initial?: string; initialField?: string }) {
  const base = initialGrade(initial);
  const [stage, setStage] = useState(base.stage);
  const [grade, setGrade] = useState(base.grade);
  const [field, setField] = useState<string>(base.stage === "high" && initialField && isStudyField(initialField) ? initialField : "");
  const current = EDUCATION_STAGES.find(s => s.id === stage);
  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="grid gap-1 text-xs">
        {fa.students.educationStage}
        <select value={stage} onChange={(e) => {
          setStage(e.target.value);
          setGrade(e.target.value === "legacy" ? base.grade : "");
          if (e.target.value !== "high") setField("");
        }} className="mm-input">
          <option value="">{fa.students.otherStage}</option>
          {EDUCATION_STAGES.map(s => <option value={s.id} key={s.id}>{s.label}</option>)}
          {base.stage === "legacy" && <option value="legacy">{fa.students.legacyGrade}</option>}
        </select>
      </label>
      <label className="grid gap-1 text-xs">
        {fa.students.grade}
        <select name="grade" value={grade} onChange={e => setGrade(e.target.value)}
          disabled={!stage} required={!!current} className="mm-input">
          {stage !== "legacy" && <option value="">{fa.students.chooseGrade}</option>}
          {current?.grades.map(g => <option key={g} value={g}>{g}</option>)}
          {stage === "legacy" && <option value={base.grade}>{base.grade}</option>}
        </select>
      </label>
      {stage === "high" && (
        <label className="grid gap-1 text-xs col-span-2 animate-fade-in">
          {fa.students.studyField}
          <select name="study_field" value={field} onChange={(e) => setField(e.target.value)} className="mm-input">
            <option value="">{fa.students.chooseStudyField}</option>
            {STUDY_FIELDS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
