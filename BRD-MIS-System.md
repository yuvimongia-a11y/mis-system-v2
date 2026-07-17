# Business Requirements Document (BRD)
## Management Information System (MIS) — Expense & Asset Management

---

## 1. Document Control

| Field | Detail |
|---|---|
| Document Title | BRD — MIS: Expense & Asset Management System |
| Version | 1.0 |
| Status | Draft |
| Prepared For | [Company Name] |
| Prepared By | [Author Name] |
| Date | 2026-07-06 |

### Version History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-07-06 | [Author Name] | Initial draft |

### Approvals

| Name | Role | Signature | Date |
|---|---|---|---|
| | Business Sponsor | | |
| | Finance Head (L2 Approver) | | |
| | IT/Admin Head | | |

---

## 2. Introduction

### 2.1 Purpose
This document defines the business requirements for a Management Information System (MIS) that enables employees to submit expense reimbursement claims, enables administrators to manage and approve those claims through a two-level (L1/L2) approval hierarchy, and enables the organization to track and manage company assets issued to employees. The system will also provide reporting and analytics for management visibility.

### 2.2 Scope of This Document
This BRD captures *what* the business needs the system to do. It does not prescribe technical architecture, database design, or implementation technology.

### 2.3 Definitions, Acronyms, Abbreviations

| Term | Definition |
|---|---|
| MIS | Management Information System |
| BRD | Business Requirements Document |
| L1 Approver | First-level approver, typically the employee's reporting manager |
| L2 Approver | Second-level approver, typically finance or senior management |
| Claim | An expense reimbursement request submitted by an employee |
| Asset | Any company-owned item (laptop, mobile, accessory, furniture, etc.) issued to an employee |
| SLA | Service Level Agreement (e.g., time allowed for an approver to act) |

---

## 3. Business Objectives

- Digitize and standardize the expense reimbursement process, replacing manual/paper-based or spreadsheet-based submission.
- Enforce a consistent, auditable two-level (L1 → L2) approval workflow for all expense claims.
- Maintain a single source of truth for company assets — what exists, who holds it, and its condition/status over its lifecycle.
- Provide management with real-time visibility into expense trends, approval turnaround, and asset utilization through dashboards and reports.
- Reduce reimbursement processing time and improve auditability/compliance for finance.

---

## 4. Stakeholders

| Stakeholder | Role / Interest |
|---|---|
| Employee | Submits expense claims; is issued and uses company assets |
| L1 Approver (Reporting Manager) | First-level review and approval/rejection of an employee's expense claim |
| L2 Approver (Finance / Senior Management) | Final review and approval/rejection after L1 approval; owns policy limits |
| IT/Admin (Asset Custodian) | Registers, issues, tracks, maintains, and retires company assets |
| Finance Team | Processes approved reimbursements for payout; monitors expense reports |
| System Administrator | Configures users, roles, permissions, and policy rules in the system |
| Management / Leadership | Consumes dashboards and reports for decision-making |

---

## 5. Scope

### 5.1 In Scope
- Employee-facing expense reimbursement submission and tracking
- Admin-facing expense management with sequential L1 → L2 approval workflow
- Full lifecycle company asset management
- Reporting and analytics dashboards
- Role-based access control for all the above modules

### 5.2 Out of Scope (Phase 1)
- Integration with external HRMS, payroll, or accounting systems (noted as future scope)
- Multi-currency / multi-country tax compliance handling
- Mobile native applications (web-responsive only, unless specified later)
- Procurement/purchase-requisition workflow for acquiring new assets (only registration of assets already procured is in scope)

---

## 6. Functional Requirements

### 6.1 Expense Reimbursement (Employee-Facing)

| ID | Requirement |
|---|---|
| FR-1.1 | Employee shall be able to create a new expense claim, specifying category, amount, date incurred, description, and project/cost-center (if applicable). |
| FR-1.2 | Employee shall be able to attach one or more supporting documents/receipts (image or PDF) to each expense line item. |
| FR-1.3 | Employee shall be able to group multiple expense line items into a single claim, or submit single-item claims. |
| FR-1.4 | Employee shall be able to save a claim as a draft before submission. |
| FR-1.5 | System shall validate mandatory fields and receipt attachment before allowing submission. |
| FR-1.6 | Employee shall be able to view real-time status of each claim: Draft, Submitted, Pending L1, Pending L2, Approved, Rejected, Returned for Correction, Reimbursed. |
| FR-1.7 | Employee shall receive a notification (in-app/email) whenever their claim's status changes. |
| FR-1.8 | Employee shall be able to view a history of all past claims with filters (date range, status, category). |
| FR-1.9 | Employee shall be able to edit and resubmit a claim that was "Returned for Correction" by an approver. |
| FR-1.10 | Employee shall be able to withdraw a claim that has not yet completed L1 review. |

