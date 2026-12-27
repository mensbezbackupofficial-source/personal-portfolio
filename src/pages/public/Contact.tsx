import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useT } from "../../lib/prefs";
type K = "name" | "email" | "subject" | "message";
const MAX: Record<K, number> = { name: 200, email: 254, subject: 200, message: 5000 };
export default function Contact() {
  const T = useT();
  const [f, setF] = useState<Record<K, string>>({ name: "", email: "", subject: "", message: "" });
  const [errs, setErrs] = useState<Partial<Record<K, string>>>({});
  const [state, setState] = useState<"idle" | "sending" | "ok" | "err" | "off">("idle");
  const validate = () => {
    const e: Partial<Record<K, string>> = {};
    (Object.keys(f) as K[]).forEach(k => { const v = f[k].trim(); if (!v) e[k] = T.contact.req; else if (v.length > MAX[k]) e[k] = T.contact.tooLong; });
    if (!e.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = T.contact.badEmail;
    setErrs(e); return !Object.keys(e).length;
  };
  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    if (!supabase) return setState("off");
    setState("sending");
    try {
      const { error } = await supabase.from("contact_submissions").insert({ name: f.name.trim(), email: f.email.trim(), subject: f.subject.trim(), message: f.message.trim() });
      if (error) {
        // Full detail goes to the developer console only; visitors see the generic localized message.
        console.error("[contact] insert failed:", { code: error.code, message: error.message, details: error.details, hint: error.hint });
        return setState("err");
      }
      setF({ name: "", email: "", subject: "", message: "" }); // clear only after confirmed success
      setState("ok");
    } catch (e) {
      console.error("[contact] unexpected error:", e);
      setState("err");
    }
  };
  const field = (k: K, label: string, ph: string, area = false) => {
    const common = { id: `c-${k}`, className: "input" + (area ? " h-36 resize-y" : ""), placeholder: ph, value: f[k], "aria-invalid": !!errs[k], "aria-describedby": errs[k] ? `e-${k}` : undefined, maxLength: MAX[k] + 50,
      onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) };
    return (<div><label htmlFor={`c-${k}`} className="mb-1.5 block text-sm font-medium">{label}</label>
      {area ? <textarea {...common} /> : <input {...common} type={k === "email" ? "email" : "text"} autoComplete={k === "email" ? "email" : k === "name" ? "name" : "off"} />}
      {errs[k] && <p id={`e-${k}`} role="alert" className="mt-1 text-xs text-red-500">{errs[k]}</p>}</div>);
  };
  return (<div className="mx-auto max-w-2xl">
    <header className="mb-8"><h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{T.sections.contact}</h1><p className="mt-2 text-zinc-600 dark:text-zinc-400">{T.sections.contactSub}</p></header>
    {state === "ok" ? (
      <div role="status" className="card grid place-items-center gap-3 px-6 py-14 text-center"><CheckCircle2 size={36} className="text-emerald-500" aria-hidden /><p className="font-medium">{T.contact.success}</p>
        <button className="btn-ghost" onClick={() => setState("idle")}>{T.contact.another}</button></div>
    ) : (
      <form onSubmit={submit} noValidate className="card space-y-5 p-6 md:p-8">
        <div className="grid gap-5 sm:grid-cols-2">{field("name", T.contact.name, T.contact.namePh)}{field("email", T.contact.email, T.contact.emailPh)}</div>
        {field("subject", T.contact.subject, T.contact.subjectPh)}{field("message", T.contact.message, T.contact.messagePh, true)}
        {(state === "err" || state === "off") && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">{state === "off" ? T.contact.notConfigured : T.contact.error}</p>}
        <button className="btn w-full sm:w-auto" disabled={state === "sending"}><Send size={16} aria-hidden />{state === "sending" ? T.contact.sending : T.contact.send}</button>
      </form>)}
  </div>);
}
