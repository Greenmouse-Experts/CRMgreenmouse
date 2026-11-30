import { useState, useRef, useEffect, useMemo } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import LocalSelect from "@/components/inputs/LocalSelect";
import SimpleSelect from "@/components/inputs/SimpleSelect";
import { useEmployees, type EmployeeRecord } from "@/api/employeesApi";
import { uploadFile } from "@/api/fileApi";
import { toLeaveType, useLeaveBalances, useLeaveTypes } from "@/api/leaveApi";
import { employeeDisplayName } from "@/routes/hr/onboarding/-components/mappers";
import type { LeaveRequest, LeaveType } from "./types";
import { extract_message } from "@/helpers/errors";
import { toast } from "sonner";
import { Loader2, Send, Upload, X } from "lucide-react";

interface NewLeaveRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitRequest: (request: LeaveRequest) => void;
  defaultType?: LeaveType;
}

interface BackendLeaveTypeOption {
  id?: string;
  code?: string;
  name?: string;
  type?: string;
  entitlementDays?: number;
  entitlement_days?: number;
  entitlement?: string | number;
}

interface EmployeeSelectOption {
  id: string;
  name: string;
  deptId: string;
  deptName: string;
}

function getEmployeeDepartment(emp: EmployeeRecord): {
  deptId: string;
  deptName: string;
} {
  const deptObj =
    emp.department && typeof emp.department === "object"
      ? emp.department
      : undefined;
  const deptId = String(
    emp.departmentId ?? emp.department_id ?? deptObj?.id ?? "",
  )
    .trim()
    .toLowerCase();
  const deptName = String(
    deptObj?.name ??
      emp.departmentName ??
      emp.department_name ??
      (typeof emp.department === "string" ? emp.department : ""),
  )
    .trim()
    .toLowerCase();
  return { deptId, deptName };
}

function isSameDepartment(
  a: Pick<EmployeeSelectOption, "deptId" | "deptName">,
  b: Pick<EmployeeSelectOption, "deptId" | "deptName">,
): boolean {
  if (a.deptId && b.deptId) return a.deptId === b.deptId;
  if (a.deptName && b.deptName) return a.deptName === b.deptName;
  if (a.deptId && b.deptName) return a.deptId === b.deptName;
  if (a.deptName && b.deptId) return a.deptName === b.deptId;
  return false;
}

const dateRangeDefaults = () => ({
  from: new Date().toISOString().slice(0, 10),
  to: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
});