### 6.2 Expense Management (Admin-Facing, L1/L2 Approval)

| ID | Requirement |
|---|---|
| FR-2.1 | Every submitted claim shall route first to the employee's designated L1 approver. |
| FR-2.2 | Upon L1 approval, the claim shall automatically route to the designated L2 approver. Every claim always passes through both L1 and L2, regardless of amount or category. |
| FR-2.3 | L1 and L2 approvers shall each be able to Approve, Reject, or Return for Correction (with mandatory comments on rejection/return). |
| FR-2.4 | If L1 rejects or returns a claim, the claim shall not proceed to L2; it returns to the employee. |
| FR-2.5 | If L2 rejects a claim after L1 approval, the claim status shall reflect final rejection and the employee shall be notified with L2's comments. |
| FR-2.6 | System shall maintain a complete, immutable audit trail of every action taken on a claim (who, what, when, comments). |
| FR-2.7 | Admin shall be able to configure expense categories and per-category policy limits. |
| FR-2.8 | Admin shall be able to configure approval SLAs (e.g., number of days an approver has to act) and escalation rules (e.g., auto-notify or auto-escalate to a backup approver if SLA is breached). |
| FR-2.9 | Admin shall be able to reassign a pending claim to an alternate approver (e.g., when the designated approver is on leave). |
| FR-2.10 | Finance shall be able to mark an L2-approved claim as "Reimbursed" once payout is processed, optionally recording a payment reference/date. |
| FR-2.11 | Admin shall be able to view and filter all claims across the organization by status, approver, department, date range, and amount. |

### 6.3 Asset Management (Full Lifecycle)

| ID | Requirement |
|---|---|
| FR-3.1 | Admin shall be able to register a new asset with attributes: asset ID/tag, category, make/model, serial number, purchase date, purchase cost, warranty details, and condition. |
| FR-3.2 | Admin shall be able to issue/allocate an asset to an employee, recording the issue date and condition at issuance. |
| FR-3.3 | System shall maintain a real-time record of asset status: In Stock, Issued, Under Maintenance, Retired/Disposed, Lost/Damaged. |
| FR-3.4 | Employee shall be able to view a list of assets currently assigned to them. |
| FR-3.5 | Admin shall be able to log maintenance/service events against an asset (date, description, cost, vendor). |
| FR-3.6 | Admin shall be able to process the return of an asset from an employee, recording return date and condition. |
| FR-3.7 | Admin shall be able to transfer an asset directly from one employee to another. |
| FR-3.8 | Admin shall be able to retire/dispose of an asset, recording reason (end-of-life, damaged, lost) and date. |
| FR-3.9 | System shall maintain a complete history/audit trail per asset (registration → issuance(s) → maintenance → return → retirement). |
| FR-3.10 | Admin shall be able to search/filter assets by category, status, assigned employee, or asset tag. |
| FR-3.11 | System shall support generating an acknowledgment/handover document when an asset is issued or returned. |

### 6.4 Reporting & Analytics

