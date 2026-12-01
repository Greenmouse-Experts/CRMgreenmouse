import { Fragment, useEffect, useRef } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import LocalSelect from "@/components/inputs/LocalSelect";
import SimpleSelect from "@/components/inputs/SimpleSelect";
import type { EmployeeRecord } from "@/api/employeesApi";
import type { ConvertToEmployeePayload } from "@/api/recruitmentApi";
import type { Candidate } from "./types";
import type { OfferDetails } from "./mappers";
import { HR_EMPLOYMENT_TYPES } from "./recruitmentData";
import { UserCheck } from "lucide-react";

interface ConvertToEmployeeModalProps {
  candidate: Candidate | null;
  offer?: OfferDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onConvertToEmployee: (
    payload: { id: string } & ConvertToEmployeePayload,
  ) => Promise<unknown>;
  defaultWorkLocation?: string;
  isPending?: boolean;
}

interface ConvertFormValues {
  startDate: string;
  contractType: string;
  managerId: string;
  workLocation: string;
  needsSystemAccount: boolean;
}

const getDefaultValues = (
  offer?: OfferDetails | null,
  defaultWorkLocation?: string,
): ConvertFormValues => ({
  startDate:
    offer?.startDate?.slice(0, 10) || new Date().toISOString().slice(0, 10),
  contractType: HR_EMPLOYMENT_TYPES[0] ?? "Full-time",
  managerId: "",
  workLocation: defaultWorkLocation ?? "",
  needsSystemAccount: true,
});

export default function ConvertToEmployeeModal({
  candidate,
  offer,
  isOpen,
  onClose,
  onConvertToEmployee,
  defaultWorkLocation,
  isPending = false,
}: ConvertToEmployeeModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const methods = useForm<ConvertFormValues>({
    mode: "onSubmit",
    defaultValues: getDefaultValues(offer, defaultWorkLocation),
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (isOpen) {
      reset(getDefaultValues(offer, defaultWorkLocation));
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, offer, defaultWorkLocation, reset]);

  const busy = isPending || isSubmitting;

  const onSubmit = async (values: ConvertFormValues) => {
    if (!candidate) return;
    try {
      await onConvertToEmployee({
        id: candidate.id,
        startDate: values.startDate,
        contractType: values.contractType,
        ...(values.managerId ? { managerId: values.managerId } : {}),
        ...(values.workLocation.trim()
          ? { workLocation: values.workLocation.trim() }
          : {}),
        needsSystemAccount: values.needsSystemAccount,
      });
      reset(getDefaultValues(offer, defaultWorkLocation));
      onClose();
    } catch {
      // keep modal open on API failure
    }
  };

  return (
    <Modal
      ref={modalRef}
      title={
        <div className="flex items-center gap-2">
          <UserCheck className="size-4 text-primary" />
          <span>Convert to Employee</span>
        </div>
      }
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {candidate && (
            <div className="rounded-xl bg-base-200/50 border border-base-200 px-3.5 py-2.5 text-sm">
              <p className="font-semibold text-base-content capitalize">
                {candidate.name}
              </p>
              <p className="text-xs text-base-content/75">
                {candidate.role} · Provision employee record &amp; onboarding
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SimpleInput
              label="Start date"
              type="date"
              required
              disabled={busy}
              {...register("startDate", {
                required: "Start date is required",
              })}
            />
            <LocalSelect
              label="Contract type"
              required
              disabled={busy}
              {...register("contractType", {
                required: "Contract type is required",
              })}
            >
              {HR_EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </LocalSelect>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Controller
              control={control}
              name="managerId"
              render={({ field }) => (
                <SimpleSelect<EmployeeRecord>
                  route="/employees"
                  value={field.value}
                  onChange={field.onChange}
                  label="Manager (optional)"
                  render={(employee, index) => {
                    const name =
                      [employee.firstName, employee.lastName]
                        .filter(Boolean)
                        .join(" ") ||
                      employee.email ||
                      "Unnamed";
                    return (
                      <Fragment key={employee.id}>
                        {index === 0 && (
                          <option value="">Select manager (optional)</option>
                        )}
                        <option value={employee.id}>{name}</option>
                      </Fragment>
                    );
                  }}
                />
              )}
            />
            <SimpleInput
              label="Work location (optional)"
              type="text"
              placeholder="e.g. Lagos, Remote"
              disabled={busy}
              {...register("workLocation")}
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-base-200 bg-base-200/30 px-3.5 py-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              className="checkbox checkbox-sm checkbox-primary"
              disabled={busy}
              {...register("needsSystemAccount")}
            />
            <span className="text-sm font-medium text-base-content">
              Provision system user account
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="btn btn-sm btn-ghost rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !candidate}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5"
            >
              {busy ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <UserCheck className="size-3.5" />
              )}
              <span>{busy ? "Converting..." : "Convert to employee"}</span>
            </button>
          </div>
        </form>
      </FormProvider>
    </Modal>
  );
}
