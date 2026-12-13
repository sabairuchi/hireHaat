import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  X,
  XCircle,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  downloadAdminProviderDocument,
  fetchAdminProviderDocuments,
  reviewAdminProviderVerification,
} from "../../services/adminVerificationService";

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ProviderVerificationDetailsModal({
  provider,
  onClose,
  onReviewed,
}) {
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docError, setDocError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);

  const [confirmApprove, setConfirmApprove] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    fetchAdminProviderDocuments(provider._id)
      .then((docs) => {
        if (active) setDocuments(docs);
      })
      .catch((error) => {
        if (active) {
          setDocError(
            extractApiErrorMessage(
              error,
              "Unable to retrieve provider documents."
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoadingDocs(false);
      });

    return () => {
      active = false;
    };
  }, [provider._id]);

  const handleOpenDocument = async (doc) => {
    if (downloadingId) return;
    setDownloadingId(doc.documentId);
    setDocError("");
    try {
      const blob = await downloadAdminProviderDocument(
        provider._id,
        doc.documentId
      );
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = doc.filename || `${doc.documentType}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 5000);
    } catch (error) {
      setDocError(
        extractApiErrorMessage(error, "Unable to open this document.")
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleApprove = async () => {
    if (submitting) return;
    setSubmitting(true);
    setReviewError("");
    try {
      await reviewAdminProviderVerification(provider._id, {
        status: "approved",
      });
      onReviewed(
        `${provider.user?.fullName || "Provider"} has been approved.`
      );
    } catch (error) {
      setReviewError(
        extractApiErrorMessage(error, "Unable to approve provider.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = rejectionReason.trim();
    if (trimmed.length < 3 || trimmed.length > 1000) {
      setReviewError(
        "Please provide a meaningful rejection reason (3 to 1000 characters)."
      );
      return;
    }

    setSubmitting(true);
    setReviewError("");
    try {
      await reviewAdminProviderVerification(provider._id, {
        status: "rejected",
        rejectionReason: trimmed,
      });
      onReviewed(
        `${provider.user?.fullName || "Provider"} has been rejected.`
      );
    } catch (error) {
      setReviewError(
        extractApiErrorMessage(error, "Unable to reject provider.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const identityDoc = documents.find((d) => d.documentType === "identity_proof");
  const addressDoc = documents.find((d) => d.documentType === "address_proof");
  const isPending = provider.verificationStatus === "pending";

  const renderDocBox = (title, doc) => (
    <div
      style={{
        border: "1px solid #E4E4E7",
        borderRadius: 12,
        padding: 14,
        background: doc ? "#FFFBEB" : "#FAFAFA",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <strong style={{ fontSize: 14 }}>{title}</strong>
        <span
          className={`adash-status ${doc ? "published" : "hidden"}`}
          style={{ textTransform: "none" }}
        >
          {doc ? "Uploaded" : "Missing"}
        </span>
      </div>

      {doc ? (
        <>
          <div style={{ fontSize: 12.5, color: "#3F3F46", lineHeight: 1.5 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
              <FileText size={13} />
              <span>{doc.mimeType}</span>
            </div>
            <div>Size: {formatBytes(doc.fileSize)}</div>
          </div>
          <button
            type="button"
            className="adash-btn-secondary"
            style={{ width: "fit-content" }}
            disabled={downloadingId === doc.documentId}
            onClick={() => handleOpenDocument(doc)}
          >
            <Download size={13} />
            <span>
              {downloadingId === doc.documentId ? "Opening..." : "Open / Download"}
            </span>
          </button>
        </>
      ) : (
        <span style={{ fontSize: 12.5, color: "#71717A" }}>
          Not uploaded by provider yet.
        </span>
      )}
    </div>
  );

  return (
    <div
      className="adash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Provider Application Details"
      onClick={onClose}
    >
      <div className="adash-modal" onClick={(e) => e.stopPropagation()}>
        <div className="adash-modal-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
              {provider.user?.fullName || "Provider Application"}
            </h2>
            <span
              className={`pdash-status-pill ${provider.verificationStatus}`}
              style={{ marginTop: 6 }}
            >
              {provider.verificationStatus}
            </span>
          </div>
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={onClose}
            aria-label="Close application details"
          >
            <X size={16} />
          </button>
        </div>

        {/* Provider Profile Information */}
        <div className="adash-form-grid" style={{ marginBottom: 18 }}>
          <div>
            <strong style={{ fontSize: 12, color: "#6B7280", display: "block" }}>
              Email
            </strong>
            <span>{provider.user?.email || "—"}</span>
          </div>
          <div>
            <strong style={{ fontSize: 12, color: "#6B7280", display: "block" }}>
              Phone
            </strong>
            <span>{provider.user?.phone || "—"}</span>
          </div>
          <div>
            <strong style={{ fontSize: 12, color: "#6B7280", display: "block" }}>
              Business / Service Title
            </strong>
            <span>{provider.businessName || "Not provided"}</span>
          </div>
          <div>
            <strong style={{ fontSize: 12, color: "#6B7280", display: "block" }}>
              Experience
            </strong>
            <span>
              {typeof provider.experienceYears === "number"
                ? `${provider.experienceYears} years`
                : "0 years"}
            </span>
          </div>
          <div className="full">
            <strong style={{ fontSize: 12, color: "#6B7280", display: "block" }}>
              Service Areas / Location
            </strong>
            <span>
              {Array.isArray(provider.serviceAreas) && provider.serviceAreas.length > 0
                ? provider.serviceAreas.join(", ")
                : "Not provided"}
            </span>
          </div>
          <div className="full">
            <strong style={{ fontSize: 12, color: "#6B7280", display: "block" }}>
              Description
            </strong>
            <span>{provider.description || "No description provided."}</span>
          </div>
          <div>
            <strong style={{ fontSize: 12, color: "#6B7280", display: "block" }}>
              Submitted / Updated
            </strong>
            <span>
              {provider.updatedAt
                ? new Date(provider.updatedAt).toLocaleString("en-IN")
                : "—"}
            </span>
          </div>
          {provider.verificationStatus === "rejected" && provider.rejectionReason && (
            <div className="full">
              <strong style={{ fontSize: 12, color: "#B91C1C", display: "block" }}>
                Rejection Reason
              </strong>
              <span style={{ color: "#B91C1C" }}>{provider.rejectionReason}</span>
            </div>
          )}
        </div>

        {/* Secure Document Review */}
        <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 800 }}>
          Submitted Verification Documents
        </h3>

        {docError && (
          <div className="auth-banner auth-banner-error" role="alert" style={{ marginBottom: 12 }}>
            <AlertCircle size={16} />
            <span>{docError}</span>
          </div>
        )}

        {loadingDocs ? (
          <p style={{ fontSize: 13.5, color: "#6B7280" }}>Loading documents...</p>
        ) : (
          <div className="adash-form-grid" style={{ marginBottom: 18 }}>
            {renderDocBox("1. Identity Proof", identityDoc)}
            {renderDocBox("2. Address Proof", addressDoc)}
          </div>
        )}

        {reviewError && (
          <div className="auth-banner auth-banner-error" role="alert" style={{ marginBottom: 12 }}>
            <AlertCircle size={16} />
            <span>{reviewError}</span>
          </div>
        )}

        {/* Approve & Reject Controls (Pending only) */}
        {isPending && (
          <div style={{ borderTop: "1px solid #F1F5F9", paddingTop: 16 }}>
            {confirmApprove ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600 }}>
                  Confirm approving{" "}
                  <strong>{provider.user?.fullName || "this provider"}</strong>?
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="adash-btn-yellow"
                    disabled={submitting}
                    onClick={handleApprove}
                  >
                    <CheckCircle2 size={15} />
                    <span>{submitting ? "Approving..." : "Confirm Approval"}</span>
                  </button>
                  <button
                    type="button"
                    className="adash-btn-secondary"
                    disabled={submitting}
                    onClick={() => setConfirmApprove(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : rejectMode ? (
              <form onSubmit={handleReject} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <label htmlFor="pv-reject-reason" style={{ fontSize: 13, fontWeight: 700 }}>
                  Rejection Reason *
                </label>
                <textarea
                  id="pv-reject-reason"
                  rows={3}
                  maxLength={1000}
                  placeholder="Explain clearly why the documents or profile cannot be approved yet..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  style={{ padding: 10, borderRadius: 9, border: "1px solid #D4D4D8", fontFamily: "inherit" }}
                  required
                />
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="submit"
                    className="adash-btn-danger"
                    disabled={submitting}
                  >
                    <XCircle size={15} />
                    <span>{submitting ? "Rejecting..." : "Submit Rejection"}</span>
                  </button>
                  <button
                    type="button"
                    className="adash-btn-secondary"
                    disabled={submitting}
                    onClick={() => {
                      setRejectMode(false);
                      setReviewError("");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="adash-btn-yellow"
                  disabled={!identityDoc || !addressDoc}
                  onClick={() => setConfirmApprove(true)}
                >
                  <CheckCircle2 size={15} />
                  <span>Approve Provider</span>
                </button>
                <button
                  type="button"
                  className="adash-btn-danger"
                  disabled={!identityDoc || !addressDoc}
                  onClick={() => setRejectMode(true)}
                >
                  <XCircle size={15} />
                  <span>Reject Application</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