| ID | Requirement |
|---|---|
| FR-4.1 | System shall provide a dashboard summarizing total claims, claims by status, and total reimbursed amount, filterable by date range and department. |
| FR-4.2 | System shall provide a report on average approval turnaround time at L1 and at L2. |
| FR-4.3 | System shall provide a report on expense spend by category, department, and employee. |
| FR-4.4 | System shall provide an asset utilization report: total assets, assets in stock vs. issued, assets under maintenance, and assets nearing warranty expiry. |
| FR-4.5 | System shall provide an asset-per-employee report for audit purposes. |
| FR-4.6 | Users shall be able to export reports to Excel/CSV and/or PDF. |
| FR-4.7 | Dashboards shall be role-scoped (e.g., a manager sees only their team's data; finance/admin sees organization-wide data). |

---

## 7. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Security | Role-based access control; all financial and asset data encrypted at rest and in transit; sensitive documents (receipts) access-restricted to authorized roles. |
| Auditability | All approval actions, edits, and status changes must be logged with user, timestamp, and reason — logs must be immutable and exportable for audit. |
| Performance | Claim submission and status queries should respond within 3 seconds under normal load. |
| Availability | System should target 99.5% uptime during business hours. |
| Usability | Interface must be usable by non-technical employees with minimal training; mobile-responsive for on-the-go receipt uploads. |
| Scalability | System should support growth in employee count and claim volume without redesign. |
| Data Retention | Expense and asset records must be retained per statutory/finance audit requirements (minimum retention period to be confirmed with Finance/Legal). |
| Notifications | Email and/or in-app notifications must be delivered reliably for status changes and SLA breaches. |

---

## 8. Business Rules

- **BR-1**: Every expense claim must pass through L1 approval, then L2 approval, in that sequence — no claim can be reimbursed without both approvals.
- **BR-2**: A rejection or return-for-correction at any level stops the workflow at that level; it does not proceed further until resubmitted (if applicable).
- **BR-3**: An approver cannot approve their own submitted claim (segregation of duties) — a designated alternate or higher-level approver must act instead.
- **BR-4**: If an approver does not act within the configured SLA, the system shall trigger an escalation notification/reassignment as configured by Admin.
- **BR-5**: An asset can be assigned to only one employee at a time.
- **BR-6**: An asset must be returned (or marked lost/damaged) before it can be reissued to another employee.
- **BR-7**: Policy limits per expense category, if configured, apply as informational flags to approvers (e.g., claim exceeds policy limit) but do not block submission — L1/L2 make the final call.

---

## 9. Assumptions & Constraints

### 9.1 Assumptions
- Every employee has exactly one designated L1 approver (reporting manager) and the organization has designated L2 approver(s) per department/entity.
- Employees and approvers will access the system via a web browser on desktop or mobile.
- Currency for all transactions is a single organizational base currency (multi-currency is out of scope for Phase 1).
- User identity and basic employee master data (name, department, manager) are either entered directly in the system or provided via a future HRMS integration.

### 9.2 Constraints
- Phase 1 does not integrate with external payroll/accounting systems; reimbursement "payout" is recorded as a status update, not an actual bank transfer.
- The system will be delivered as a web-responsive application; no native mobile app in Phase 1.

---

## 10. Roles & Permissions Matrix

| Action | Employee | L1 Approver | L2 Approver | Admin / Finance |
|---|:---:|:---:|:---:|:---:|
| Submit expense claim | ✔ | ✔ (as employee) | ✔ (as employee) | — |
| View own claims | ✔ | ✔ | ✔ | ✔ |
| Approve/reject at L1 | — | ✔ | — | — |
| Approve/reject at L2 | — | — | ✔ | — |
| Mark claim as reimbursed | — | — | — | ✔ |
| Configure policy/SLA rules | — | — | — | ✔ |
| View org-wide claims/reports | — | Team only | Team/Dept only | ✔ (all) |
| Register/issue/retire assets | — | — | — | ✔ |
| View own assigned assets | ✔ | ✔ | ✔ | ✔ |
| View org-wide asset reports | — | — | — | ✔ |

---

## 11. Success Criteria / KPIs

- Reduction in average end-to-end claim processing time (submission → reimbursement) by a target percentage (to be defined with Finance).
- 100% of claims traceable through a complete L1/L2 audit trail.
- Reduction in untracked/unaccounted company assets to near zero.
- Adoption rate: percentage of employees actively using the system for claims within the first quarter post-launch.
- Reduction in approval SLA breaches over time.

---

## 12. Appendix

### 12.1 Open Questions (To Be Resolved)
- What is the required data retention period for financial/audit records?
- Should there be a minimum/maximum claim amount enforced by the system, or is this purely policy guidance to approvers?
- Will HRMS/payroll integration be planned for a future phase, and if so, on what timeline?
- Are there specific statutory/tax reporting requirements for reimbursements that need to be captured (e.g., taxable vs. non-taxable expense categories)?

### 12.2 Glossary
See Section 2.3 (Definitions, Acronyms, Abbreviations).
