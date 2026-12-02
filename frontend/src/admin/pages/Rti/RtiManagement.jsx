import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, Edit3, ExternalLink, Mail, Phone, Plus, Trash2 } from "lucide-react";
import { rtiPageService } from "../../../services/contentService";
import Modal from "../../components/Modal";
import Loading from "../../components/Loading";
import { Field, inputClass, textareaClass } from "../../components/form.jsx";

const languages = [["", "English"], ["Si", "Sinhala"], ["Ta", "Tamil"]];

// Page banner (shown above the section; translated automatically by the site).
const bannerFields = [
  ["heroLabel", "Banner label"],
  ["heroTitle", "Banner title / English panel title"],
  ["heroIntro", "Banner introduction", true],
];

// Section text shown only in the visitor's selected language.
const localisedPageFields = [
  ["sectionLabel", "Section label"],
  ["sectionTitle", "Section title"],
  ["sectionIntro", "Section introduction", true],
];

// Sinhala/Tamil versions of the dark panel title (English uses the banner title).
const panelTitleFields = [["titleSi", "Panel title (Sinhala)"], ["titleTa", "Panel title (Tamil)"]];

const pageFields = [
  ...bannerFields,
  ...localisedPageFields.flatMap(([key, label, long]) => languages.map(([suffix]) => [`${key}${suffix}`, label, long])),
  ...panelTitleFields,
];
const officerFields = [["role", "Role"], ["name", "Name"], ["designation", "Designation"], ["address", "Official address"]];

const emptyOfficer = () => ({
  ...Object.fromEntries(officerFields.flatMap(([key]) => languages.map(([suffix]) => [`${key}${suffix}`, ""]))),
  phones: "",
  emails: "",
});

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const splitList = (value) => String(value || "").split(/[\n,;]/).map((item) => item.trim()).filter(Boolean);

