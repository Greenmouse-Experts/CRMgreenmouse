import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import type { PublicVacancy } from "@/api/publicCareersApi";
import { useSubmitPublicApplication } from "@/api/publicCareersApi";
import { extract_message } from "@/helpers/errors";
import { vacancyTitle } from "./careersUtils";

interface ApplyFormProps {
  companySlug: string;
  vacancy: PublicVacancy;
  onDone: () => void;
}

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  resumeUrl: string;
}

const initialForm: FormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  resumeUrl: "",
};

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isHttpUrl = (value: string) => /^https?:\/\/\S+$/i.test(value);

export default function ApplyForm({
  companySlug,
  vacancy,
  onDone,
}: ApplyFormProps) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>(
    {},
  );
  const [submitted, setSubmitted] = useState(false);
  const mutation = useSubmitPublicApplication(companySlug);

  const update =
    (field: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.firstName.trim()) next.firstName = "First name is required.";
    if (!form.lastName.trim()) next.lastName = "Last name is required.";
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!isEmail(form.email.trim()))
      next.email = "Enter a valid email address.";
    if (form.resumeUrl.trim() && !isHttpUrl(form.resumeUrl.trim()))
      next.resumeUrl = "Resume link must start with http:// or https://.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    if (!vacancy.id) {
      toast.error("This role is no longer accepting applications.");
      return;
    }

    try {
      await mutation.mutateAsync({
        vacancyId: vacancy.id,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        ...(form.resumeUrl.trim() ? { resumeUrl: form.resumeUrl.trim() } : {}),
      });
      setSubmitted(true);
      toast.success("Application submitted.");
    } catch (error) {
      toast.error(extract_message(error));
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="size-7" />
        </span>
        <h4 className="mt-4 text-xl font-bold">Application received</h4>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-base-content/60">
          Thanks for applying for <strong>{vacancyTitle(vacancy)}</strong>. The
          hiring team will review your details and reach out if there is a fit.
        </p>
        <button type="button" onClick={onDone} className="btn btn-primary mt-6">
          Done
          <ArrowRight className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-base-content/60">
        Applying for{" "}
        <span className="font-semibold text-base-content">
          {vacancyTitle(vacancy)}
        </span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="First name"
          value={form.firstName}
          onChange={update("firstName")}
          error={errors.firstName}
          autoComplete="given-name"
          required
        />
        <Field
          label="Last name"
          value={form.lastName}
          onChange={update("lastName")}
          error={errors.lastName}
          autoComplete="family-name"
          required
        />
      </div>

      <Field
        label="Email address"
        type="email"
        value={form.email}
        onChange={update("email")}
        error={errors.email}
        autoComplete="email"
        required
      />

      <Field
        label="Phone number"
        type="tel"
        value={form.phone}
        onChange={update("phone")}
        error={errors.phone}
        autoComplete="tel"
        placeholder="+234 800 000 0000"
      />

      <Field
        label="Resume link"
        type="url"
        value={form.resumeUrl}
        onChange={update("resumeUrl")}
        error={errors.resumeUrl}
        placeholder="https://drive.google.com/..."
      />
      <p className="-mt-2 text-xs text-base-content/50">
        Optional. Paste a link to your resume, portfolio, or LinkedIn profile.
      </p>

      <div className="divider my-0" />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button type="button" onClick={onDone} className="btn btn-ghost">
          Cancel
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="btn btn-primary"
        >
          {mutation.isPending ? (
            <>
              <span className="loading loading-spinner loading-sm" />
              Submitting
            </>
          ) : (
            <>
              Submit application
              <ArrowRight className="size-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
}

function Field({
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  autoComplete,
  required,
}: FieldProps) {
  return (
    <label className="block w-full">
      <span className="mb-1.5 block text-sm font-medium text-base-content/80">
        {label}
        {required && <span className="text-primary"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className={`input input-bordered w-full ${error ? "input-error" : ""}`}
      />
      {error && <span className="mt-1 block text-xs text-error">{error}</span>}
    </label>
  );
}
