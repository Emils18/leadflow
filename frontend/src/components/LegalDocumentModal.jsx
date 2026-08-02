import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { Scale, X } from 'lucide-react';

const DOCUMENTS = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'August 2, 2026',
    sections: [
      {
        heading: '1. Who we are',
        body: 'LeadFlow CRM is operated by Cube Tech Innovations (“CubeTech”, “we”, “us”). This policy explains how personal data is handled when staff use LeadFlow to manage business leads and outreach.',
      },
      {
        heading: '2. What data we process',
        body: 'LeadFlow may store business contact details such as name, email, phone, company, address, notes, tags, activity history, and email communication logs. Staff account data (name, email, role, login activity) is also processed to operate the system.',
      },
      {
        heading: '3. Why we process it',
        body: 'We process lead and staff data to operate CubeTech’s CRM, run authorized sales outreach, track follow-ups, measure pipeline performance, and keep the service secure. Processing of prospect data should rely on a documented lawful basis (for example legitimate interests for B2B outreach, or consent where required).',
      },
      {
        heading: '4. How long we keep it',
        body: 'Personal data should only be retained as long as needed for outreach, relationship management, legal obligations, or security. CubeTech should apply retention rules and remove or anonymize data that is no longer required.',
      },
      {
        heading: '5. Who can access it',
        body: 'Access is limited to authorized LeadFlow users (Admin and Staff) according to role permissions. Service providers used for hosting, database, or email delivery may process data only to provide those services under appropriate agreements.',
      },
      {
        heading: '6. Your rights',
        body: 'Where GDPR or similar laws apply, individuals may request access, correction, deletion, restriction, objection, or portability of their personal data. Requests can be sent to the Admin Email configured in LeadFlow Settings (or CubeTech’s published privacy contact).',
      },
      {
        heading: '7. Security',
        body: 'We use access controls, authentication, and encrypted storage for sensitive credentials such as SMTP passwords where configured. Users must keep credentials confidential and report suspected incidents promptly.',
      },
      {
        heading: '8. Contact',
        body: 'For privacy questions or data-subject requests, contact Cube Tech Innovations via the Admin Email in Account Settings, or your published company privacy contact address.',
      },
    ],
  },
  acceptableUse: {
    title: 'Acceptable Use',
    updated: 'August 2, 2026',
    sections: [
      {
        heading: '1. Authorized use only',
        body: 'LeadFlow is for authorized CubeTech staff and administrators. Use the system only for legitimate company lead management and outreach. Do not share login credentials or access accounts that are not assigned to you.',
      },
      {
        heading: '2. Respect personal data',
        body: 'Import and contact leads only from lawful sources. Do not upload purchased or scraped lists unless CubeTech has a documented lawful basis and internal approval. Honor do-not-contact and unsubscribe requests immediately when recorded.',
      },
      {
        heading: '3. Outreach standards',
        body: 'Email content must be accurate, professional, and appropriate for B2B communication. Do not send spam, deceptive messages, or bulk mail that ignores opt-outs or company policy.',
      },
      {
        heading: '4. Confidentiality',
        body: 'Lead notes, contact details, and email history are confidential business information. Do not export or share data outside authorized CubeTech channels without approval.',
      },
      {
        heading: '5. Security responsibilities',
        body: 'Use strong passwords, sign out on shared devices, and report suspicious activity. Admins must configure SMTP and company settings carefully and keep secrets out of shared documents.',
      },
      {
        heading: '6. Violations',
        body: 'Misuse of LeadFlow, unauthorized data export, or unsafe handling of personal data may result in account suspension and internal disciplinary action.',
      },
    ],
  },
};

export function LegalDocumentModal({ documentKey = 'privacy', onClose }) {
  const [activeKey, setActiveKey] = useState(documentKey);
  const doc = DOCUMENTS[activeKey] || DOCUMENTS.privacy;

  useEffect(() => {
    setActiveKey(documentKey);
  }, [documentKey]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const modal = (
    <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />

      <div className="relative w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[min(720px,90dvh)] bg-white sm:rounded-xl border border-slate-200 shadow-xl overflow-hidden flex flex-col animate-pop">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Scale size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-900 truncate">{doc.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">Last updated {doc.updated}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 shrink-0"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-4 sm:px-6 pt-3 flex gap-2 shrink-0">
          {Object.entries(DOCUMENTS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveKey(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeKey === key
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
          <p className="text-sm text-slate-500 leading-6">
            This document is provided for LeadFlow users and CubeTech’s internal compliance practices.
            It is not a substitute for formal legal advice.
          </p>

          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">{section.heading}</h3>
              <p className="text-sm text-slate-600 leading-6">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="px-4 sm:px-6 py-4 border-t border-slate-200 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modal, document.body);
}

export default LegalDocumentModal;