export default function RtiManagement() {
  const [data, setData] = useState(null);
  const [pageForm, setPageForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [deleteIndex, setDeleteIndex] = useState(null);

  const load = useCallback(async () => {
    try {
      const result = await rtiPageService.get();
      setData(result.data);
      setPageForm(Object.fromEntries(pageFields.map(([key]) => [key, result.data[key] || ""])));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load Right to Information page");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Opened from the canvas editor's "+ Add / manage officers" button.
  useEffect(() => {
    if (!data || new URLSearchParams(window.location.search).get("create") !== "1") return;
    setDialog((current) => current || { index: null, form: { ...emptyOfficer(), phones: "", emails: "" } });
  }, [data]);

  const persist = async (payload, message) => {
    setSaving(true);
    try {
      const result = await rtiPageService.update(payload);
      setData(result.data);
      toast.success(message);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save Right to Information page");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const savePage = (event) => {
    event.preventDefault();
    persist(pageForm, "Page text updated");
  };

  const saveOfficers = (officers, message) => persist({ officers }, message);

  const saveOfficer = async (event) => {
    event.preventDefault();
    const form = dialog.form;
    const emails = splitList(form.emails);
    const invalid = emails.find((email) => !EMAIL_RE.test(email));
    if (invalid) {
      toast.error(`"${invalid}" is not a valid email address`);
      return;
    }
    const officer = { ...form, emails, phones: splitList(form.phones) };
    const officers = [...data.officers];
    if (dialog.index === null) officers.push(officer);
    else officers[dialog.index] = officer;
    if (await saveOfficers(officers, "Officer saved")) setDialog(null);
  };

  const removeOfficer = async () => {
    if (await saveOfficers(data.officers.filter((_, index) => index !== deleteIndex), "Officer removed")) setDeleteIndex(null);
  };

  const moveOfficer = (index, direction) => {
    const officers = [...data.officers];
    const target = index + direction;
    if (target < 0 || target >= officers.length) return;
    [officers[index], officers[target]] = [officers[target], officers[index]];
    saveOfficers(officers, "Order updated");
  };

  const openDialog = (index = null) => {
    const source = index === null ? emptyOfficer() : { ...emptyOfficer(), ...data.officers[index] };
    setDialog({
      index,
      form: {
        ...source,
        phones: Array.isArray(source.phones) ? source.phones.join("\n") : source.phones,
        emails: Array.isArray(source.emails) ? source.emails.join("\n") : source.emails,
      },
    });
  };

  const setFormValue = (key, value) => setDialog((current) => ({ ...current, form: { ...current.form, [key]: value } }));

  if (loading) return <Loading label="Loading Right to Information page..." />;
  if (!data || !pageForm) return <p className="text-red-600">Right to Information page could not be loaded.</p>;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#092f3b]">Right to Information</h1>
          <p className="text-sm text-slate-500 mt-1">Manage the public RTI page, the Designated Officer and Information Officer details, telephone numbers and email addresses.</p>
        </div>
        <a href="/right-to-information" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-[#092f3b] hover:bg-slate-50">
          <ExternalLink size={16} /> View public page
        </a>
      </div>

      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-bold text-lg text-[#092f3b]">Officers</h2>
            <p className="text-sm text-slate-500">Shown as contact cards on the public page, in this order.</p>
          </div>
          <button type="button" onClick={() => openDialog()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold"><Plus size={16} /> Add officer</button>
        </div>
        {data.officers.length === 0 && <p className="text-sm text-slate-500">No officers yet.</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {data.officers.map((officer, index) => (
            <article key={`${officer.role}-${index}`} className="rounded-2xl border border-slate-200 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold tracking-[.12em] uppercase text-red-600">{officer.role}</p>
                  <h3 className="mt-1 font-bold text-[#092f3b]">{officer.name}</h3>
                  <p className="text-sm text-slate-500">{officer.designation}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button type="button" title="Move up" aria-label="Move up" disabled={saving || index === 0} onClick={() => moveOfficer(index, -1)} className="p-2 text-slate-600 disabled:opacity-30"><ArrowUp size={17} /></button>
                  <button type="button" title="Move down" aria-label="Move down" disabled={saving || index === data.officers.length - 1} onClick={() => moveOfficer(index, 1)} className="p-2 text-slate-600 disabled:opacity-30"><ArrowDown size={17} /></button>
                  <button type="button" title="Edit" aria-label="Edit" onClick={() => openDialog(index)} className="p-2 text-blue-700"><Edit3 size={17} /></button>
                  <button type="button" title="Delete" aria-label="Delete" onClick={() => setDeleteIndex(index)} className="p-2 text-red-600"><Trash2 size={17} /></button>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-[#092f3b]">
                {(officer.phones || []).map((phone) => <p key={phone} className="flex items-center gap-2"><Phone size={14} className="text-red-600" />{phone}</p>)}
                {(officer.emails || []).map((email) => <p key={email} className="flex items-center gap-2 break-all"><Mail size={14} className="text-red-600" />{email}</p>)}
              </div>
            </article>
          ))}
        </div>
      </section>

      <form onSubmit={savePage} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div>
          <h2 className="font-bold text-lg text-[#092f3b]">Page text</h2>
          <p className="text-sm text-slate-500">Visitors see only the language they select on the website. Empty Sinhala or Tamil fields fall back to English.</p>
        </div>
        <fieldset className="rounded-xl border border-slate-200 p-4">
          <legend className="px-2 text-sm font-bold text-[#092f3b]">Page banner</legend>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {bannerFields.map(([key, label, long]) => (
              <Field key={key} label={label}>
                {long ? (
                  <textarea className={`${textareaClass} min-h-[90px]`} value={pageForm[key]} onChange={(event) => setPageForm((current) => ({ ...current, [key]: event.target.value }))} />
                ) : (
                  <input className={inputClass} value={pageForm[key]} onChange={(event) => setPageForm((current) => ({ ...current, [key]: event.target.value }))} />
                )}
              </Field>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {panelTitleFields.map(([key, label]) => (
              <Field key={key} label={label}>
                <input className={inputClass} value={pageForm[key]} onChange={(event) => setPageForm((current) => ({ ...current, [key]: event.target.value }))} />
              </Field>
            ))}
          </div>
        </fieldset>
        {localisedPageFields.map(([key, label, long]) => (
          <fieldset key={key} className="rounded-xl border border-slate-200 p-4">
            <legend className="px-2 text-sm font-bold text-[#092f3b]">{label}</legend>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {languages.map(([suffix, language]) => {
                const field = `${key}${suffix}`;
                return (
                  <Field key={field} label={language}>
                    {long ? (
                      <textarea className={`${textareaClass} min-h-[90px]`} value={pageForm[field]} onChange={(event) => setPageForm((current) => ({ ...current, [field]: event.target.value }))} />
                    ) : (
                      <input className={inputClass} value={pageForm[field]} onChange={(event) => setPageForm((current) => ({ ...current, [field]: event.target.value }))} />
                    )}
                  </Field>
                );
              })}
            </div>
          </fieldset>
        ))}
        <button disabled={saving} className="px-5 py-2.5 rounded-lg bg-red-600 text-white font-semibold disabled:opacity-50">{saving ? "Saving..." : "Save page text"}</button>
      </form>

      <Modal open={!!dialog} onClose={() => setDialog(null)} title={dialog?.index === null ? "Add officer" : "Edit officer"} size="lg">
        {dialog && <form onSubmit={saveOfficer} className="space-y-6">
          {officerFields.map(([key, label]) => (
            <fieldset key={key} className="rounded-xl border border-slate-200 p-4">
              <legend className="px-2 text-sm font-bold text-[#092f3b]">{label}</legend>
              <div className="grid gap-3 md:grid-cols-3">
                {languages.map(([suffix, language]) => (
                  <Field key={suffix} label={language} required={!suffix && (key === "role" || key === "name")}>
                    <input className={inputClass} required={!suffix && (key === "role" || key === "name")} value={dialog.form[`${key}${suffix}`] || ""} onChange={(event) => setFormValue(`${key}${suffix}`, event.target.value)} />
                  </Field>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Telephone numbers" hint="One per line">
              <textarea className={`${textareaClass} min-h-[90px]`} value={dialog.form.phones} onChange={(event) => setFormValue("phones", event.target.value)} placeholder="+94 11 2106758" />
            </Field>
            <Field label="Email addresses" hint="One per line">
              <textarea className={`${textareaClass} min-h-[90px]`} value={dialog.form.emails} onChange={(event) => setFormValue("emails", event.target.value)} placeholder="officer@ceypetco.gov.lk" />
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setDialog(null)} className="px-4 py-2 rounded-lg border border-slate-300">Cancel</button>
            <button disabled={saving} className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold disabled:opacity-50">{saving ? "Saving..." : "Save officer"}</button>
          </div>
        </form>}
      </Modal>

      <Modal open={deleteIndex !== null} onClose={() => setDeleteIndex(null)} title="Remove officer" size="sm">
        <p className="text-sm text-slate-600 mb-6">Remove this officer from the public Right to Information page?</p>
        <div className="flex justify-end gap-3"><button onClick={() => setDeleteIndex(null)} className="px-4 py-2 rounded-lg border border-slate-300">Cancel</button><button onClick={removeOfficer} disabled={saving} className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold disabled:opacity-50">{saving ? "Removing..." : "Remove"}</button></div>
      </Modal>
    </div>
  );
}
