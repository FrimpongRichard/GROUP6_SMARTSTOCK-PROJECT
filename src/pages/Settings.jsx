import { useState } from "react";
import {
  Building2,
  Bell,
  Users,
  Database,
  Download,
  RotateCcw,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useSmartStock } from "../context/useSmartStock";
import ManagementModal from "../components/management/ManagementModal";
import EmptyState from "../components/management/EmptyState";
import Toast from "../components/management/Toast";
import { useFeedback } from "../components/management/useFeedback";
import { PAYMENT_METHODS } from "../data/sampleData";
import { initialsOf, todayISO } from "../utils/format";
import "./Management.css";
import "./Settings.css";

const BUSINESS_TYPES = [
  "Retail shop",
  "Electronics store",
  "Wholesaler",
  "Pharmacy",
  "Other",
];
const INVITE_ROLES = ["Manager", "Cashier", "Viewer"];

const ROLE_DESCRIPTIONS = {
  Owner: "Full access, including settings and team",
  Manager: "Products, stock, sales and reports",
  Cashier: "Record sales and adjust stock",
  Viewer: "Read-only access to reports",
};

const NOTIFICATIONS = [
  {
    key: "lowStockAlerts",
    label: "Low stock alerts",
    description: "Flag products when they reach their reorder level.",
  },
  {
    key: "paymentReminders",
    label: "Payment reminders",
    description: "Highlight sales that are still awaiting payment.",
  },
  {
    key: "weeklySummary",
    label: "Weekly summary",
    description: "Get a sales and profit summary every Monday.",
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s()-]{7,20}$/;

function Settings() {
  const {
    settings,
    updateSettings,
    resetDemoData,
    products,
    sales,
    expenses,
    movements,
  } = useSmartStock();
  const [draft, setDraft] = useState(settings);
  const [errors, setErrors] = useState({});
  const [invite, setInvite] = useState({
    name: "",
    email: "",
    role: "Cashier",
  });
  const [inviteError, setInviteError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, showFeedback] = useFeedback();

  const isDirty = JSON.stringify(draft) !== JSON.stringify(settings);

  const setField = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSave = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!draft.businessName.trim())
      nextErrors.businessName = "Enter your business name.";
    if (!draft.ownerName.trim())
      nextErrors.ownerName = "Enter the owner's name.";
    if (draft.email && !EMAIL_PATTERN.test(draft.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (draft.phone && !PHONE_PATTERN.test(draft.phone.trim())) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    updateSettings({
      ...draft,
      businessName: draft.businessName.trim(),
      ownerName: draft.ownerName.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      address: draft.address.trim(),
    });
    showFeedback("Settings saved.");
  };

  const discardChanges = () => {
    setDraft(settings);
    setErrors({});
    setInviteError("");
  };

  /* ---------- Team ---------- */

  const updateMemberRole = (id, role) => {
    setDraft((current) => ({
      ...current,
      team: current.team.map((member) =>
        member.id === id ? { ...member, role } : member,
      ),
    }));
  };

  const removeMember = (member) => {
    setDraft((current) => ({
      ...current,
      team: current.team.filter((item) => item.id !== member.id),
    }));
    showFeedback(`${member.name} was removed. Save to apply.`);
  };

  const handleInvite = (event) => {
    event.preventDefault();
    const name = invite.name.trim();
    const email = invite.email.trim();

    if (!name) {
      setInviteError("Enter the team member's name.");
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      setInviteError("Enter a valid email address.");
      return;
    }
    if (
      draft.team.some(
        (member) => member.email.toLowerCase() === email.toLowerCase(),
      )
    ) {
      setInviteError("Someone with this email is already on your team.");
      return;
    }

    const nextId =
      draft.team.reduce((max, member) => Math.max(max, member.id), 0) + 1;
    setDraft((current) => ({
      ...current,
      team: [...current.team, { id: nextId, name, email, role: invite.role }],
    }));
    setInvite({ name: "", email: "", role: "Cashier" });
    setInviteError("");
    showFeedback(`${name} was added. Save to apply.`);
  };

  /* ---------- Data ---------- */

  const exportBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      business: settings,
      products,
      sales,
      expenses,
      stockMovements: movements,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartstock-backup-${todayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showFeedback("Backup downloaded.");
  };

  const confirmResetData = () => {
    resetDemoData();
    setConfirmReset(false);
    showFeedback("Sample data has been restored.");
  };

  return (
    <div className="mgmt-page settings-page">
      <div className="mgmt-heading">
        <div>
          <span className="mgmt-eyebrow">SMARTSTOCK MANAGEMENT</span>
          <h1>Settings</h1>
          <p>
            Set up your business details, sales defaults, alerts and team
            access.
          </p>
        </div>
      </div>

      <div className="mgmt-demo-notice">
        <span />
        Demonstration data · Settings are saved in this browser. Team invites
        and alerts will be connected to the backend later.
      </div>

      <form id="settings-form" onSubmit={handleSave} noValidate>
        <div className="settings-grid">
          <div className="settings-column">
            <section className="mgmt-panel">
              <div className="mgmt-panel-heading">
                <div>
                  <h2>Business profile</h2>
                  <p>Shown on receipts and reports.</p>
                </div>
                <span className="settings-icon green">
                  <Building2 size={17} />
                </span>
              </div>

              <div className="mgmt-form-grid">
                <div
                  className="mgmt-field full"
                  data-invalid={Boolean(errors.businessName)}
                >
                  <label htmlFor="settings-businessName">Business name</label>
                  <input
                    id="settings-businessName"
                    value={draft.businessName}
                    onChange={(event) =>
                      setField("businessName", event.target.value)
                    }
                  />
                  {errors.businessName && (
                    <span className="mgmt-field-error">
                      {errors.businessName}
                    </span>
                  )}
                </div>

                <div
                  className="mgmt-field"
                  data-invalid={Boolean(errors.ownerName)}
                >
                  <label htmlFor="settings-ownerName">Owner's name</label>
                  <input
                    id="settings-ownerName"
                    value={draft.ownerName}
                    onChange={(event) =>
                      setField("ownerName", event.target.value)
                    }
                  />
                  {errors.ownerName && (
                    <span className="mgmt-field-error">{errors.ownerName}</span>
                  )}
                </div>

                <div className="mgmt-field">
                  <label htmlFor="settings-businessType">Business type</label>
                  <select
                    id="settings-businessType"
                    value={draft.businessType}
                    onChange={(event) =>
                      setField("businessType", event.target.value)
                    }
                  >
                    {BUSINESS_TYPES.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div
                  className="mgmt-field"
                  data-invalid={Boolean(errors.email)}
                >
                  <label htmlFor="settings-email">
                    Email <span>(optional)</span>
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    value={draft.email}
                    onChange={(event) => setField("email", event.target.value)}
                    placeholder="hello@yourbusiness.com"
                  />
                  {errors.email && (
                    <span className="mgmt-field-error">{errors.email}</span>
                  )}
                </div>

                <div
                  className="mgmt-field"
                  data-invalid={Boolean(errors.phone)}
                >
                  <label htmlFor="settings-phone">
                    Phone <span>(optional)</span>
                  </label>
                  <input
                    id="settings-phone"
                    type="tel"
                    value={draft.phone}
                    onChange={(event) => setField("phone", event.target.value)}
                    placeholder="+233 24 000 0000"
                  />
                  {errors.phone && (
                    <span className="mgmt-field-error">{errors.phone}</span>
                  )}
                </div>

                <div className="mgmt-field full">
                  <label htmlFor="settings-address">
                    Address <span>(optional)</span>
                  </label>
                  <textarea
                    id="settings-address"
                    value={draft.address}
                    onChange={(event) =>
                      setField("address", event.target.value)
                    }
                    placeholder="Shop location, area and city"
                  />
                </div>

                <div className="mgmt-field full">
                  <span className="settings-label">Currency</span>
                  <div className="settings-read-only">
                    Ghana cedi (GH₵). Prices across the app use this currency.
                  </div>
                </div>
              </div>
            </section>

            <section className="mgmt-panel">
              <div className="mgmt-panel-heading">
                <div>
                  <h2>Sales defaults</h2>
                  <p>Pre-selected when you record a new sale.</p>
                </div>
                <span className="settings-icon purple">
                  <Database size={17} />
                </span>
              </div>

              <div className="mgmt-form-grid">
                <div className="mgmt-field full">
                  <label htmlFor="settings-defaultPayment">
                    Default payment method
                  </label>
                  <select
                    id="settings-defaultPayment"
                    value={draft.defaultPayment}
                    onChange={(event) =>
                      setField("defaultPayment", event.target.value)
                    }
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method}>{method}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>

          <div className="settings-column">
            <section className="mgmt-panel">
              <div className="mgmt-panel-heading">
                <div>
                  <h2>Alerts</h2>
                  <p>Choose what you want to be reminded about.</p>
                </div>
                <span className="settings-icon orange">
                  <Bell size={17} />
                </span>
              </div>

              <ul className="settings-switch-list">
                {NOTIFICATIONS.map((item) => {
                  const on = draft[item.key];
                  return (
                    <li key={item.key} className="settings-switch-row">
                      <div>
                        <strong id={`label-${item.key}`}>{item.label}</strong>
                        <small>{item.description}</small>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-labelledby={`label-${item.key}`}
                        className={`settings-switch ${on ? "on" : ""}`}
                        onClick={() => setField(item.key, !on)}
                      >
                        <span />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="mgmt-panel">
              <div className="mgmt-panel-heading">
                <div>
                  <h2>Data</h2>
                  <p>
                    Keep a copy of your records or start again with sample data.
                  </p>
                </div>
                <span className="settings-icon green">
                  <Download size={17} />
                </span>
              </div>

              <div className="settings-data-row">
                <div>
                  <strong>Download a backup</strong>
                  <small>
                    A JSON file with your products, sales, expenses and stock
                    history.
                  </small>
                </div>
                <button
                  type="button"
                  className="mgmt-btn mgmt-btn-secondary"
                  onClick={exportBackup}
                >
                  <Download size={15} /> Download
                </button>
              </div>

              <div className="settings-data-row">
                <div>
                  <strong>Restore sample data</strong>
                  <small>
                    Replaces the records above with the original demonstration
                    set.
                  </small>
                </div>
                <button
                  type="button"
                  className="mgmt-btn mgmt-btn-danger"
                  onClick={() => setConfirmReset(true)}
                >
                  <RotateCcw size={15} /> Restore
                </button>
              </div>
            </section>
          </div>
        </div>

        <section className="mgmt-panel settings-team">
          <div className="mgmt-panel-heading">
            <div>
              <h2>Team and access</h2>
              <p>
                {draft.team.length} member{draft.team.length === 1 ? "" : "s"} ·
                Choose what each person can do.
              </p>
            </div>
            <span className="settings-icon purple">
              <Users size={17} />
            </span>
          </div>

          {draft.team.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No team members yet"
              message="Invite someone below to share access."
            />
          ) : (
            <div className="mgmt-table-wrap">
              <table className="mgmt-table settings-team-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th className="align-right">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {draft.team.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="mgmt-cell-main">
                          <span className="mgmt-cell-icon">
                            {initialsOf(member.name)}
                          </span>
                          <div>
                            <strong>{member.name}</strong>
                            <small>{member.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        {member.role === "Owner" ? (
                          <span className="mgmt-badge green">Owner</span>
                        ) : (
                          <select
                            className="mgmt-select settings-role-select"
                            aria-label={`Role for ${member.name}`}
                            value={member.role}
                            onChange={(event) =>
                              updateMemberRole(member.id, event.target.value)
                            }
                          >
                            {INVITE_ROLES.map((role) => (
                              <option key={role}>{role}</option>
                            ))}
                          </select>
                        )}
                        <div className="mgmt-subtext">
                          {ROLE_DESCRIPTIONS[member.role]}
                        </div>
                      </td>
                      <td>
                        <div className="mgmt-row-actions">
                          {member.role !== "Owner" && (
                            <button
                              type="button"
                              className="mgmt-icon-btn danger"
                              onClick={() => removeMember(member)}
                              aria-label={`Remove ${member.name}`}
                              title="Remove"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="settings-invite">
            <h3>Invite a team member</h3>
            {inviteError && (
              <div className="mgmt-form-error">{inviteError}</div>
            )}
            <div className="settings-invite-row">
              <input
                aria-label="Team member's name"
                placeholder="Full name"
                value={invite.name}
                onChange={(event) =>
                  setInvite((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
              <input
                aria-label="Team member's email"
                type="email"
                placeholder="Email address"
                value={invite.email}
                onChange={(event) =>
                  setInvite((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
              />
              <select
                aria-label="Role"
                value={invite.role}
                onChange={(event) =>
                  setInvite((current) => ({
                    ...current,
                    role: event.target.value,
                  }))
                }
              >
                {INVITE_ROLES.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
              <button
                type="button"
                className="mgmt-btn mgmt-btn-secondary"
                onClick={handleInvite}
              >
                <UserPlus size={15} /> Add member
              </button>
            </div>
          </div>
        </section>

        <div className="settings-savebar">
          <p className={isDirty ? "dirty" : ""}>
            {isDirty ? "You have unsaved changes." : "All changes are saved."}
          </p>
          <div className="settings-savebar-actions">
            <button
              type="button"
              className="mgmt-btn mgmt-btn-secondary"
              onClick={discardChanges}
              disabled={!isDirty}
            >
              Discard
            </button>
            <button
              type="submit"
              className="mgmt-btn mgmt-btn-primary"
              disabled={!isDirty}
            >
              Save changes
            </button>
          </div>
        </div>
      </form>

      {confirmReset && (
        <ManagementModal
          size="small"
          title="Restore sample data?"
          onClose={() => setConfirmReset(false)}
          footer={
            <>
              <button
                type="button"
                className="mgmt-btn mgmt-btn-secondary"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mgmt-btn mgmt-btn-danger"
                onClick={confirmResetData}
              >
                <RotateCcw size={15} /> Restore
              </button>
            </>
          }
        >
          <p>
            Products, sales, expenses and stock history will go back to the
            original sample records. Changes you made in this session will be
            lost. Your business settings and team are not affected.
          </p>
        </ManagementModal>
      )}

      <Toast feedback={feedback} />
    </div>
  );
}

export default Settings;
