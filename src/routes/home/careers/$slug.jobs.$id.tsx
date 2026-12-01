import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BriefcaseBusiness, RefreshCw } from "lucide-react";
import HomeNav from "../-components/HomeNav";
import LandingFooter from "../-components/LandingFooter";
import Modal, { type ModalHandle } from "@/components/modals/DialogModal";
import { useModal } from "@/helpers/modals";
import { getHttpStatus, usePublicVacancy } from "@/api/publicCareersApi";
import VacancyDetailContent from "../-components/careers/VacancyDetailContent";
import ApplyForm from "../-components/careers/ApplyForm";
import {
  vacancyDepartment,
  vacancyTitle,
} from "../-components/careers/careersUtils";

export const Route = createFileRoute("/home/careers/$slug/jobs/$id")({
  component: RouteComponent,
});

function RouteComponent() {
  const { slug, id } = Route.useParams();
  const {
    data: vacancy,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = usePublicVacancy(slug, id);
  const applyModal = useModal();
  const [applyOpened, setApplyOpened] = useState(false);

  const roleMissing =
    getHttpStatus(error) === 404 || (!isLoading && !isError && !vacancy);

  const openApply = () => {
    setApplyOpened(true);
    applyModal.open();
  };

  return (
    <div className="min-h-screen bg-base-100 font-sans text-base-content antialiased">
      <HomeNav />

      <main>
        <section className="border-b border-base-300 bg-base-200/50">
          <div className="mx-auto max-w-4xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
            <div className="breadcrumbs text-sm">
              <ul>
                <li>
                  <Link to="/home/vacany" search={{ company: slug }}>
                    Careers
                  </Link>
                </li>
                <li className="text-base-content/70">
                  {vacancy ? vacancyTitle(vacancy) : "Role details"}
                </li>
              </ul>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="badge badge-primary badge-outline gap-1.5 py-3">
                <BriefcaseBusiness className="size-3.5" />
                {vacancy ? vacancyTitle(vacancy) : "Role details"}
              </span>
              {vacancy && (
                <span className="badge badge-ghost">
                  {vacancyDepartment(vacancy)}
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {isLoading ? (
            <div className="space-y-4" aria-label="Loading role details">
              <div className="skeleton h-44 w-full rounded-box" />
              <div className="skeleton h-4 w-11/12" />
              <div className="skeleton h-4 w-9/12" />
              <div className="skeleton h-4 w-10/12" />
            </div>
          ) : isError || !vacancy ? (
            <div className="card border border-base-300 bg-base-100">
              <div className="card-body items-center py-14 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <BriefcaseBusiness className="size-5" />
                </div>
                <h1 className="card-title mt-2">
                  {roleMissing
                    ? "This role is no longer available"
                    : "We couldn't load this role"}
                </h1>
                <p className="max-w-md text-sm leading-relaxed text-base-content/60">
                  {roleMissing
                    ? "The vacancy may have been filled or closed. Browse our other open roles to find your next opportunity."
                    : "Something went wrong while loading the job details. Please try again in a moment."}
                </p>
                <div className="card-actions mt-4">
                  {!roleMissing && (
                    <button
                      type="button"
                      onClick={() => refetch()}
                      disabled={isFetching}
                      className="btn btn-outline"
                    >
                      <RefreshCw
                        className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                      />
                      Try again
                    </button>
                  )}
                  <Link
                    to="/home/vacany"
                    search={{ company: slug }}
                    className="btn btn-primary"
                  >
                    Browse open roles
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <VacancyDetailContent
              vacancy={vacancy}
              company={null}
              onApply={openApply}
            />
          )}
        </section>
      </main>

      <LandingFooter />

      <Modal
        ref={applyModal.ref as React.RefObject<ModalHandle>}
        title="Apply"
        maxWidth="max-w-xl"
        onClose={() => setApplyOpened(false)}
      >
        {applyOpened && vacancy ? (
          <ApplyForm
            key={vacancy.id || vacancyTitle(vacancy)}
            companySlug={slug}
            vacancy={vacancy}
            onDone={() => {
              applyModal.close();
              setApplyOpened(false);
            }}
          />
        ) : (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-base-content/60">
            <span className="loading loading-spinner loading-sm" />
            Loading application form…
          </div>
        )}
      </Modal>
    </div>
  );
}