export default function NewLeaveRequestModal({
  isOpen,
  onClose,
  onSubmitRequest,
  defaultType = "Annual",
}: NewLeaveRequestModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const { data: employeesData = [], isLoading: isLoadingEmployees } =
    useEmployees();
  const { data: leaveTypesData } = useLeaveTypes();
  const leaveTypes = useMemo(() => leaveTypesData ?? [], [leaveTypesData]);
  const { data: balances = [] } = useLeaveBalances();

  const employees = useMemo<EmployeeSelectOption[]>(
    () =>
      employeesData
        .filter(
          (emp) =>
            !emp.isDraft &&
            String(emp.lifecycleStatus ?? "").toLowerCase() !== "exited",
        )
        .map((emp) => {
          const { deptId, deptName } = getEmployeeDepartment(emp);
          return {
            id: emp.id,
            name: employeeDisplayName(emp),
            deptId,
            deptName,
          };
        })
        .filter((emp) => emp.id && emp.name),
    [employeesData],
  );

  const [form, setForm] = useState({
    emp: "",
    employeeId: "",
    type: defaultType,
    leaveTypeId: "",
    from: dateRangeDefaults().from,
    to: dateRangeDefaults().to,
    half: "No" as "No" | "First half" | "Second half",
    cover: "",
    coverId: "",
    reason: "",
    phone: "",
    address: "",
  });

  const [fileName, setFileName] = useState<string>("");
  const [supportingDocumentUrl, setSupportingDocumentUrl] =
    useState<string>("");
  const [isUploadingDocument, setIsUploadingDocument] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const prevDefaultTypeRef = useRef(defaultType);

  const selectedLeaveType = useMemo(
    () =>
      leaveTypes.find(
        (lt) => String(lt.id ?? lt.code ?? lt.type) === form.leaveTypeId,
      ),
    [leaveTypes, form.leaveTypeId],
  );

  const requestedDays = useMemo(() => {
    if (form.half !== "No") return 0.5;
    const start = Date.parse(form.from);
    const end = Date.parse(form.to);
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 1;
    return Math.max(1, Math.round((end - start) / 86400000) + 1);
  }, [form.from, form.to, form.half]);

  const isDocumentRequired = Boolean(
    selectedLeaveType?.evidenceAlwaysRequired ||
    (typeof selectedLeaveType?.requiresEvidenceOverDays === "number" &&
      requestedDays > selectedLeaveType.requiresEvidenceOverDays),
  );

  const selectedEmployee = useMemo(
    () => employees.find((emp) => emp.id === form.employeeId) ?? employees[0],
    [employees, form.employeeId],
  );

  const coveringEmployees = useMemo(() => {
    if (!selectedEmployee) return [];
    const others = employees.filter((emp) => emp.id !== selectedEmployee.id);
    if (!selectedEmployee.deptId && !selectedEmployee.deptName) {
      return others;
    }
    return others.filter((emp) => isSameDepartment(emp, selectedEmployee));
  }, [employees, selectedEmployee]);

  useEffect(() => {
    const defaultTypeChanged = prevDefaultTypeRef.current !== defaultType;
    prevDefaultTypeRef.current = defaultType;
    if (leaveTypes.length === 0) return;

    const matched =
      leaveTypes.find((lt) => lt.type === defaultType) ?? leaveTypes[0];
    const resolvedId = matched?.id ?? matched?.code ?? "";
    const resolvedType = matched?.type ?? defaultType;

    setForm((p) => {
      if (!defaultTypeChanged && p.leaveTypeId) {
        return p;
      }
      if (p.type === resolvedType && p.leaveTypeId === resolvedId) {
        return p;
      }
      return {
        ...p,
        type: resolvedType,
        leaveTypeId: resolvedId,
      };
    });
  }, [defaultType, leaveTypes]);

  useEffect(() => {
    if (employees.length === 0) return;

    setForm((p) => {
      const currentEmp =
        employees.find((emp) => emp.id === p.employeeId) ?? employees[0];
      const hasEmpDept = Boolean(currentEmp.deptId || currentEmp.deptName);
      const validCovers = employees.filter(
        (emp) =>
          emp.id !== currentEmp.id &&
          (!hasEmpDept || isSameDepartment(emp, currentEmp)),
      );
      const matchingCover = validCovers.find((emp) => emp.id === p.coverId);
      const nextCover = matchingCover ?? validCovers[0];
      const nextCoverId = nextCover?.id ?? "";
      const nextCoverName = nextCover?.name ?? "";

      if (
        p.employeeId === currentEmp.id &&
        p.emp === currentEmp.name &&
        p.coverId === nextCoverId &&
        p.cover === nextCoverName
      ) {
        return p;
      }

      return {
        ...p,
        employeeId: currentEmp.id,
        emp: currentEmp.name,
        coverId: nextCoverId,
        cover: nextCoverName,
      };
    });
  }, [employees, form.employeeId]);

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  const resetForm = () => {
    setForm({
      emp: "",
      employeeId: "",
      type: "Annual",
      leaveTypeId: "",
      from: dateRangeDefaults().from,
      to: dateRangeDefaults().to,
      half: "No",
      cover: "",
      coverId: "",
      reason: "",
      phone: "",
      address: "",
    });
    setFileName("");
    setSupportingDocumentUrl("");
  };

  const handleDocumentUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsUploadingDocument(true);
    try {
      const url = await uploadFile(file);
      if (!url) {
        throw new Error("Document upload failed to return a file URL");
      }
      setFileName(file.name);
      setSupportingDocumentUrl(url);
      toast.success(`Uploaded ${file.name}`);
    } catch (error) {
      setFileName("");
      setSupportingDocumentUrl("");
      toast.error(extract_message(error));
    } finally {
      setIsUploadingDocument(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.emp.trim() || !form.reason.trim()) {
      toast.error("Please fill in all required fields including reason");
      return;
    }

    if (isUploadingDocument) {
      toast.error("Please wait for the supporting document upload to finish");
      return;
    }

    if (isDocumentRequired && !supportingDocumentUrl) {
      toast.error("A supporting document is required for this leave request");
      return;
    }

    const startDate = new Date(form.from);
    const endDate = new Date(form.to);

    if (endDate < startDate) {
      toast.error("End date cannot be earlier than start date");
      return;
    }

    setIsSubmitting(true);

    try {
      const daysCount = Math.max(
        1,
        Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1,
      );

      const formattedFrom = startDate.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
      });
      const formattedTo = endDate.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
      });

      const newRequest: LeaveRequest = {
        id: "",
        employeeId: form.employeeId || undefined,
        emp: form.emp,
        type: form.type,
        from: formattedFrom,
        to: formattedTo,
        days: form.half !== "No" ? 0.5 : daysCount,
        status: "Submitted",
        reason: form.reason.trim(),
        cover: form.cover.trim() || undefined,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        half: form.half,
        startDate: form.from,
        endDate: form.to,
        coverId: form.coverId || undefined,
        leaveTypeId: form.leaveTypeId || undefined,
        supportingDocumentUrl: supportingDocumentUrl || undefined,
      };

      await onSubmitRequest(newRequest);
      toast.success("Leave request submitted", {
        description: `Request for ${newRequest.days} ${newRequest.days === 1 ? "day" : "days"} has been sent to line manager.`,
      });

      // Reset
      resetForm();
      onClose();
    } catch (error) {
      toast.error(extract_message(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const annualBalance =
    balances.find((b) => b.type === "Annual") ?? balances[0];

  const documentHint = selectedLeaveType?.evidenceAlwaysRequired
    ? "A supporting document is required for this leave type."
    : typeof selectedLeaveType?.requiresEvidenceOverDays === "number"
      ? `Supporting document required when leave exceeds ${selectedLeaveType.requiresEvidenceOverDays} ${selectedLeaveType.requiresEvidenceOverDays === 1 ? "day" : "days"}.`
      : "Required for sick leave over 2 days, maternity and study leave";

  return (
    <Modal
      ref={modalRef}
      title="New Leave Request"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className=" text-base-content/80 -mt-1 mb-3">
          {annualBalance?.available != null
            ? `Available balance: ${annualBalance.available} days annual leave. Requests go to your manager, then HR.`
            : "Requests go to your manager, then HR."}
        </p>

        {/* Section 1: Leave details */}
        <div className="space-y-3">
          <h4 className=" font-bold uppercase tracking-wider text-base-content/80">
            Leave Details
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                Employee <span className="text-error">*</span>
              </label>
              <LocalSelect
                value={form.employeeId}
                disabled={isLoadingEmployees}
                onChange={(e) => {
                  const selected = employees.find(
                    (emp) => emp.id === e.target.value,
                  );
                  if (!selected) {
                    setForm((p) => ({ ...p, employeeId: "", emp: "" }));
                    return;
                  }
                  const hasDept = Boolean(selected.deptId || selected.deptName);
                  const matchingCovers = employees.filter(
                    (emp) =>
                      emp.id !== selected.id &&
                      (!hasDept || isSameDepartment(emp, selected)),
                  );
                  const keptCover = matchingCovers.find(
                    (emp) => emp.id === form.coverId,
                  );
                  const nextCover = keptCover ?? matchingCovers[0];
                  setForm((p) => ({
                    ...p,
                    employeeId: selected.id,
                    emp: selected.name,
                    coverId: nextCover?.id ?? "",
                    cover: nextCover?.name ?? "",
                  }));
                }}
              >
                {employees.length === 0 ? (
                  <option value="">
                    {isLoadingEmployees
                      ? "Loading employees..."
                      : "No employees found"}
                  </option>
                ) : (
                  employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))
                )}
              </LocalSelect>
            </div>

            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                Leave type <span className="text-error">*</span>
              </label>
              <SimpleSelect<BackendLeaveTypeOption>
                route="/leave/types"
                value={form.leaveTypeId}
                onChange={(selectedValue) => {
                  const matched = leaveTypes.find(
                    (lt) =>
                      String(lt.id ?? lt.code ?? lt.type) === selectedValue,
                  );
                  setForm((p) => ({
                    ...p,
                    leaveTypeId: selectedValue,
                    type: matched?.type ?? toLeaveType(selectedValue),
                  }));
                }}
                render={(rawItem: any, index) => {
                  const lt =
                    rawItem?.type && typeof rawItem.type === "object"
                      ? rawItem.type
                      : rawItem?.leaveType &&
                          typeof rawItem.leaveType === "object"
                        ? rawItem.leaveType
                        : rawItem;
                  const optionValue = String(
                    lt?.id ?? rawItem?.id ?? lt?.code ?? lt?.name ?? index,
                  );
                  const days =
                    rawItem?.entitlementDays ??
                    rawItem?.entitlement_days ??
                    lt?.entitlementDays ??
                    lt?.entitlement_days;
                  const entitlementText =
                    typeof days === "number"
                      ? `${days} days`
                      : rawItem?.entitlement &&
                          typeof rawItem.entitlement !== "object"
                        ? String(rawItem.entitlement)
                        : "";
                  const rawLabel =
                    lt?.name ??
                    lt?.code ??
                    (typeof rawItem?.type === "string"
                      ? rawItem.type
                      : undefined) ??
                    "Leave";
                  const labelText = String(rawLabel);
                  return (
                    <option key={optionValue} value={optionValue}>
                      {entitlementText
                        ? `${labelText} (${entitlementText})`
                        : labelText}
                    </option>
                  );
                }}
              />
            </div>

            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                Start date <span className="text-error">*</span>
              </label>
              <input
                type="date"
                value={form.from}
                onChange={(e) =>
                  setForm((p) => ({ ...p, from: e.target.value }))
                }
                className="input input-bordered w-full  rounded-xl bg-base-200/80"
                required
              />
            </div>

            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                End date <span className="text-error">*</span>
              </label>
              <input
                type="date"
                value={form.to}
                onChange={(e) => setForm((p) => ({ ...p, to: e.target.value }))}
                className="input input-bordered w-full  rounded-xl bg-base-200/80"
                required
              />
            </div>

            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                Half day
              </label>
              <LocalSelect
                value={form.half}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    half: e.target.value as "No" | "First half" | "Second half",
                  }))
                }
              >
                <option value="No">No (Full day)</option>
                <option value="First half">First half</option>
                <option value="Second half">Second half</option>
              </LocalSelect>
            </div>

            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                Covering colleague (handover)
              </label>
              <LocalSelect
                value={form.coverId}
                disabled={isLoadingEmployees}
                onChange={(e) => {
                  const selected = coveringEmployees.find(
                    (emp) => emp.id === e.target.value,
                  );
                  setForm((p) => ({
                    ...p,
                    cover: selected?.name ?? "",
                    coverId: selected?.id ?? "",
                  }));
                }}
              >
                {coveringEmployees.length === 0 ? (
                  <option value="">
                    {isLoadingEmployees
                      ? "Loading employees..."
                      : "No colleagues in same department"}
                  </option>
                ) : (
                  coveringEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))
                )}
              </LocalSelect>
            </div>
          </div>

          <div>
            <label className=" font-semibold text-base-content/80 mb-1 block">
              Reason <span className="text-error">*</span>
            </label>
            <textarea
              value={form.reason}
              onChange={(e) =>
                setForm((p) => ({ ...p, reason: e.target.value }))
              }
              placeholder="State the purpose of this leave request..."
              rows={2}
              className="textarea textarea-bordered w-full  rounded-xl bg-base-200/80"
              required
            />
          </div>
        </div>

        {/* Section 2: Contact & Documents */}
        <div className="space-y-3 pt-3 border-t border-base-200">
          <h4 className=" font-bold uppercase tracking-wider text-base-content/80">
            Contact & Documents
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                Contact while away
              </label>
              <SimpleInput
                value={form.phone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="+234 …"
              />
            </div>

            <div>
              <label className=" font-semibold text-base-content/80 mb-1 block">
                Address while on leave
              </label>
              <SimpleInput
                value={form.address}
                onChange={(e) =>
                  setForm((p) => ({ ...p, address: e.target.value }))
                }
                placeholder="City, State or Country"
              />
            </div>
          </div>

          <div>
            <label className=" font-semibold text-base-content/80 mb-1 block">
              Supporting document{" "}
              {isDocumentRequired && <span className="text-error">*</span>}
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label
                className={`btn btn-sm btn-outline rounded-xl cursor-pointer gap-2 ${
                  isUploadingDocument ? "btn-disabled" : ""
                }`}
              >
                {isUploadingDocument ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Upload className="size-3.5" />
                )}
                <span>
                  {isUploadingDocument
                    ? "Uploading..."
                    : supportingDocumentUrl
                      ? "Replace document"
                      : "Upload document"}
                </span>
                <input
                  type="file"
                  aria-label="Supporting document"
                  className="hidden"
                  disabled={isUploadingDocument}
                  onChange={handleDocumentUpload}
                />
              </label>
              {fileName && supportingDocumentUrl && (
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  <span className="truncate max-w-[200px]">{fileName}</span>
                  <button
                    type="button"
                    aria-label="Remove supporting document"
                    onClick={() => {
                      setFileName("");
                      setSupportingDocumentUrl("");
                    }}
                    className="hover:text-error"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
            <span className="text-[10px] text-base-content/80 mt-1 block">
              {documentHint}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isUploadingDocument}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 rounded-xl px-5 gap-1.5 shadow-sm shadow-primary/20"
          >
            <Send className="size-3.5" />
            <span>Submit request</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
