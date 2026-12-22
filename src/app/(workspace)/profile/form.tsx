"use client";

import { FormError } from "@/components/form-error";

import { useActionState, useState } from "react";
import { goalOptions } from "@/lib/profile/input";
import { saveProfileForm } from "./actions";

type Field = {
  name: string;
  label: string;
  type?: "date" | "number" | "time" | "text" | "textarea";
  options?: readonly (readonly [string, string])[];
  placeholder?: string;
};

const yesNo = [["", "Choose if applicable"], ["yes", "Yes"], ["no", "No"]] as const;
const steps: { title: string; fields: Field[] }[] = [
  {
    title: "Personal information",
    fields: [
      { name: "name", label: "Full name" }, { name: "dateOfBirth", label: "Date of birth", type: "date" },
      { name: "physiologicalSex", label: "Sex used for applicable calculations", options: [["", "Choose if applicable"], ["female", "Female"], ["male", "Male"], ["other", "Another or unspecified"]] },
      { name: "gender", label: "Gender (optional)" }, { name: "country", label: "Country code", placeholder: "PK" },
      { name: "city", label: "City" }, { name: "locale", label: "Language tag", placeholder: "en-PK" },
      { name: "timeZone", label: "Time zone", placeholder: "Asia/Karachi" },
    ],
  },
  {
    title: "Body measurements",
    fields: [
      { name: "heightUnit", label: "Height unit", options: [["cm", "Centimeters"], ["ft-in", "Feet and inches"]] },
      { name: "height", label: "Height (centimeters or whole feet)", type: "number" },
      { name: "heightInches", label: "Additional inches for feet and inches", type: "number" },
      { name: "weightUnit", label: "Weight unit", options: [["kg", "Kilograms"], ["lb", "Pounds"]] },
      { name: "currentWeight", label: "Current weight", type: "number" },
      { name: "targetWeight", label: "Target weight", type: "number" },
      { name: "measurementUnit", label: "Circumference unit", options: [["cm", "Centimeters"], ["in", "Inches"]] },
      ...["Waist", "Hip", "Chest", "Neck", "Arm", "Thigh"].map((label) => ({ name: label.toLowerCase(), label, type: "number" as const })),
      { name: "bodyFat", label: "Body fat (%)", type: "number" },
      { name: "muscleMass", label: "Muscle mass (selected weight unit)", type: "number" },
    ],
  },
  {
    title: "Lifestyle",
    fields: [
      { name: "activityLevel", label: "Activity level", options: [
        ["", "Choose if applicable"], ["sedentary", "Sedentary"], ["light", "Lightly active"],
        ["moderate", "Moderately active"], ["very", "Very active"], ["extreme", "Extremely active"],
      ] },
      { name: "gymUser", label: "Do you use a gym?", options: yesNo },
      { name: "workoutsPerWeek", label: "Workouts per week", type: "number" },
      { name: "workoutMinutes", label: "Workout duration (minutes)", type: "number" },
      { name: "workoutTime", label: "Preferred workout time", type: "time" },
      { name: "occupationActivity", label: "Activity at work" },
      { name: "walkingMinutes", label: "Daily walking (minutes)", type: "number" },
      { name: "sleepHours", label: "Typical sleep (hours)", type: "number" },
      { name: "waterMl", label: "Typical daily water (mL)", type: "number" },
    ],
  },
  {
    title: "Diet and food preferences",
    fields: [
      { name: "dietPattern", label: "Dietary pattern", options: [["", "Choose if applicable"], ["vegetarian", "Vegetarian"], ["vegan", "Vegan"], ["non-vegetarian", "Non-vegetarian"]] },
      { name: "halal", label: "Require halal foods?", options: yesNo },
      { name: "allergies", label: "Food allergies (one per line)", type: "textarea" },
      { name: "intolerances", label: "Food intolerances (one per line)", type: "textarea" },
      { name: "preferredFoods", label: "Preferred foods (one per line)", type: "textarea" },
      { name: "dislikedFoods", label: "Disliked foods (one per line)", type: "textarea" },
      { name: "localAvailability", label: "Locally available foods (one per line)", type: "textarea" },
      { name: "mealsPerDay", label: "Meals per day", type: "number" },
      { name: "canCook", label: "Can you cook at home?", options: yesNo },
      { name: "cookingMinutes", label: "Available cooking time (minutes)", type: "number" },
    ],
  },
  {
    title: "Medical information",
    fields: [
      { name: "conditions", label: "Existing conditions (one per line)", type: "textarea" },
      { name: "medications", label: "Current medications (one per line)", type: "textarea" },
      { name: "supplements", label: "Current supplements (one per line)", type: "textarea" },
      { name: "pregnancyStatus", label: "Pregnancy or breastfeeding", options: [["", "Leave unspecified"], ["not-applicable", "Not applicable"], ["pregnant", "Pregnant"], ["breastfeeding", "Breastfeeding"]] },
      { name: "clinicianNotes", label: "Clinician-provided dietary restrictions", type: "textarea" },
      { name: "medicalNotes", label: "Medical history notes", type: "textarea" },
    ],
  },
  {
    title: "Health goals",
    fields: [{ name: "customGoal", label: "Describe your custom goal" }],
  },
];

function ProfileField({ field, value }: { field: Field; value?: string }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {field.label}
      {field.options ? (
        <select name={field.name} defaultValue={value} className="auth-input">
          {field.options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      ) : field.type === "textarea" ? (
        <textarea name={field.name} defaultValue={value} rows={3} className="auth-input" />
      ) : (
        <input name={field.name} type={field.type ?? "text"} defaultValue={value} placeholder={field.placeholder}
          step={field.type === "number" ? "0.01" : undefined} className="auth-input" />
      )}
    </label>
  );
}

export function ProfileForm({ initial, activeGoals }: { initial: Record<string, string>; activeGoals: string[] }) {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState(saveProfileForm, { message: "", success: false });
  const last = step === steps.length - 1;

  return (
    <form action={action} noValidate className="grid gap-5">
      <nav aria-label="Profile sections" className="flex flex-wrap gap-2">
        {steps.map(({ title }, index) => (
          <button key={title} type="button" aria-current={index === step ? "step" : undefined}
            onClick={() => setStep(index)} className="rounded-full border border-[#9db5ac] px-3 py-2 text-sm aria-[current=step]:bg-[#e8f5f0]">
            {title}
          </button>
        ))}
      </nav>
      {steps.map(({ title, fields }, index) => (
        <fieldset key={title} hidden={index !== step} className={index === step ? "grid gap-4 sm:grid-cols-2" : undefined}>
          <legend className="mb-4 text-xl font-semibold">{title}</legend>
          {index === steps.length - 1 && (
            <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
              {Object.entries(goalOptions).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="goals" value={value} defaultChecked={activeGoals.includes(value)} />
                  {label}
                </label>
              ))}
            </div>
          )}
          {fields.map((field) => <ProfileField key={field.name} field={field} value={initial[field.name]} />)}
        </fieldset>
      ))}
      {state.success
        ? <p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">{state.message}</p>
        : <FormError message={state.message} />}
      <div className="flex flex-wrap justify-between gap-3">
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="px-3 underline underline-offset-4">Back</button>}
        {last
          ? <button type="submit" disabled={pending} className="auth-button">{pending ? "Saving…" : "Save health profile"}</button>
          : <button type="button" onClick={() => setStep(step + 1)} className="auth-button">Continue</button>}
      </div>
    </form>
  );
}
