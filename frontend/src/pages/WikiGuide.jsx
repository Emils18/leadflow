import React, { useEffect, useMemo, useRef, useState } from 'react';
import './WikiGuide.css';

const wikiImageModules = import.meta.glob('../assets/wiki/**/*.{png,jpg}', {
  eager: true,
  import: 'default',
});

function getImage(relativePath) {
  const entry = Object.entries(wikiImageModules).find(([key]) => key.endsWith(relativePath));
  return entry ? entry[1] : null;
}

function resolveImages(config, isAdmin) {
  if (!config) return [];

  const list = config.both || (isAdmin ? config.admin : config.staff) || [];

  return list
    .map((item) => ({ ...item, src: getImage(item.src) }))
    .filter((item) => item.src);
}

function Screens({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <div className="wiki-screens">
      {items.map((item, i) => (
        <figure className="wiki-screen" key={i}>
          <img src={item.src} alt={item.caption || ''} loading="lazy" />
          {item.caption && <figcaption>{item.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

function getDisplayName(user) {
  const first = user?.first_name || '';
  const last = user?.last_name || '';
  const full = `${first} ${last}`.trim();

  return full || user?.name || user?.email || 'LeadFlow User';
}

function getInitials(user, displayName) {
  if (user?.avatar_initials) return user.avatar_initials;

  const source = displayName || user?.email || 'LU';

  return source
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function getRoleName(user) {
  return user?.role?.role_name || user?.role_name || user?.role || 'Staff';
}

function isAdminUser(user) {
  return String(getRoleName(user)).toLowerCase() === 'admin';
}

function renderRich(text) {
  const parts = String(text).split(/\*\*(.+?)\*\*/g);

  return parts.map((part, i) => (i % 2 === 1 ? <b key={i}>{part}</b> : part));
}

function Tag({ type }) {
  if (type === 'admin') return <span className="wiki-tag wiki-tag-admin">Admin</span>;
  if (type === 'staff') return <span className="wiki-tag wiki-tag-staff">Staff</span>;

  return <span className="wiki-tag wiki-tag-all">All Users</span>;
}

function WikiCard({ children }) {
  return <div className="wiki-card">{children}</div>;
}

function FeatureGrid({ items, cols = 3 }) {
  return (
    <div className={`wiki-grid ${cols === 2 ? 'wiki-cols-2' : ''}`}>
      {items.map((item) => (
        <div className="wiki-feature" key={item.title}>
          <div className="wiki-fi">{item.icon}</div>
          <h4>{item.title}</h4>
          <p>{item.desc}</p>
        </div>
      ))}
    </div>
  );
}

function StepsList({ items }) {
  return (
    <ol className="wiki-steps">
      {items.map((item, i) => (
        <li key={i}>
          <span className="wiki-step-num">{i + 1}</span>
          <span className="wiki-step-body">{renderRich(item)}</span>
        </li>
      ))}
    </ol>
  );
}

function Bullets({ items }) {
  return (
    <ul className="wiki-bullets">
      {items.map((item, i) => (
        <li key={i}>{renderRich(item)}</li>
      ))}
    </ul>
  );
}

function renderCell(cell) {
  if (cell && typeof cell === 'object') {
    if (cell.badge) return <Tag type={cell.badge} />;

    return <span className={cell.mono ? 'wiki-mono' : ''}>{renderRich(cell.text)}</span>;
  }

  return renderRich(cell);
}

function WikiTable({ columns, rows }) {
  return (
    <table className="wiki-table">
      <thead>
        <tr>
          {columns.map((col, i) => (
            <th key={i} style={col.width ? { width: col.width } : undefined}>
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, ri) => (
          <tr key={ri}>
            {row.map((cell, ci) => (
              <td key={ci} className={cell?.mono ? 'wiki-mono' : ''}>
                {renderCell(cell)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Checklist({ items }) {
  return (
    <ul className="wiki-checklist">
      {items.map((item) => (
        <li key={item.title}>
          <span className="wiki-ck">✓</span>
          <span>
            <b>{item.title}</b>
            <span className="wiki-sub">{item.desc}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function QAList({ items }) {
  return (
    <div className="wiki-qa">
      {items.map((item) => (
        <div className="wiki-qa-item" key={item.q}>
          <div className="wiki-qa-q">
            <span className="wiki-qm">?</span> {item.q}
            {item.tag && (
              <span style={{ marginLeft: 4 }}>
                <Tag type={item.tag} />
              </span>
            )}
          </div>
          <div className="wiki-qa-a">{renderRich(item.a)}</div>
        </div>
      ))}
    </div>
  );
}

function Callout({ type, icon, children }) {
  return (
    <div className={`wiki-callout wiki-${type}`}>
      <span className="wiki-ci">{icon}</span>
      <span>{renderRich(children)}</span>
    </div>
  );
}

function SubHead({ children }) {
  return <div className="wiki-subhead">{children}</div>;
}

const SECTIONS = [
  {
    id: 'overview',
    group: 'Getting Started',
    icon: 'i',
    title: 'System Overview',
    tag: 'all',
    keywords: 'overview access levels dashboard leads import campaigns templates settings centralize workspace',
    lead: "LeadFlow CRM is CubeTech Innovations' outreach performance workspace. It centralizes lead capture, email outreach, and pipeline reporting in one system, with dedicated views for Administrators and Staff.",
    render: () => (
      <>
        <FeatureGrid
          items={[
            { icon: '▦', title: 'Dashboard', desc: 'Lead totals, conversion funnel, and weekly outreach trends.' },
            { icon: '☰', title: 'Leads', desc: 'Full lead directory with status, source, and follow-up tracking.' },
            { icon: '⇧', title: 'Import Leads', desc: 'Bulk upload contacts from CSV or Excel files.' },
            { icon: '✉', title: 'Email Campaigns', desc: 'Compose and send individual or bulk outreach emails.' },
            { icon: '▤', title: 'Templates & History', desc: 'Reusable email templates and a full sent-mail log.' },
            { icon: '⚙', title: 'Users & Settings', desc: 'Role management and system / SMTP configuration.' },
          ]}
        />
        <SubHead>Two Access Levels</SubHead>
        <WikiTable
          columns={[{ label: 'Level', width: 120 }, { label: 'What they see' }]}
          rows={[
            [{ badge: 'admin' }, 'Full visibility into all leads, campaigns, users, and configuration.'],
            [{ badge: 'staff' }, 'A scoped workspace showing only the leads assigned to that user.'],
          ]}
        />
      </>
    ),
  },
  {
    id: 'login',
    group: 'Getting Started',
    icon: '→',
    title: 'Logging In',
    tag: 'all',
    keywords: 'login sign in password remember me forgot password',
    images: { both: [{ src: 'admin/admin-slide04-21.png', caption: 'Sign-in screen' }] },
    lead: 'LeadFlow opens on a secure sign-in screen. Administrators and Staff use the same login page — access level is determined by the account.',
    render: () => (
      <>
        <WikiCard>
          <StepsList
            items={[
              'Enter your registered **Email Address**.',
              'Enter your **Password**.',
              'Optionally check **"Remember me"** to stay signed in.',
              'Select **"Sign in to LeadFlow."**',
            ]}
          />
        </WikiCard>
        <Callout type="tip" icon="💡">
          Forgot your password? Use the **"Forgot password?"** link on the sign-in form to reset it.
        </Callout>
      </>
    ),
  },
  {
    id: 'dashboard',
    group: 'Getting Started',
    icon: '▦',
    title: 'Dashboard',
    tag: 'all',
    keywords: 'dashboard summary cards funnel weekly outreach recent activity home screen',
    images: {
      admin: [
        { src: 'admin/admin-slide05-6.png', caption: 'Admin Dashboard — summary cards & funnel' },
        { src: 'admin/admin-slide06-8.png', caption: 'Dashboard Recent Activity feed' },
      ],
      staff: [{ src: 'staff/staff-slide03-7.png', caption: 'Staff Dashboard — scoped to your leads' }],
    },
    lead: 'Your dashboard is the home screen after login. Admins see system-wide numbers; Staff see a workspace scoped to their own leads and outreach.',
    render: () => (
      <>
        <WikiTable
          columns={[{ label: 'Widget', width: 170 }, { label: 'Admin', width: 110 }, { label: 'Staff', width: 110 }, { label: 'What it shows' }]}
          rows={[
            ['Summary cards', 'All leads', 'My assigned leads', 'Total Leads, Emailed, Replies, Converted — each with a vs. last month trend.'],
            ['Lead Conversion Funnel', '✓', '✓', 'All leads grouped by pipeline stage (New → Emailed → Converted, etc.).'],
            ['Weekly Outreach', '✓', '✓', 'Emails sent vs. replies received, by day of week.'],
            ['Recent Activity', 'System-wide', 'My activity', 'Latest actions with user, change, and timestamp. Admins get "View all" for the full log.'],
          ]}
        />
        <Callout type="tip" icon="💡">
          **Admin tip:** the Recent Activity feed is a live, system-wide audit trail — useful for confirming imports, conversions, and note updates across the whole team.
        </Callout>
      </>
    ),
  },
  {
    id: 'leads-list',
    group: 'Lead Management',
    icon: '☰',
    title: 'Leads List & Search',
    tag: 'all',
    keywords: 'leads list search filter status export add lead pagination',
    images: {
      admin: [{ src: 'admin/admin-slide07-7.png', caption: 'Leads directory with search & filters' }],
      staff: [
        { src: 'staff/staff-slide04-7.png', caption: 'Leads list scoped to your assigned contacts' },
        { src: 'staff/staff-slide05-8.png', caption: 'Status filter & pagination' },
      ],
    },
    lead: 'The Leads page is the directory of contacts in the system — every contact for Admins, only assigned contacts for Staff — with search, status filtering, and export tools.',
    render: () => (
      <Bullets
        items={[
          'Search by name, company, or email, and narrow with the Status filter.',
          'Filter options include All Statuses, New, Not Emailed, Emailed, Replied, Follow-up, Demo Scheduled, Converted, and Not Interested.',
          '"Add Lead" creates a new record; "Export" downloads the current list.',
          'Status, Interest, and Follow-up columns show pipeline progress at a glance.',
          'Use Previous / Next at the bottom of the table to page through results — the "Showing X leads" count confirms your filtered results.',
        ]}
      />
    ),
  },
  {
    id: 'row-actions',
    group: 'Lead Management',
    icon: '⋯',
    title: 'Row Actions',
    tag: 'all',
    keywords: 'view edit delete row actions icons',
    images: {
      admin: [{ src: 'admin/admin-slide08-7.png', caption: 'View, Edit, Delete row actions' }],
      staff: [{ src: 'staff/staff-slide06-10.png', caption: 'Row action icons' }],
    },
    lead: 'Every lead row has three action icons on the right-hand side of the table.',
    render: () => (
      <>
        <FeatureGrid
          cols={2}
          items={[
            { icon: '👁', title: 'View', desc: 'Opens the full read-only Lead Details page with contact info, business info, CRM details, timeline, and notes.' },
            { icon: '✏', title: 'Edit', desc: 'Opens the Edit Lead modal — the same form used to add a lead, pre-filled with current values.' },
          ]}
        />
        <Callout type="warn" icon="⚠️">
          **🗑 Delete** removes the lead after a confirmation prompt, and is permanent. Always confirm the lead is no longer needed before removing it.
        </Callout>
      </>
    ),
  },
  {
    id: 'add-edit',
    group: 'Lead Management',
    icon: '+',
    title: 'Adding & Editing Leads',
    tag: 'all',
    keywords: 'add lead edit lead form intake status converted tags notes required fields',
    images: {
      admin: [
        { src: 'admin/admin-slide09-21.png', caption: 'Add Lead form' },
        { src: 'admin/admin-slide10-8.png', caption: 'Edit Lead form' },
      ],
      staff: [
        { src: 'staff/staff-slide07-21.png', caption: 'Add Lead form' },
        { src: 'staff/staff-slide08-8.png', caption: 'Edit Lead form' },
      ],
    },
    lead: 'Select "Add Lead" from the Leads page to open the intake form, organized into four sections. The same form — pre-filled — opens when you select the ✏ Edit icon on an existing lead.',
    render: () => (
      <>
        <WikiCard>
          <StepsList
            items={[
              '**Lead Information** — company, industry, source, interest level & status',
              '**Contact Person** — name, job title, phone, email, and social page',
              '**Address** — complete address, city, province, and country',
              '**CRM Details** — owner, preferred contact method, follow-up date, notes & tags',
            ]}
          />
        </WikiCard>
        <SubHead>When Editing</SubHead>
        <Bullets
          items={[
            'Update Lead Status as a prospect progresses (New → Emailed → Converted, etc.).',
            'When Status is set to "Converted," select the Converted Product.',
            'Add an internal note describing the update in "Add Note," and manage Tags to categorize the lead.',
            'Select "Save Lead" (new) or "Save Updates" (edit) to apply your changes.',
          ]}
        />
        <Callout type="tip" icon="💡">
          {'Fields marked with an asterisk are required — Company Name, Email Address, City, and Country are the most common ones people miss.'}
        </Callout>
      </>
    ),
  },
  {
    id: 'lead-details',
    group: 'Lead Management',
    icon: '⊙',
    title: 'Lead Details',
    tag: 'all',
    keywords: 'lead details view contact business info crm details timeline send email',
    images: {
      admin: [
        { src: 'admin/admin-slide11-19.png', caption: 'Lead Details overview' },
        { src: 'admin/admin-slide12-7.png', caption: 'Contact & business information' },
        { src: 'admin/admin-slide13-11.png', caption: 'CRM details & notes' },
      ],
      staff: [
        { src: 'staff/staff-slide09-19.png', caption: 'Lead Details overview' },
        { src: 'staff/staff-slide10-7.png', caption: 'Contact, CRM details & notes' },
      ],
    },
    lead: 'Clicking the 👁 View icon opens the full Lead Details page for that record — name, role & company, Status and Interest badges, and a "Send Email" button that launches a pre-addressed Compose Email.',
    render: () => (
      <WikiTable
        columns={[{ label: 'Panel', width: 200 }, { label: 'Contents' }]}
        rows={[
          ['Contact & Business Info', 'Read-only fields captured during Add / Edit — contact person, company, and address details.'],
          ['CRM Details', 'Lead source, assigned owner, preferred contact method, follow-up date, and date created.'],
          ['Activity Timeline', 'Every change made to the lead, in chronological order, on the right-hand side of the page.'],
          ['Notes', 'Type into "Add an internal note…" and select Post Note — entries appear with author and timestamp.'],
        ]}
      />
    ),
  },
  {
    id: 'notes-timeline',
    group: 'Lead Management',
    icon: '⏱',
    title: 'Notes & Activity Timeline',
    tag: 'all',
    keywords: 'notes activity timeline log history post note',
    images: {
      admin: [{ src: 'admin/admin-slide29-8.png', caption: 'Activity timeline tracking every change' }],
      staff: [{ src: 'staff/staff-slide10-13.png', caption: 'Notes panel on a lead' }],
    },
    lead: 'LeadFlow logs key actions automatically so nothing is lost between team hand-offs.',
    render: () => (
      <Bullets
        items={[
          '**Per-lead Activity Timeline** — every status change, note, and import event for that record, in order.',
          '**Dashboard Recent Activity** — the newest actions across the system (Admin) or your own account (Staff), with "View all" for the full log.',
          'Each entry shows the action, the user, and the exact timestamp.',
          'Notes you post appear instantly with your name and timestamp, visible to your whole team.',
        ]}
      />
    ),
  },
  {
    id: 'send-from-lead',
    group: 'Email Module',
    icon: '✉',
    title: 'Send Email from a Lead',
    tag: 'all',
    keywords: 'send email lead compose template merge fields subject message',
    images: {
      both: [
        { src: 'staff/staff-slide11-8.png', caption: 'Compose email from a lead' },
        { src: 'staff/staff-slide12-7.png', caption: 'Choosing an email template' },
      ],
    },
    lead: 'Select "Send Email" on any Lead Details page to compose a message addressed directly to that contact.',
    render: () => (
      <Bullets
        items={[
          'From and To are pre-filled automatically.',
          'Pick an Email Template, or choose "No template — write manually."',
          'Enter a Subject and Message; merge fields like {{first_name}} and {{company}} fill in automatically.',
          'Select "Send Email" to deliver it.',
        ]}
      />
    ),
  },
  {
    id: 'campaigns',
    group: 'Email Module',
    icon: '✉',
    title: 'Email Campaigns',
    tag: 'all',
    keywords: 'email campaigns compose bulk select leads send draft',
    images: {
      admin: [
        { src: 'admin/admin-slide15-6.png', caption: 'Compose Email campaign' },
        { src: 'admin/admin-slide16-19.png', caption: 'Select leads for bulk send' },
      ],
      staff: [
        { src: 'staff/staff-slide13-6.png', caption: 'Compose Email campaign' },
        { src: 'staff/staff-slide14-19.png', caption: 'Select leads for bulk send' },
      ],
    },
    lead: 'Compose one-off or bulk outreach emails, with merge fields for personalization.',
    render: () => (
      <>
        <SubHead>Compose Email</SubHead>
        <Bullets
          items={[
            'From address is preset from your account.',
            '"To" accepts selected leads or typed addresses.',
            'Choose a saved Template to auto-fill Subject & Body.',
            'Save Draft or Send Email when ready.',
          ]}
        />
        <SubHead>Select Leads & Bulk Send</SubHead>
        <WikiCard>
          <StepsList
            items={[
              'From Email Campaigns, select **"Select Leads."**',
              'Check the leads to include in the send.',
              'Select **"Apply Selection"** to populate the To field.',
              'Compose the message, then select **"Send Bulk Email."**',
            ]}
          />
        </WikiCard>
      </>
    ),
  },
  {
    id: 'templates',
    group: 'Email Module',
    icon: '▤',
    title: 'Email Templates',
    tag: 'all',
    keywords: 'email templates create edit use template reusable',
    images: {
      admin: [
        { src: 'admin/admin-slide17-7.png', caption: 'Template library' },
        { src: 'admin/admin-slide18-8.png', caption: 'Create a template' },
        { src: 'admin/admin-slide18-12.png', caption: 'Edit a template' },
      ],
      staff: [
        { src: 'staff/staff-slide15-7.png', caption: 'Template library' },
        { src: 'staff/staff-slide16-8.png', caption: 'Create a template' },
        { src: 'staff/staff-slide16-12.png', caption: 'Edit a template' },
      ],
    },
    lead: 'Email Templates stores reusable messages that can be inserted into any campaign, or a Send Email form, with one click.',
    render: () => (
      <WikiTable
        columns={[{ label: 'Action', width: 170 }, { label: 'How' }]}
        rows={[
          ['Use a template', 'Select "Use Template" on any card to load it straight into Compose Email.'],
          ['Create a template', 'Select "+ Create Template," provide a Template Name, Subject, and Body (merge tags supported), then select "Create Template."'],
          ['Edit a template', 'Select an existing card to open Edit Template, update the Name, Subject, or Body, and select "Save Changes."'],
        ]}
      />
    ),
  },
  {
    id: 'history',
    group: 'Email Module',
    icon: '⏱',
    title: 'Email History',
    tag: 'all',
    keywords: 'email history sent log search filter status delivery',
    images: {
      admin: [
        { src: 'admin/admin-slide19-7.png', caption: 'Sent email log' },
        { src: 'admin/admin-slide20-8.png', caption: 'Email details view' },
      ],
      staff: [
        { src: 'staff/staff-slide17-7.png', caption: 'Sent email log' },
        { src: 'staff/staff-slide18-8.png', caption: 'Email details view' },
      ],
    },
    lead: 'Every email sent through LeadFlow is recorded here — searchable by recipient, date, or status.',
    render: () => (
      <Bullets
        items={[
          'Filter by keyword, date, or delivery status.',
          'Recipient, subject, and status are shown per row.',
          'Select any row to open the full Email Details view: recipient, subject line, delivery status, exact date & time sent, and the full message body as delivered.',
        ]}
      />
    ),
  },
  {
    id: 'import',
    group: 'Admin Tools',
    icon: '⇧',
    title: 'CSV / Excel Import',
    tag: 'admin',
    keywords: 'import csv excel upload bulk template download duplicates',
    images: {
      both: [
        { src: 'admin/admin-slide21-16.png', caption: 'Uploading a CSV/Excel file' },
        { src: 'admin/admin-slide22-7.png', caption: 'Reviewing import results' },
      ],
    },
    lead: 'Import Leads brings contacts into LeadFlow in bulk from a spreadsheet.',
    render: () => (
      <>
        <WikiCard>
          <StepsList
            items={[
              'Go to **Import Leads** in the sidebar.',
              'Select **"Download Template"** for the correct column format (optional).',
              'Drag and drop, or select **"Browse File,"** to upload a .csv, .xlsx, or .xls file (max 10 MB).',
            ]}
          />
        </WikiCard>
        <SubHead>Reviewing & Confirming</SubHead>
        <p style={{ fontSize: 13.5, color: 'var(--wiki-text-muted)', lineHeight: 1.6 }}>
          Before anything is saved, LeadFlow checks every row for missing fields and duplicate emails already in the CRM.
        </p>
        <Bullets
          items={[
            'A warning banner flags duplicate / invalid row counts.',
            '"Import Valid Rows" skips flagged rows; "Import All" overrides the warning.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'users-roles',
    group: 'Admin Tools',
    icon: '⚙',
    title: 'Users & Roles',
    tag: 'admin',
    keywords: 'users roles add user administrator staff status active inactive',
    images: {
      both: [
        { src: 'admin/admin-slide23-8.png', caption: 'Users & Roles navigation' },
        { src: 'admin/admin-slide24-12.png', caption: 'Team member list & role summary' },
        { src: 'admin/admin-slide25-1.png', caption: 'Add User form' },
      ],
    },
    lead: '"Users & Roles" is an Admin-only sidebar section for managing who has access to LeadFlow, and at what level. It works alongside the Assigned To field on each lead, which routes records to specific Staff members.',
    render: () => (
      <>
        <Callout type="tip" icon="💡">
          The top of the page summarizes team size by role — for example, **"2 Members · 1 Administrator · 1 Staff Member."**
        </Callout>
        <SubHead>Add User</SubHead>
        <WikiTable
          columns={[{ label: 'Field', width: 170 }, { label: 'Details' }]}
          rows={[
            ["First / Last Name", "The user's name as shown across the CRM."],
            ['Email Address', 'Used to sign in to LeadFlow.'],
            ['Role', 'Administrator or Staff.'],
            ['Status', 'Active or Inactive.'],
          ]}
        />
        <p style={{ fontSize: 13, color: 'var(--wiki-text-muted)' }}>
          {renderRich('After completing the form, select **"Create User"** to save the account.')}
        </p>
      </>
    ),
  },
  {
    id: 'settings',
    group: 'Admin Tools',
    icon: '⚙',
    title: 'Settings & SMTP Configuration',
    tag: 'admin',
    keywords: 'settings smtp host port encryption username password sender email configuration',
    images: {
      both: [
        { src: 'admin/admin-slide26-7.png', caption: 'Account settings' },
        { src: 'admin/admin-slide27-14.jpg', caption: 'SMTP configuration' },
      ],
    },
    lead: 'The Settings page controls the workspace identity and the outgoing mail server used for individual emails and bulk campaigns.',
    render: () => (
      <>
        <SubHead>Account Settings</SubHead>
        <Bullets
          items={[
            '**Company Name** — the workspace / organization label shown across the workspace.',
            "**Admin Email** — the administrator's sign-in address.",
            '**Timezone** — used for timestamps across the CRM.',
            '**Current Role** — read-only confirmation of access level.',
          ]}
        />
        <SubHead>Email (SMTP) Configuration</SubHead>
        <WikiTable
          columns={[{ label: 'Field', width: 180 }, { label: 'Purpose' }]}
          rows={[
            [{ mono: true, text: 'SMTP Host' }, 'Outgoing mail server address (e.g., smtp.gmail.com or smtp-relay.brevo.com).'],
            [{ mono: true, text: 'SMTP Port' }, 'Communication port used by the SMTP server (e.g., 587, 465, or 2525).'],
            [{ mono: true, text: 'Encryption' }, 'SSL or TLS — secures email transmission.'],
            [{ mono: true, text: 'SMTP Username' }, 'Account used to authenticate with the SMTP server.'],
            [{ mono: true, text: 'SMTP Password' }, 'Password or API key associated with the SMTP account.'],
            [{ mono: true, text: 'Sender Email / Name' }, 'The address and display name recipients will see as the sender.'],
          ]}
        />
        <Callout type="warn" icon="⚠️">
          Only configure these fields with values provided by your mail-server administrator, then confirm with **Test Connection / Send Test Email** before relying on bulk campaigns. Select "Save Changes" under each card to apply updates.
        </Callout>
      </>
    ),
  },
  {
    id: 'notifications',
    group: 'Your Account',
    icon: '🔔',
    title: 'Notifications',
    tag: 'all',
    keywords: 'notifications bell refresh updates',
    images: { both: [{ src: 'staff/staff-slide19-8.png', caption: 'Notifications panel' }] },
    lead: 'The bell icon in the top bar keeps you updated on activity relevant to you, without leaving the current page.',
    render: () => (
      <Bullets
        items={[
          'Select the bell icon to open the Notifications panel.',
          'Each entry shows the action, who performed it, and the date.',
          'Select "Refresh" to check for new updates.',
          'Covers sent emails and lead profile changes relevant to you.',
        ]}
      />
    ),
  },
  {
    id: 'profile',
    group: 'Your Account',
    icon: '⚙',
    title: 'Manage Profile',
    tag: 'all',
    keywords: 'profile manage full name email company role save',
    images: {
      admin: [{ src: 'admin/admin-slide28-8.png', caption: 'Manage Profile' }],
      staff: [{ src: 'staff/staff-slide20-8.png', caption: 'Manage Profile' }],
    },
    lead: 'Select the account avatar (top right) to open Manage Profile and update personal account details.',
    render: () => (
      <Bullets
        items={[
          'Full Name and Email.',
          'Company (read-only for Staff).',
          'Role — read-only, confirms your access level.',
          'Select "Save Profile" to confirm changes.',
        ]}
      />
    ),
  },
  {
    id: 'best-practices',
    group: 'Guidance',
    icon: '✓',
    title: 'Best Practices',
    tag: 'all',
    keywords: 'best practices tips templates statuses notes follow-up duplicates audit',
    lead: 'Habits that keep LeadFlow accurate and outreach running smoothly for the whole team.',
    render: () => (
      <Checklist
        items={[
          { title: 'Keep statuses current', desc: 'Update Lead Status right after every call, reply, or demo.' },
          { title: 'Use templates', desc: 'Standardize outreach copy for consistent tone and faster sends.' },
          { title: 'Log notes immediately', desc: "Capture the reason for a status change while it's fresh." },
          { title: 'Set follow-up dates', desc: 'Use Next Follow-up Date on every open lead so nothing slips.' },
          { title: 'Verify recipients', desc: 'Double-check the To field before sending a campaign.' },
          { title: 'Check Email History', desc: 'Confirm a message actually sent before following up again.' },
          { title: 'Review duplicates (Admin)', desc: 'Check the import warning banner before choosing Import All.' },
          { title: 'Audit activity weekly (Admin)', desc: 'Scan Recent Activity for unexpected or unassigned changes.' },
        ]}
      />
    ),
  },
  {
    id: 'troubleshooting',
    group: 'Guidance',
    icon: '?',
    title: 'Troubleshooting',
    tag: 'all',
    keywords: "troubleshooting can't sign in lead won't save duplicates smtp not sending users roles settings",
    render: () => (
      <QAList
        items={[
          { q: "Can't sign in", a: 'Confirm the email and password are correct, or use "Forgot password?" on the login screen.' },
          { q: "Lead won't save", a: 'Check that required fields marked * (Company Name, Email Address, City, Country) are filled in.' },
          { q: 'Import shows duplicates', a: 'The email already exists in the CRM — use "Import Valid Rows" to skip it, or edit the existing lead instead.' },
          { q: 'Campaign emails not sending', a: 'Verify SMTP Host, SMTP Port, and Sender Email in Settings are correct for your mail provider.', tag: 'admin' },
          { q: "Can't see Users & Roles or Settings", a: "These sections are Admin-only; confirm the account's Current Role in Settings." },
        ]}
      />
    ),
  },
];

export default function WikiGuide({ user, onBack }) {
  const isAdmin = isAdminUser(user);
  const displayName = getDisplayName(user);
  const initials = getInitials(user, displayName);
  const roleName = getRoleName(user);

  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(SECTIONS[0].id);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sectionRefs = useRef({});

  const visibleSections = useMemo(
    () => SECTIONS.filter((s) => s.tag !== 'admin' || isAdmin),
    [isAdmin]
  );

  const shownSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return visibleSections;

    return visibleSections.filter((s) =>
      `${s.title} ${s.keywords || ''} ${s.group}`.toLowerCase().includes(q)
    );
  }, [visibleSections, query]);

  const shownIds = useMemo(() => new Set(shownSections.map((s) => s.id)), [shownSections]);

  const navGroups = useMemo(() => {
    const order = [];
    const map = new Map();

    shownSections.forEach((s) => {
      if (!map.has(s.group)) {
        map.set(s.group, []);
        order.push(s.group);
      }
      map.get(s.group).push(s);
    });

    return order.map((group) => ({ group, items: map.get(group) }));
  }, [shownSections]);

  useEffect(() => {
    if (shownSections.length && !shownSections.some((s) => s.id === activeId)) {
      setActiveId(shownSections[0].id);
    }
  }, [shownSections, activeId]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;

        const topmost = visible.reduce((a, b) =>
          a.boundingClientRect.top < b.boundingClientRect.top ? a : b
        );

        setActiveId(topmost.target.id);
      },
      { rootMargin: '-96px 0px -70% 0px', threshold: 0 }
    );

    shownSections.forEach((s) => {
      const el = sectionRefs.current[s.id];
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [shownSections]);

  const handleNavClick = (id) => {
    setActiveId(id);
    setMobileNavOpen(false);
    const el = sectionRefs.current[id];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && shownSections.length > 0) {
      e.preventDefault();
      handleNavClick(shownSections[0].id);
    }
  };

  const activeSection = SECTIONS.find((s) => s.id === activeId);

  return (
    <div className="wiki-page">
      {mobileNavOpen && (
        <div className="wiki-sidebar-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}

      <aside className={`wiki-sidebar ${mobileNavOpen ? 'wiki-open' : ''}`}>
        <div className="wiki-brand">
          <div className="wiki-brand-mark">↗</div>
          <div>
            <div className="wiki-brand-name">LeadFlow</div>
            <div className="wiki-brand-sub">GUIDE WIKI</div>
          </div>
        </div>

        <nav className="wiki-nav">
          {navGroups.length === 0 ? (
            <div className="wiki-no-results">No sections match "{query}".</div>
          ) : (
            navGroups.map((g) => (
              <div className="wiki-nav-group" key={g.group}>
                <div className="wiki-nav-label">{g.group}</div>
                {g.items.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`wiki-nav-item ${activeId === item.id ? 'active' : ''}`}
                    onClick={() => handleNavClick(item.id)}
                  >
                    <span className="wiki-nav-icon">{item.icon}</span>
                    <span className="wiki-nav-item-label">{item.title}</span>
                  </button>
                ))}
              </div>
            ))
          )}
        </nav>

        <div className="wiki-sidebar-foot">
          <div className="wiki-avatar">{initials}</div>
          <div>
            <div className="wiki-sf-name">{displayName}</div>
            <div className="wiki-sf-role">Reading as {roleName}</div>
          </div>
        </div>
      </aside>

      <div className="wiki-topbar">
        <div className="wiki-topbar-left">
          <button
            type="button"
            className="wiki-mobile-toggle"
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            ☰
          </button>

          <button type="button" className="wiki-back-btn" onClick={onBack} title="Back to Dashboard">
            ←
          </button>

          <div className="wiki-topbar-title">
            Guide Wiki <span>/ {activeSection ? activeSection.title : ''}</span>
          </div>
        </div>

        <div className="wiki-topbar-right">
          <div className="wiki-search-box">
            🔍
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search the wiki..."
            />
            {query && (
              <button type="button" className="wiki-search-clear" onClick={() => setQuery('')}>
                ✕
              </button>
            )}
          </div>

          <span className="wiki-role-chip">{isAdmin ? 'Admin Guide' : 'Staff Guide'}</span>
        </div>
      </div>

      <div className="wiki-main">
        <div className="wiki-hero">
          <div className="wiki-hero-eyebrow">System User Documentation</div>
          <h1>LeadFlow CRM — User Guide Wiki</h1>
          <p>
            Everything Admins and Staff need to manage leads, run email outreach, and stay on top of
            daily activity in LeadFlow — CubeTech Innovations' outreach performance workspace.
          </p>
          <div className="wiki-hero-chips">
            <div className="wiki-hero-chip">▦ {visibleSections.length} Guide Sections</div>
            <div className="wiki-hero-chip">⚙ Admin &amp; Staff Coverage</div>
            <div className="wiki-hero-chip">↗ Prepared for Internal Onboarding</div>
          </div>
        </div>

        <div className="wiki-legend">
          <span>
            <b>How to read this wiki:</b> every section is tagged by who it applies to.
          </span>
          <Tag type="admin" /> Admin-only tools
          <Tag type="all" /> Available to every account
        </div>

        {shownSections.length === 0 ? (
          <div className="wiki-empty-search">No sections match "{query}". Try a different search term.</div>
        ) : (
          shownSections.map((s) => (
            <div
              className="wiki-section"
              id={s.id}
              key={s.id}
              ref={(el) => {
                sectionRefs.current[s.id] = el;
              }}
            >
              <div className="wiki-section-head">
                <div className="wiki-section-icon">{s.icon}</div>
                <div>
                  <div className="wiki-section-eyebrow">{s.group}</div>
                  <h2>{s.title}</h2>
                </div>
                <div className="wiki-section-badges">
                  <Tag type={s.tag} />
                </div>
              </div>

              {s.lead && <p className="wiki-section-lead">{s.lead}</p>}

              {s.render()}

              <Screens items={resolveImages(s.images, isAdmin)} />
            </div>
          ))
        )}

        <div className="wiki-footer-note">
          You're ready to work in <b>LeadFlow CRM</b>.
          <br />
          For questions beyond this guide, contact your LeadFlow system administrator or CubeTech
          Innovations IT support.
          <br />
          <br />
          LeadFlow CRM Guide Wiki · Cube Tech Innovations
        </div>
      </div>
    </div>
  );
}
