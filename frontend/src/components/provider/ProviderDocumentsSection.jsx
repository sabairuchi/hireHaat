import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Send,
  Upload,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  PROVIDER_DOCUMENT_TYPES,
  downloadProviderDocument,
  listProviderDocuments,
  submitProviderVerification,
  uploadProviderDocument,
} from "../../services/providerService";

const REQUIRED_DOCS = [
  {
    type: PROVIDER_DOCUMENT_TYPES.IDENTITY_PROOF,
    title: "Identity Proof",
    description: "Government-issued photo ID (Aadhaar, PAN, Passport, or Driving License).",
  },
  {
    type: PROVIDER_DOCUMENT_TYPES.ADDRESS_PROOF,
    title: "Address Proof",
    description: "Recent utility bill, rent agreement, or address ID matching your service location.",
  },
];

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ProviderDocumentsSection({
  verificationStatus,
  rejectionReason,
  documents,
  isLoading,
  onDocumentsUpdated,
  onStatusUpdated,
}) {
  const [uploadingType, setUploadingType] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const canModifyDocuments = ["draft", "rejected"].includes(verificationStatus);
  const hasIdentity = documents.some(
    (doc) => doc.documentType === PROVIDER_DOCUMENT_TYPES.IDENTITY_PROOF
  );
  const hasAddress = documents.some(
    (doc) => doc.documentType === PROVIDER_DOCUMENT_TYPES.ADDRESS_PROOF
  );
  const canSubmit = canModifyDocuments && hasIdentity && hasAddress && !submitting;

  const handleFileSelected = async (documentType, event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploadingType || !canModifyDocuments) return;

    if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) {
      setFeedback({
        type: "error",
        text: "Only PDF, JPEG, and PNG documents are allowed.",
      });
      return;
    }

    if (file.size === 0) {
      setFeedback({
        type: "error",
        text: "Empty documents are not allowed.",
      });
      return;
    }

    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      setFeedback({
        type: "error",
        text: "Document must be 5 MB or smaller.",
      });
      return;
    }

    setUploadingType(documentType);
    setFeedback({ type: "", text: "" });
    try {
      const res = await uploadProviderDocument({ documentType, file });
      const updatedList = await listProviderDocuments();
      onDocumentsUpdated(Array.isArray(updatedList) ? updatedList : []);
      setFeedback({
        type: "success",
        text: res?.message || "Document uploaded successfully.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to upload document."),
      });
    } finally {
      setUploadingType(null);
    }
  };

  const handleDownload = async (doc) => {
    if (downloadingId) return;
    setDownloadingId(doc.documentId);
    setFeedback({ type: "", text: "" });
    try {
      const blob = await downloadProviderDocument(doc.documentId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = doc.filename || `${doc.documentType}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to download document."),
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSubmitVerification = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await submitProviderVerification();
      onStatusUpdated("pending");
      setFeedback({
        type: "success",
        text: res?.message || "Verification submitted for review.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to submit verification."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="pdash-card" aria-label="Verification Documents">
      <div className="pdash-card-header">
        <div>
          <h2 className="pdash-card-title">Verification Documents</h2>
          <p className="pdash-card-sub">
            Upload both mandatory documents (PDF, JPEG, or PNG up to 5 MB each) to submit for
            review.
          </p>
        </div>

        <span className={`pdash-status-pill ${verificationStatus || "draft"}`}>
          {verificationStatus || "draft"}
        </span>
      </div>

      {verificationStatus === "rejected" && rejectionReason && (
        <div className="pdash-alert error" role="alert">
          <AlertCircle size={17} />
          <div>
            <strong>Verification Rejected:</strong> {rejectionReason}
          </div>
        </div>
      )}

      {verificationStatus === "pending" && (
        <div className="pdash-alert warn" role="status">
          <AlertCircle size={17} />
          <span>
            Your documents are currently under review. Document replacement is locked while
            verification is pending.
          </span>
        </div>
      )}

      {verificationStatus === "approved" && (
        <div className="pdash-alert success" role="status">
          <CheckCircle2 size={17} />
          <span>
            Your provider account is verified and approved. Document replacement is locked.
          </span>
        </div>
      )}

      {feedback.text && (
        <div className={`pdash-alert ${feedback.type}`} role="status">
          {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {isLoading ? (
        <div className="pdash-info-box">Loading uploaded documents...</div>
      ) : (
        <div className="pdash-doc-grid">
          {REQUIRED_DOCS.map((item) => {
            const uploaded = documents.find((d) => d.documentType === item.type);
            const isUploading = uploadingType === item.type;

            return (
              <article
                key={item.type}
                className={`pdash-doc-card ${uploaded ? "uploaded" : ""}`}
              >
                <div>
                  <div className="pdash-doc-head">
                    <div>
                      <h3 className="pdash-doc-title">{item.title}</h3>
                      <p className="pdash-doc-desc">{item.description}</p>
                    </div>
                    <span
                      className={`pdash-status-pill ${uploaded ? "approved" : "draft"}`}
                    >
                      {uploaded ? "Uploaded" : "Required"}
                    </span>
                  </div>

                  {uploaded && (
                    <div className="pdash-doc-meta" style={{ marginTop: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
                        <FileText size={14} />
                        <span>{uploaded.mimeType}</span>
                      </div>
                      <div>Size: {formatBytes(uploaded.fileSize)}</div>
                      {uploaded.uploadedAt && (
                        <div>
                          Uploaded:{" "}
                          {new Date(uploaded.uploadedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pdash-doc-actions">
                  {canModifyDocuments && (
                    <label
                      className={`pdash-file-label ${isUploading ? "disabled" : ""}`}
                    >
                      <Upload size={14} />
                      <span>
                        {isUploading
                          ? "Uploading..."
                          : uploaded
                            ? "Replace Document"
                            : "Upload Document"}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        style={{ display: "none" }}
                        disabled={Boolean(uploadingType)}
                        onChange={(e) => handleFileSelected(item.type, e)}
                      />
                    </label>
                  )}

                  {uploaded && (
                    <button
                      type="button"
                      className="pdash-btn-secondary"
                      onClick={() => handleDownload(uploaded)}
                      disabled={downloadingId === uploaded.documentId}
                    >
                      <Download size={14} />
                      <span>
                        {downloadingId === uploaded.documentId ? "Downloading..." : "Download"}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {canModifyDocuments && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
            paddingTop: 6,
          }}
        >
          <span className="pdash-hint">
            {hasIdentity && hasAddress
              ? "Both required documents are uploaded and ready for verification."
              : "Upload both Identity Proof and Address Proof to enable submission."}
          </span>

          <button
            type="button"
            className="pdash-btn-yellow"
            onClick={handleSubmitVerification}
            disabled={!canSubmit}
          >
            <Send size={15} />
            <span>{submitting ? "Submitting..." : "Submit for Verification"}</span>
          </button>
        </div>
      )}
    </section>
  );
}
