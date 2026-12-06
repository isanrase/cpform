"use client";

import { useState } from "react";
import { deleteForm } from "@/app/actions/editor";
import { DEFAULT_THEME, FONTS, fontStack } from "@/lib/theme";
import { LOCALES, type EditorSnapshot, type Locale } from "@/lib/types";
import { isHttpUrl, isSafeRedirect } from "@/lib/urls";

function UrlField({
  label,
  hint,
  value,
  placeholder,
  validate,
  invalid,
  onCommit,
}: {
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  validate: (value: string) => boolean;
  invalid: string;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }
  const trimmed = draft.trim();
  const showError = trimmed.length > 0 && !validate(trimmed);
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <input
        className="field"
        value={draft}
        placeholder={placeholder}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          const clean = next.trim();
          if (!clean || validate(clean)) onCommit(clean);
        }}
      />
      <span className={`text-xs font-normal ${showError ? "text-rose" : "text-muted"}`}>{showError ? invalid : hint}</span>
    </label>
  );
}

export function AppearancePanel({
  form,
  onChange,
}: {
  form: EditorSnapshot;
  onChange: (form: EditorSnapshot) => void;
}) {
  function setTheme(patch: Partial<EditorSnapshot["theme"]>) {
    onChange({ ...form, theme: { ...form.theme, ...patch } });
  }
  const colors: { key: "primaryColor" | "backgroundColor" | "textColor"; label: string }[] = [
    { key: "primaryColor", label: "Accent" },
    { key: "backgroundColor", label: "Background" },
    { key: "textColor", label: "Text" },
  ];
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted">People see these colors, this typeface, and this logo on the public form.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {colors.map((color) => (
          <label key={color.key} className="grid gap-1 text-sm font-medium">
            {color.label}
            <span className="flex items-center gap-2">
              <input
                type="color"
                aria-label={color.label}
                value={form.theme[color.key]}
                onChange={(event) => setTheme({ [color.key]: event.target.value })}
              />
              <input
                className="field"
                value={form.theme[color.key]}
                onChange={(event) => setTheme({ [color.key]: event.target.value })}
              />
            </span>
          </label>
        ))}
      </div>
      <label className="grid gap-1 text-sm font-medium">
        Font
        <select className="field" value={form.theme.font} onChange={(event) => setTheme({ font: event.target.value })}>
          {FONTS.map((font) => (
            <option key={font.id} value={font.id}>
              {font.label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-2xl" style={{ fontFamily: fontStack(form.theme.font) }}>
        One question at a time.
      </p>
      <UrlField
        label="Logo URL"
        hint="Optional. Use a direct https link to an image."
        value={form.theme.logoUrl}
        placeholder="https://"
        validate={isHttpUrl}
        invalid="The logo must be an http(s) URL."
        onCommit={(logoUrl) => setTheme({ logoUrl })}
      />
      <button type="button" className="btn btn-secondary justify-self-start" onClick={() => onChange({ ...form, theme: DEFAULT_THEME })}>
        Reset theme
      </button>
    </div>
  );
}

export function EndingPanel({
  form,
  onChange,
}: {
  form: EditorSnapshot;
  onChange: (form: EditorSnapshot) => void;
}) {
  function setThanks(patch: Partial<EditorSnapshot["thankYou"]>) {
    onChange({ ...form, thankYou: { ...form.thankYou, ...patch } });
  }
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted">
        This screen is the last thing people see. The button appears only when the link is set.
      </p>
      <label className="grid gap-1 text-sm font-medium">
        Title
        <input
          className="field"
          value={form.thankYou.title}
          onChange={(event) => setThanks({ title: event.target.value })}
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Message
        <textarea
          className="area"
          value={form.thankYou.message}
          onChange={(event) => setThanks({ message: event.target.value })}
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Button label
        <input
          className="field"
          value={form.thankYou.buttonLabel}
          placeholder="Continue"
          onChange={(event) => setThanks({ buttonLabel: event.target.value })}
        />
      </label>
      <UrlField
        label="Button link"
        hint="An https URL, or a path on this site such as /."
        value={form.thankYou.redirectUrl}
        placeholder="https:// or /thanks"
        validate={isSafeRedirect}
        invalid="Use an http(s) URL or a path starting with /."
        onCommit={(redirectUrl) => setThanks({ redirectUrl })}
      />
    </div>
  );
}

export function SettingsPanel({
  form,
  onChange,
}: {
  form: EditorSnapshot;
  onChange: (form: EditorSnapshot) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="grid gap-5">
      <label className="grid gap-1 text-sm font-medium">
        Public link
        <input
          className="field"
          value={form.slug}
          onChange={(event) =>
            onChange({
              ...form,
              slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 60),
            })
          }
        />
        <span className="text-xs font-normal text-muted">/f/{form.slug || "…"}</span>
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Description
        <textarea
          className="area"
          value={form.description}
          onChange={(event) => onChange({ ...form, description: event.target.value })}
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Respondent language
        <select
          className="field"
          value={form.locale}
          onChange={(event) => onChange({ ...form, locale: event.target.value as Locale })}
        >
          {LOCALES.map((locale) => (
            <option key={locale} value={locale}>
              {locale === "en" ? "English" : locale === "es" ? "Spanish" : "Portuguese"}
            </option>
          ))}
        </select>
        <span className="text-xs font-normal text-muted">
          Buttons, errors, and keyboard hints use this language. Question text stays as you wrote it.
        </span>
      </label>
      <UrlField
        label="Webhook URL"
        hint="On submit, CPForm POSTs the response as JSON. The response is saved even if the request fails."
        value={form.webhookUrl}
        placeholder="https://"
        validate={isHttpUrl}
        invalid="The webhook URL must start with http:// or https://."
        onCommit={(webhookUrl) => onChange({ ...form, webhookUrl })}
      />
      {confirming ? (
        <form action={deleteForm.bind(null, form.id)} className="flex flex-wrap items-center gap-2">
          <span className="text-sm">Delete this form and its responses?</span>
          <button className="btn btn-danger" type="submit">
            Delete form
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <button type="button" className="btn btn-danger justify-self-start" onClick={() => setConfirming(true)}>
          Delete form
        </button>
      )}
    </div>
  );
}
