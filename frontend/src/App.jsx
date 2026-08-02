import React, { useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LeadList from './pages/LeadList';
import LeadDetails from './pages/LeadDetails';
import CsvImporter from './components/CsvImporter';
import WikiGuide from './pages/WikiGuide';
import Select from './components/Select';
import EmailQuotaBanner from './components/EmailQuotaBanner';
import LegalDocumentModal from './components/LegalDocumentModal';
import { fetchEmailQuota } from './utils/emailQuota';
import ReactDOM from 'react-dom';

import {
  LayoutDashboard,
  Users,
  Upload,
  Mail,
  FileText,
  Clock3,
  UserCog,
  Settings,
  Bell,
  Search,
  ChevronDown,
  LogOut,
  TrendingUp,
  Menu,
  X,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  Send,
  Save,
  Scale,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCcw,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignJustify,
  Download,
  Key,
  BookOpen,
} from 'lucide-react';

const navigationItems = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    key: 'leads',
    label: 'Leads',
    icon: Users,
    permission: 'can_manage_leads',
  },
  {
    key: 'import',
    label: 'Import Leads',
    icon: Upload,
    adminOnly: true,
  },
  {
    key: 'campaigns',
    label: 'Email Campaigns',
    icon: Mail,
    permission: 'can_send_email',
  },
  {
    key: 'templates',
    label: 'Email Templates',
    icon: FileText,
    permission: 'can_send_email',
  },
  {
    key: 'history',
    label: 'Email History',
    icon: Clock3,
    permission: 'can_send_email',
  },
  {
    key: 'users',
    label: 'Users & Roles',
    icon: UserCog,
    permission: 'can_manage_users',
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: Settings,
    permission: 'can_manage_settings',
  },
];

const defaultTemplates = [
  {
    id: 1,
    name: 'Cold Outreach — SaaS Founders',
    modified: 'Jun 20, 2026',
    subject: 'Quick question about your current workflow',
    body:
      "Hi {{first_name}},\n\nI noticed you've been scaling {{company}} recently — congrats on the growth! I wanted to reach out because we've been helping companies like {{company}} significantly improve their lead generation and outreach results.\n\nWould you be open to a quick 15-minute call this week to explore how we might help?\n\nBest,\nAlex Rivera\nLeadFlow CRM",
  },
  {
    id: 2,
    name: 'Follow-Up After Demo',
    modified: 'Jun 18, 2026',
    subject: 'LeadFlow Demo — Schedule Confirmation',
    body:
      "Hi {{first_name}},\n\nThanks for joining our demo yesterday. Here's a quick recap of what we covered and the next steps we discussed.\n\nWould you like me to send a formal implementation plan for {{company}}?\n\nBest,\nAlex Rivera\nLeadFlow CRM",
  },
  {
    id: 3,
    name: 'Re-engagement — 30 Days Inactive',
    modified: 'Jun 15, 2026',
    subject: 'Still interested in improving your outreach workflow?',
    body:
      "Hi {{first_name}},\n\nIt's been a while! I wanted to circle back with something new that might be relevant to what you're building at {{company}}.\n\nWould it make sense to reconnect this week?\n\nBest,\nAlex Rivera\nLeadFlow CRM",
  },
  {
    id: 4,
    name: 'Partnership Introduction',
    modified: 'Jun 10, 2026',
    subject: 'Partnership Opportunity at {{company}}',
    body:
      "Hi {{first_name}},\n\nI'm reaching out because we've been helping companies like {{company}} generate qualified leads at scale with a clean CRM outreach workflow.\n\nWould you be open to exploring a possible partnership?\n\nBest,\nAlex Rivera\nLeadFlow CRM",
  },
];

const defaultEmailHistory = [
  {
    id: 1,
    date: 'Jun 22, 2026 09:14',
    recipient: 'Sarah Chen',
    email: 'sarah@acmecorp.com',
    subject: 'Re: Partnership Opportunity at Acme',
    status: 'Replied',
    body: 'Sarah replied to the partnership email.',
  },
  {
    id: 2,
    date: 'Jun 21, 2026 14:32',
    recipient: 'James Okafor',
    email: 'james@novatech.io',
    subject: 'LeadFlow Demo — Schedule Confirmation',
    status: 'Opened',
    body: 'James opened the demo confirmation email.',
  },
  {
    id: 3,
    date: 'Jun 20, 2026 11:05',
    recipient: 'Priya Sharma',
    email: 'priya@cloudstack.dev',
    subject: 'Intro: Save 8hrs/week with LeadFlow',
    status: 'Delivered',
    body: 'Introductory outreach email delivered successfully.',
  },
  {
    id: 4,
    date: 'Jun 20, 2026 09:00',
    recipient: 'Lucas Martins',
    email: 'lucas@brightai.com',
    subject: 'Quick question about your outreach workflow',
    status: 'Sent',
    body: 'Cold outreach email was sent.',
  },
  {
    id: 5,
    date: 'Jun 19, 2026 16:45',
    recipient: 'Yuki Tanaka',
    email: 'yuki@ryokan.jp',
    subject: 'Follow-up: Our last conversation',
    status: 'Failed',
    body: 'The email failed to send.',
  },
  {
    id: 6,
    date: 'Jun 19, 2026 10:30',
    recipient: 'Emma Vandenberg',
    email: 'emma@fintechone.eu',
    subject: 'Case study — how FinTech teams grow pipeline',
    status: 'Opened',
    body: 'Emma opened the case study email.',
  },
];

const fallbackRoles = [
  {
    id: 1,
    role_name: 'Admin',
    can_manage_leads: true,
    can_send_email: true,
    can_manage_users: true,
    can_manage_settings: true,
  },
  {
    id: 2,
    role_name: 'Staff',
    can_manage_leads: true,
    can_send_email: true,
    can_manage_users: false,
    can_manage_settings: false,
  },
];

const fallbackUsers = [
  {
    id: 1,
    name: 'Alex Rivera',
    first_name: 'Alex',
    last_name: 'Rivera',
    email: 'alex@leadflow.io',
    role_id: 1,
    role: 'Admin',
    status: 'active',
    avatar_initials: 'AR',
    last_login_at: 'Jun 22, 2026 08:45',
  },
  {
    id: 2,
    name: 'Maria Lopez',
    first_name: 'Maria',
    last_name: 'Lopez',
    email: 'maria@leadflow.io',
    role_id: 2,
    role: 'Staff',
    status: 'active',
    avatar_initials: 'ML',
    last_login_at: 'Jun 22, 2026 09:12',
  },
  {
    id: 3,
    name: 'Tom Harris',
    first_name: 'Tom',
    last_name: 'Harris',
    email: 'tom@leadflow.io',
    role_id: 2,
    role: 'Staff',
    status: 'active',
    avatar_initials: 'TH',
    last_login_at: 'Jun 21, 2026 17:30',
  },
  {
    id: 4,
    name: 'Lisa Park',
    first_name: 'Lisa',
    last_name: 'Park',
    email: 'lisa@leadflow.io',
    role_id: 2,
    role: 'Staff',
    status: 'inactive',
    avatar_initials: 'LP',
    last_login_at: 'Jun 10, 2026 11:00',
  },
];

function getAuthHeaders() {
  const token = localStorage.getItem('lf_token');

  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

function getUserRoleName(user) {
  return user?.role?.role_name || user?.role_name || user?.role || 'Staff';
}

function getUserFullName(user) {
  const firstName = user?.first_name || '';
  const lastName = user?.last_name || '';
  const fullName = `${firstName} ${lastName}`.trim();

  return fullName || user?.name || user?.email || 'LeadFlow User';
}

function getUserInitials(user, displayName) {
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

function formatLastLogin(value) {
  if (!value || value === 'Never') {
    return 'Never';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function isAdminUser(user) {
  return getUserRoleName(user).toLowerCase() === 'admin';
}

function hasPermission(user, permissionKey) {
  if (!permissionKey) return true;
  if (isAdminUser(user)) return true;

  return (
    user?.permissions?.[permissionKey] === true ||
    user?.role?.[permissionKey] === true ||
    user?.[permissionKey] === true
  );
}

function canAccessModule(user, item) {
  if (!item) return false;
  if (item.key === 'dashboard') return true;

  if (item.adminOnly) {
    return isAdminUser(user);
  }

  if (item.permission) {
    return hasPermission(user, item.permission);
  }

  return true;
}

function getRoleById(roles, roleId) {
  return roles.find((role) => Number(role.id) === Number(roleId));
}

function getRoleName(roles, user) {
  const fromRole = getRoleById(roles, user.role_id);
  return fromRole?.role_name || user.role?.role_name || user.role || 'Staff';
}

function statusBadgeClass(status) {
  const value = String(status || '').toLowerCase();

  if (value === 'replied') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-100';
  }

  if (value === 'opened') {
    return 'bg-violet-50 text-violet-700 border-violet-100';
  }

  if (value === 'delivered') {
    return 'bg-blue-50 text-blue-700 border-blue-100';
  }

  if (value === 'failed') {
    return 'bg-red-50 text-red-700 border-red-100';
  }

  if (value === 'draft') {
    return 'bg-amber-50 text-amber-700 border-amber-100';
  }

  return 'bg-slate-100 text-slate-600 border-slate-100';
}

function AccessDeniedPage() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-10 text-center animate-fade-in">
      <div className="mx-auto h-12 w-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
        <ShieldCheck size={22} />
      </div>

      <h2 className="text-xl font-semibold text-slate-900 mt-4">
        Access Restricted
      </h2>

      <p className="text-sm text-slate-500 mt-2">
        Your current role does not have permission to open this module.
      </p>
    </div>
  );
}

function DashboardShell() {
  const { user, logout } = useAuth();

  const displayName = getUserFullName(user);
  const roleName = getUserRoleName(user);
  const userInitials = getUserInitials(user, displayName);

  const allowedNavigationItems = useMemo(() => {
    return navigationItems.filter((item) => canAccessModule(user, item));
  }, [user]);

  const [tab, setTab] = useState('dashboard');
  const [selectedLeadId, setSelectedLeadId] = useState(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [wikiOpen, setWikiOpen] = useState(() => window.location.hash === '#wiki');

  useEffect(() => {
    const onPopState = () => setWikiOpen(window.location.hash === '#wiki');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openWiki = () => {
    window.history.pushState(
      { wiki: true },
      '',
      `${window.location.pathname}${window.location.search}#wiki`
    );
    setWikiOpen(true);
  };

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [emailTemplates, setEmailTemplates] = useState(defaultTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [emailHistory, setEmailHistory] = useState(defaultEmailHistory);

  const activePage = allowedNavigationItems.find((item) => item.key === tab);

  useEffect(() => {
    const currentItem = navigationItems.find((item) => item.key === tab);

    if (currentItem && !canAccessModule(user, currentItem)) {
      setTab('dashboard');
      setSelectedLeadId(null);
    }
  }, [tab, user]);

  const searchResults = useMemo(() => {
    const value = searchText.trim().toLowerCase();

    if (!value) return [];

    const moduleResults = allowedNavigationItems
      .filter((item) => item.label.toLowerCase().includes(value))
      .map((item) => ({
        type: 'module',
        key: item.key,
        label: item.label,
        icon: item.icon,
      }));

    const canSearchTemplates = canAccessModule(
      user,
      navigationItems.find((item) => item.key === 'templates')
    );

    const templateResults = canSearchTemplates
      ? emailTemplates
          .filter((item) => item.name.toLowerCase().includes(value))
          .map((item) => ({
            type: 'template',
            key: 'templates',
            label: item.name,
            icon: FileText,
          }))
      : [];

    return [...moduleResults, ...templateResults];
  }, [searchText, emailTemplates, allowedNavigationItems, user]);

  const openTab = (key) => {
    const targetItem = navigationItems.find((item) => item.key === key);

    if (targetItem && !canAccessModule(user, targetItem)) {
      setTab('dashboard');
      setSelectedLeadId(null);
      setMobileSidebarOpen(false);
      setSearchOpen(false);
      setSearchText('');
      return;
    }

    setTab(key);
    setSelectedLeadId(null);
    setMobileSidebarOpen(false);
    setSearchOpen(false);
    setSearchText('');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();

    if (searchResults.length > 0) {
      openTab(searchResults[0].key);
    }
  };

  const pushNotification = (description) => {
    const item = {
      id: Date.now(),
      description,
      user: displayName,
      created_at: new Date().toISOString(),
    };

    setNotifications((prev) => [item, ...prev].slice(0, 8));
    setUnreadCount((prev) => prev + 1);
  };

  const loadNotifications = async () => {
    const token = localStorage.getItem('lf_token');

    if (!token) return;

    try {
      const res = await fetch('/api/dashboard/metrics?activityLimit=5', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok && Array.isArray(data.activities)) {
        const recent = data.activities.slice(0, 5);

        setNotifications((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const merged = [
            ...recent.filter((item) => !existingIds.has(item.id)),
            ...prev,
          ];

          return merged.slice(0, 8);
        });

        setUnreadCount((prev) => Math.max(prev, recent.length));
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    fetchEmailQuota().then((quota) => {
      if (!quota) return;

      if (quota.capped) {
        pushNotification(
          `Daily email limit reached — ${quota.sentToday}/${quota.limit} emails sent today. Sending is paused until tomorrow.`
        );
      } else if (quota.warning) {
        pushNotification(
          `Approaching daily email limit — ${quota.sentToday}/${quota.limit} emails sent today across the system.`
        );
      }
    });
  }, []);

  const renderActiveTab = () => {
    const currentItem = navigationItems.find((item) => item.key === tab);

    if (currentItem && !canAccessModule(user, currentItem)) {
      return <AccessDeniedPage />;
    }

   if (selectedLeadId) {
  return (
    <LeadDetails
      leadId={selectedLeadId}
      onBack={() => setSelectedLeadId(null)}
      emailTemplates={emailTemplates}
      senderEmail={user?.email || ''}
      canSendEmail={hasPermission(user, 'can_send_email')}
      onSendEmail={(historyItem) => {
        setEmailHistory((prev) => [
          historyItem,
          ...prev,
        ]);

        pushNotification(
          `Lead email saved: ${historyItem.subject}`
        );
      }}
    />
  );
}

    if (tab === 'dashboard') return <Dashboard />;

    if (tab === 'leads') {
      return <LeadList onSelectLead={(id) => setSelectedLeadId(id)} />;
    }

    if (tab === 'import') {
      return (
        <CsvImporter
          onCompleted={() => {
            loadNotifications();
            pushNotification('Lead import completed successfully.');
          }}
        />
      );
    }

    if (tab === 'campaigns') {
      return (
        <EmailCampaignsPage
          templates={emailTemplates}
          selectedTemplate={selectedTemplate}
          onTemplateUsed={() => setSelectedTemplate(null)}
          onSend={(historyItem) => {
            setEmailHistory((prev) => [historyItem, ...prev]);
            pushNotification(`Email campaign saved: ${historyItem.subject}`);
          }}
          user={user}
        />
      );
    }

    if (tab === 'templates') {
      return (
        <EmailTemplatesPage
          templates={emailTemplates}
          setTemplates={setEmailTemplates}
          onUseTemplate={(template) => {
            setSelectedTemplate(template);
            openTab('campaigns');
          }}
        />
      );
    }

    if (tab === 'history') {
      return <EmailHistoryPage history={emailHistory} />;
    }

    if (tab === 'users') {
      return <UsersRolesPage currentUser={user} />;
    }

    if (tab === 'settings') {
      return <SettingsPage user={user} roleName={roleName} />;
    }

    return <Dashboard />;
  };

  const SidebarContent = () => (
    <aside
      className={`h-full bg-white border-r border-slate-200 flex flex-col transition-all duration-300 ${
        sidebarCollapsed ? 'w-[76px]' : 'w-[220px]'
      }`}
    >
      <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 transition-transform duration-300 hover:scale-105">
            <TrendingUp size={18} />
          </div>

          {!sidebarCollapsed && (
            <span className="text-lg font-bold text-slate-900 truncate">
              LeadFlow
            </span>
          )}
        </div>

        {!sidebarCollapsed && (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
            {allowedNavigationItems.map((item) => {
        const Icon = item.icon;
        const active = tab === item.key && !selectedLeadId;

        return (
          <button
            key={item.key}
            type="button"
            onClick={() => openTab(item.key)}
            title={sidebarCollapsed ? item.label : ''}
            className={`relative w-full flex items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-150 ${
              sidebarCollapsed ? 'justify-center px-0 py-3' : 'px-3 py-2.5'
            } ${
              active
                ? 'bg-blue-50 text-blue-600'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {active && !sidebarCollapsed && (
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-600" />
            )}

            <Icon size={18} className="shrink-0" />

            {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-3">
        <button
          type="button"
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-500 hover:bg-slate-50 transition-all"
        >
          {sidebarCollapsed ? (
            <ChevronsRight size={16} />
          ) : (
            <ChevronsLeft size={16} />
          )}

          {!sidebarCollapsed && <span>Collapse</span>}
        </button>

        {!sidebarCollapsed && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-8 w-8 rounded-full bg-cyan-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                {userInitials}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {displayName}
                </p>

                <p className="text-xs text-slate-400 truncate">{roleName}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-500 flex items-center justify-center"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  if (wikiOpen) {
    return <WikiGuide user={user} onBack={() => window.history.back()} />;
  }

  return (
    <div className="h-screen bg-slate-50 text-slate-900 flex overflow-hidden">
      <div className="hidden lg:block h-full shrink-0">
        <SidebarContent />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-[9999] lg:hidden animate-fade-in">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMobileSidebarOpen(false)}
          />

          <div className="relative h-full w-[240px] bg-white">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden h-9 w-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600"
            >
              <Menu size={19} />
            </button>

            <h1 className="text-base font-semibold text-slate-900 truncate">
              {selectedLeadId ? 'Lead Details' : activePage?.label || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <form onSubmit={handleSearchSubmit}>
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  placeholder="Search..."
                  value={searchText}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setSearchOpen(true);
                  }}
                  className="w-[190px] md:w-[260px] pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </form>

              {searchOpen && searchText.trim() && (
                <div className="absolute right-0 mt-2 w-[280px] bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden animate-fade-in">
                  {searchResults.length === 0 ? (
                    <div className="p-4 text-sm text-slate-400">
                      No result found.
                    </div>
                  ) : (
                    searchResults.map((item, index) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={`${item.label}-${index}`}
                          type="button"
                          onClick={() => openTab(item.key)}
                          className="w-full px-4 py-3 flex items-center gap-3 text-sm text-slate-700 hover:bg-slate-50 text-left transition-all"
                        >
                          <Icon size={16} className="text-slate-400" />

                          <div>
                            <p className="font-medium">{item.label}</p>
                            <p className="text-xs text-slate-400">
                              {item.type === 'template'
                                ? 'Email template'
                                : 'Module'}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openWiki}
              title="User Guide"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-all"
            >
              <BookOpen size={18} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setProfileOpen(false);
                  setUnreadCount(0);
                }}
                className="relative h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-all"
              >
                <Bell size={18} />

                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-blue-600 border-2 border-white" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-[340px] max-w-[calc(100vw-32px)] bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden animate-fade-in">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Notifications
                    </h3>

                    <button
                      type="button"
                      onClick={loadNotifications}
                      className="text-xs font-medium text-blue-600"
                    >
                      Refresh
                    </button>
                  </div>

                  <div className="max-h-[320px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-sm text-slate-400 text-center">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((item, index) => (
                        <div
                          key={item.id || index}
                          className="px-4 py-3 border-b border-slate-100 last:border-b-0 hover:bg-slate-50 transition-colors"
                        >
                          <p className="text-sm text-slate-700 leading-relaxed">
                            {item.description}
                          </p>

                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs text-slate-400">
                              by {item.user || 'system'}
                            </span>

                            <span className="text-xs text-slate-400">
                              {item.created_at
                                ? new Date(item.created_at).toLocaleDateString()
                                : ''}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2"
              >
                <div className="h-9 w-9 rounded-full bg-cyan-600 text-white flex items-center justify-center text-xs font-bold">
                  {userInitials}
                </div>

                <ChevronDown size={15} className="hidden sm:block text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-[260px] bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden animate-fade-in">
                  <div className="px-4 py-4 border-b border-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-full bg-cyan-600 text-white flex items-center justify-center text-sm font-bold">
                        {userInitials}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {displayName}
                        </p>

                        <p className="text-xs text-slate-400 truncate">
                          {user?.email || 'No email'}
                        </p>

                        <p className="text-xs text-blue-500 font-medium truncate mt-0.5">
                          {roleName}
                        </p>
                      </div>
                    </div>
                  </div>

                 <button
                    type="button"
                    onClick={() => {
                      setProfileModalOpen(true);
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-3 flex items-center gap-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <UserCog size={16} />
                    Manage Profile
                  </button>

                  {isAdminUser(user) && (
                    <button
                      type="button"
                      onClick={() => {
                        openTab('settings');
                        setProfileOpen(false);
                      }}
                      className="w-full px-4 py-3 flex items-center gap-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Settings size={16} />
                      Account Settings
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={logout}
                    className="w-full px-4 py-3 flex items-center gap-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 lg:p-6">
          <div className="w-full max-w-[1440px] mx-auto">
            {renderActiveTab()}
          </div>
        </main>
      </div>

      {profileModalOpen && (
        <ProfileModal
          user={user}
          displayName={displayName}
          userInitials={userInitials}
          roleName={roleName}
          onClose={() => setProfileModalOpen(false)}
        />
      )}
    </div>
  );
}

function EmailCampaignsPage({
  templates,
  selectedTemplate,
  onTemplateUsed,
  onSend,
  user,
}) {
  const [leads, setLeads] = useState([]);
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showLeadPicker, setShowLeadPicker] = useState(false);
  const [success, setSuccess] = useState('');
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const [quota, setQuota] = useState(null);

  const [form, setForm] = useState({
    from: user?.email || 'alex@leadflow.io',
    to: '',
    subject: '',
    body:
      "Hi {{first_name}},\n\nI hope this finds you well. I wanted to reach out because we've been helping companies like {{company}} significantly improve their lead generation and outreach results.\n\nWould you be open to a quick 15-minute call this week to explore how we might help?\n\nBest,\nAlex Rivera\nLeadFlow CRM",
  });

  useEffect(() => {
    const loadLeads = async () => {
      const token = localStorage.getItem('lf_token');

      try {
        const res = await fetch('/api/leads?limit=100', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.leads)
            ? data.leads
            : [];

        setLeads(list);
      } catch (err) {
        console.error(err);
      }
    };

    loadLeads();
    fetchEmailQuota().then(setQuota);
  }, []);

  useEffect(() => {
    if (selectedTemplate) {
      setSelectedTemplateId(String(selectedTemplate.id));
      setForm((prev) => ({
        ...prev,
        subject: selectedTemplate.subject,
        body: selectedTemplate.body,
      }));
      onTemplateUsed?.();
    }
  }, [selectedTemplate, onTemplateUsed]);

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    setSuccess('');
    setSendError('');
  };

  const handleTemplateChange = (value) => {
    setSelectedTemplateId(value);

    if (!value) return;

    const template = templates.find((item) => String(item.id) === String(value));

    if (template) {
      setForm((prev) => ({
        ...prev,
        subject: template.subject,
        body: template.body,
      }));
    }
  };

  const syncToFieldFromLeads = (leads) => {
    const emails = leads
      .map((lead) => lead.email)
      .filter(Boolean)
      .join(', ');

    setForm((prev) => ({
      ...prev,
      to: emails,
    }));
  };

  const toggleLead = (lead) => {
    const exists = selectedLeads.some((item) => item.id === lead.id);
    const next = exists
      ? selectedLeads.filter((item) => item.id !== lead.id)
      : [...selectedLeads, lead];

    setSelectedLeads(next);
    syncToFieldFromLeads(next);
  };

  const applySelectedLeads = () => {
    syncToFieldFromLeads(selectedLeads);
    setShowLeadPicker(false);
  };

  const createHistoryItem = (status) => ({
    id: Date.now(),
    date: new Date().toLocaleString(),
    recipient: selectedLeads.length
      ? `${selectedLeads.length} selected lead(s)`
      : form.to || 'Manual recipient',
    email: form.to || '',
    subject: form.subject || 'Untitled Email',
    status,
    body: form.body,
  });

  const handleSend = async () => {
    setSendError('');

    if (!form.to.trim()) {
      setSuccess('Please specify at least one recipient email in the To field.');
      return;
    }

    if (!form.subject.trim() || !form.body.trim()) {
      setSuccess('Please enter both subject and message.');
      return;
    }

    setSending(true);

    try {
      const token = localStorage.getItem('lf_token');
      const response = await fetch('/api/emails/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: form.to,
          subject: form.subject.trim(),
          body: form.body.trim(),
          template_id: selectedTemplateId || null,
          fromEmail: form.from || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send bulk email.');
      }

      onSend(createHistoryItem('Sent'));
      setSuccess('Email sent via SMTP and saved to Email History.');
      setSendError('');
    } catch (err) {
      console.error(err);
      setSuccess('');
      setSendError(err.message || 'Failed to send email. Please contact your administrator for assistance.');
    } finally {
      setSending(false);
      fetchEmailQuota().then(setQuota);
    }
  };

  const handleSaveDraft = () => {
    if (!form.subject.trim() && !form.body.trim()) {
      setSuccess('Please enter a subject or message before saving a draft.');
      return;
    }

    onSend(createHistoryItem('Draft'));
    setSuccess('Draft saved to Email History.');
  };

  return (
   <div className="animate-fade-in min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            Email Campaigns
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Compose and send targeted outreach to your leads
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setShowLeadPicker(true)}
            className="px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all hover:-translate-y-0.5"
          >
            Select Leads{selectedLeads.length > 0 ? ` (${selectedLeads.length})` : ''}
          </button>

          <button
            type="button"
            disabled={sending || quota?.capped}
            onClick={handleSend}
            title={quota?.capped ? 'Daily email limit reached' : ''}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all hover:-translate-y-0.5 shadow-sm shadow-blue-600/20 disabled:opacity-50"
          >
            <Send size={16} />
            {sending ? 'Sending...' : 'Send Bulk Email'}
          </button>
        </div>
      </div>

      <EmailQuotaBanner quota={quota} className="mb-4" />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] gap-5 min-w-0">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-6 min-w-0">
          <h3 className="text-base font-semibold text-slate-900 mb-5">
            Compose Email
          </h3>

          {sendError && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700 flex items-start gap-2.5 animate-fade-in">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{sendError}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-blue-50 border border-blue-100 text-sm text-blue-700 animate-fade-in">
              {success}
            </div>
          )}

          <div className="space-y-0 border-b border-slate-100">
            <EmailLine label="From">
              <input
                value={form.from}
                onChange={(e) => updateForm('from', e.target.value)}
                className="w-full bg-transparent outline-none text-sm text-slate-700"
              />
            </EmailLine>

            <EmailLine label="To">
              <input
                value={form.to}
                onChange={(e) => updateForm('to', e.target.value)}
                placeholder="Select leads or enter addresses..."
                className="w-full bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400"
              />
            </EmailLine>

            <EmailLine label="Subject">
              <input
                value={form.subject}
                onChange={(e) => updateForm('subject', e.target.value)}
                placeholder="Enter subject line..."
                className="w-full bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400"
              />
            </EmailLine>

            <EmailLine label="Template" noBorder>
              <Select
                value={selectedTemplateId}
                onChange={handleTemplateChange}
                placeholder="No template"
                options={[
                  { value: '', label: 'No template' },
                  ...templates.map((template) => ({
                    value: template.id,
                    label: template.name,
                  })),
                ]}
              />
            </EmailLine>
          </div>

          <div className="mt-6 border border-slate-200 rounded-xl overflow-hidden">
            <div className="h-10 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-4 text-slate-500 gap-2 overflow-x-auto">
              <div className="flex items-center gap-4 shrink-0">
                <Bold size={14} />
                <Italic size={14} />
                <Underline size={14} />
                <span className="text-slate-300">|</span>
                <AlignLeft size={14} />
                <AlignJustify size={14} />
                <span className="text-slate-300">|</span>
                <span className="text-xs font-medium text-slate-500">Link</span>
              </div>

              <div className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                {'{{first_name}}'} {'{{company}}'}
              </div>
            </div>

            <textarea
              value={form.body}
              onChange={(e) => updateForm('body', e.target.value)}
              rows={12}
              className="w-full p-4 sm:p-5 resize-none outline-none text-sm text-slate-800 leading-7"
            />
          </div>

          <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all hover:-translate-y-0.5"
            >
              Save Draft
            </button>

            <button
              type="button"
              disabled={sending || quota?.capped}
              onClick={handleSend}
              title={quota?.capped ? 'Daily email limit reached' : ''}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all hover:-translate-y-0.5 shadow-sm shadow-blue-600/20 disabled:opacity-50"
            >
              <Send size={16} />
              {sending ? 'Sending...' : 'Send Email'}
            </button>
          </div>
        </div>

        <aside className="space-y-4 min-w-0">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Selected Leads
              </h3>
              <span className="text-xs font-medium text-slate-400">
                {selectedLeads.length}
              </span>
            </div>

            {selectedLeads.length === 0 ? (
              <p className="text-sm text-slate-400 leading-6">
                No leads selected yet. Use Select Leads to add recipients, or type emails in the To field.
              </p>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto">
                {selectedLeads.map((lead) => {
                  const name = `${lead.first_name || ''} ${lead.last_name || ''}`.trim()
                    || lead.company_name
                    || 'Unnamed Lead';

                  return (
                    <li
                      key={lead.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{name}</p>
                        <p className="text-xs text-slate-400 truncate">{lead.email || 'No email'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleLead(lead)}
                        className="shrink-0 h-7 w-7 rounded-md flex items-center justify-center text-slate-400 hover:bg-white hover:text-red-500 transition-colors"
                        aria-label={`Remove ${name}`}
                      >
                        <X size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <button
              type="button"
              onClick={() => setShowLeadPicker(true)}
              className="mt-4 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {selectedLeads.length > 0 ? 'Manage Selection' : 'Select Leads'}
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Merge Fields
            </h3>
            <p className="text-sm text-slate-400 leading-6 mb-3">
              These placeholders are replaced per recipient when sending.
            </p>
            <div className="flex flex-wrap gap-2">
              {['{{first_name}}', '{{company}}', '{{email}}'].map((token) => (
                <code
                  key={token}
                  className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-600"
                >
                  {token}
                </code>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {showLeadPicker && (
        <LeadPickerModal
          leads={leads}
          selectedLeads={selectedLeads}
          onToggleLead={toggleLead}
          onApply={applySelectedLeads}
          onClose={() => setShowLeadPicker(false)}
        />
      )}
    </div>
  );
}

function EmailLine({ label, children, noBorder = false }) {
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-[70px_1fr] gap-1.5 sm:gap-0 sm:items-center px-0 sm:px-3 py-3 ${
        noBorder ? '' : 'border-b border-slate-100'
      }`}
    >
      <span className="text-sm text-slate-400">{label}</span>
      {children}
    </div>
  );
}

function LeadPickerModal({
  leads,
  selectedLeads,
  onToggleLead,
  onApply,
  onClose,
}) {
  const fallbackLeads = [
    {
      id: 1,
      first_name: 'Sarah',
      last_name: 'Chen',
      email: 'sarah@acmecorp.com',
    },
    {
      id: 2,
      first_name: 'James',
      last_name: 'Okafor',
      email: 'james@novatech.io',
    },
    {
      id: 3,
      first_name: 'Priya',
      last_name: 'Sharma',
      email: 'priya@cloudstack.dev',
    },
  ];

  const safeLeads = leads.length ? leads : fallbackLeads;

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden animate-pop">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Select Leads</h3>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-4 space-y-2">
          {safeLeads.map((lead) => {
            const selected = selectedLeads.some((item) => item.id === lead.id);

            return (
              <label
                key={lead.id}
                className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                  selected
                    ? 'border-blue-200 bg-blue-50'
                    : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => onToggleLead(lead)}
                  className="h-4 w-4 accent-blue-600"
                />

                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {lead.first_name} {lead.last_name}
                  </p>

                  <p className="text-xs text-slate-400">{lead.email}</p>
                </div>
              </label>
            );
          })}
        </div>

        <div className="px-5 py-4 border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onApply}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Apply Selection
          </button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}







function EmailTemplatesPage({ templates, setTemplates, onUseTemplate }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const openCreate = () => {
    setEditingTemplate(null);
    setModalOpen(true);
  };

  const openEdit = (template) => {
    setEditingTemplate(template);
    setModalOpen(true);
  };

  const saveTemplate = (template) => {
    if (editingTemplate) {
      setTemplates((prev) =>
        prev.map((item) =>
          item.id === editingTemplate.id
            ? {
                ...item,
                ...template,
                modified: new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                }),
              }
            : item
        )
      );
    } else {
      setTemplates((prev) => [
        {
          id: Date.now(),
          ...template,
          modified: new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        },
        ...prev,
      ]);
    }

    setModalOpen(false);
    setEditingTemplate(null);
  };

  const deleteTemplate = (id) => {
    setTemplates((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            Email Templates
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            {templates.length} templates
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all hover:-translate-y-0.5 shadow-sm shadow-blue-600/20 w-full sm:w-auto"
        >
          <Plus size={16} />
          Create Template
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {templates.map((template, index) => (
          <div
            key={template.id}
            className="group animate-row bg-white border border-slate-200 rounded-xl shadow-sm p-5 hover-lift hover:border-blue-200 transition-all duration-300 min-w-0"
            style={{ animationDelay: `${index * 75}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileText size={18} />
              </div>

              <div className="flex items-center gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200">
                <button
                  type="button"
                  onClick={() => openEdit(template)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-all"
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => deleteTemplate(template.id)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <h3 className="text-base font-semibold text-slate-900 mt-5 truncate">
              {template.name}
            </h3>

            <p className="text-sm text-slate-400 mt-3 line-clamp-2 leading-6">
              {template.body}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-6">
              <p className="text-sm text-slate-400">
                Modified {template.modified || 'Recently'}
              </p>

              <button
                type="button"
                onClick={() => onUseTemplate(template)}
                className="px-4 py-2 rounded-lg bg-blue-50 text-blue-600 text-sm font-semibold hover:bg-blue-100 transition-all hover:-translate-y-0.5 w-full sm:w-auto"
              >
                Use Template
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <TemplateModal
          template={editingTemplate}
          onSave={saveTemplate}
          onClose={() => {
            setModalOpen(false);
            setEditingTemplate(null);
          }}
        />
      )}
    </div>
  );
}

function TemplateModal({ template, onSave, onClose }) {
  const [form, setForm] = useState({
    name: template?.name || '',
    subject: template?.subject || '',
    body: template?.body || '',
  });

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.subject.trim() || !form.body.trim()) return;
    onSave(form);
  };

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden animate-pop">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            {template ? 'Edit Template' : 'Create Template'}
          </h3>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <SettingsInput
            label="Template Name"
            value={form.name}
            onChange={(value) => updateForm('name', value)}
          />

          <SettingsInput
            label="Subject"
            value={form.subject}
            onChange={(value) => updateForm('subject', value)}
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Body
            </label>

            <textarea
              value={form.body}
              onChange={(e) => updateForm('body', e.target.value)}
              rows={8}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 resize-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
          >
            <Save size={16} />
            {template ? 'Save Changes' : 'Create Template'}
          </button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}





function EmailHistoryPage({ history, showToast }) {
  const [dbHistory, setDbHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('All Statuses');
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [page, setPage] = useState(1);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('lf_token');
      const response = await fetch('/api/emails/logs', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const logs = await response.json();
        setDbHistory(logs);
      }
    } catch (err) {
      console.error('Failed to fetch email logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleExportCsv = () => {
    if (!dbHistory.length) {
      showToast?.('No email history available to export.', 'error');
      return;
    }

    const headers = ['Date & Time', 'Recipient', 'Email', 'Subject', 'Status'];
    const rows = dbHistory.map((item) => [
      `"${item.date || ''}"`,
      `"${item.recipient || ''}"`,
      `"${item.email || ''}"`,
      `"${item.subject || ''}"`,
      `"${item.status || ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `LeadFlow_Email_History_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast?.('Email history exported successfully.');
  };

  const filteredHistory = dbHistory.filter((item) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      (item.recipient || '').toLowerCase().includes(searchValue) ||
      (item.email || '').toLowerCase().includes(searchValue) ||
      (item.subject || '').toLowerCase().includes(searchValue);

    const matchesStatus =
      status === 'All Statuses' ||
      (item.status || '').toLowerCase() === status.toLowerCase();

    const matchesDate = !date || (item.date || '').includes(date);

    return matchesSearch && matchesStatus && matchesDate;
  });

  const pageSize = 6;
  const pageCount = Math.max(Math.ceil(filteredHistory.length / pageSize), 1);
  const visibleRows = filteredHistory.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="animate-fade-in space-y-4 min-w-0">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 min-w-0 flex-1">
          <div className="relative w-full sm:max-w-xs sm:flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search email history..."
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500"
            />
          </div>

          <Select
            className="w-full sm:w-[160px] shrink-0"
            value={status}
            onChange={(value) => { setStatus(value); setPage(1); }}
            options={[
              { value: 'All Statuses', label: 'All Statuses' },
              { value: 'Sent', label: 'Sent' },
              { value: 'Delivered', label: 'Delivered' },
              { value: 'Opened', label: 'Opened' },
              { value: 'Replied', label: 'Replied' },
              { value: 'Failed', label: 'Failed' },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm w-full sm:w-auto"
        >
          <Download size={15} /> Export CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden w-full">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-sm text-left min-w-[650px]">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Date & Time</th>
                <th className="px-5 py-3">Recipient</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-10 text-center text-slate-400">
                    Loading live email history...
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-10 text-center text-slate-400">
                    No email history found.
                  </td>
                </tr>
              ) : (
                visibleRows.map((item, index) => (
                  <tr
                    key={item.id}
                    className="group animate-row border-t border-slate-100 hover:bg-slate-50/80 transition-all duration-200"
                    style={{ animationDelay: `${index * 55}ms` }}
                  >
                    <td className="px-5 py-4 text-slate-500 font-mono text-xs whitespace-nowrap">{item.date}</td>
                    <td className="px-5 py-4 font-semibold text-slate-900 whitespace-nowrap">{item.recipient} ({item.email})</td>
                    <td className="px-5 py-4 text-slate-700 max-w-[280px] truncate">{item.subject}</td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-md border text-xs font-medium ${statusBadgeClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedHistory(item)}
                        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-all duration-200"
                      >
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 sm:px-5 py-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-slate-500">
            Showing <span className="font-semibold text-slate-700">{visibleRows.length}</span> of {filteredHistory.length} emails
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-50 hover:bg-slate-50"
            >
              Previous
            </button>

            {Array.from({ length: pageCount }, (_, i) => i + 1).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPage(item)}
                className={`h-8 w-8 rounded-lg text-sm font-semibold ${
                  page === item
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item}
              </button>
            ))}

            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => setPage((prev) => Math.min(prev + 1, pageCount))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-50 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {selectedHistory && (
        <EmailViewModal item={selectedHistory} onClose={() => setSelectedHistory(null)} />
      )}
    </div>
  );
}




function EmailViewModal({ item, onClose }) {
  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden animate-pop">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Email Details
          </h3>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <DetailBlock
            label="Recipient"
            value={`${item.recipient} — ${item.email}`}
          />
          <DetailBlock label="Subject" value={item.subject} />
          <DetailBlock label="Status" value={item.status} />
          <DetailBlock label="Date" value={item.date} />

          <div>
            <p className="text-xs text-slate-400 uppercase">Message</p>
            <p className="text-sm text-slate-600 mt-1 whitespace-pre-line leading-6">
              {item.body || 'No message body saved.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}







function DetailBlock({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-400 uppercase">{label}</p>
      <p className="text-sm font-medium text-slate-800 mt-1">{value}</p>
    </div>
  );
}





function UsersRolesPage({ currentUser, showToast }) {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedResetUser, setSelectedResetUser] = useState(null);

  const loadUsersAndRoles = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        fetch('/api/users', { headers: getAuthHeaders() }),
        fetch('/api/users/roles', { headers: getAuthHeaders() }),
      ]);

      const usersData = await usersRes.json();
      const rolesData = await rolesRes.json();

      if (usersRes.ok && Array.isArray(usersData)) {
        setUsers(usersData);
      }
      if (rolesRes.ok && Array.isArray(rolesData)) {
        setRoles(rolesData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsersAndRoles();
  }, []);

  const adminCount = users.filter(
    (user) => getRoleName(roles, user).toLowerCase() === 'admin'
  ).length;

  const staffCount = users.filter(
    (user) => getRoleName(roles, user).toLowerCase() === 'staff'
  ).length;

  const openCreate = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setModalOpen(true);
  };

  const openResetPassword = (user) => {
    setSelectedResetUser(user);
    setResetModalOpen(true);
  };

  const saveUser = async (payload) => {
    if (editingUser) {
      try {
        const res = await fetch(`/api/users/${editingUser.id}`, {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            role_id: Number(payload.role_id),
            status: payload.status,
          }),
        });
        if (res.ok) {
          showToast?.('User updated successfully.');
          loadUsersAndRoles();
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      try {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ...payload,
            role_id: Number(payload.role_id),
          }),
        });
        if (res.ok) {
          showToast?.('User created successfully.');
          loadUsersAndRoles();
        }
      } catch (err) {
        console.error(err);
      }
    }

    setModalOpen(false);
    setEditingUser(null);
  };

  const deactivateUser = async (user) => {
    const nextStatus =
      String(user.status).toLowerCase() === 'active' ? 'inactive' : 'active';

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        showToast?.(`User ${nextStatus === 'active' ? 'activated' : 'deactivated'} successfully.`);
        loadUsersAndRoles();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const currentUserId = Number(currentUser?.id);

  return (
    <div className="w-full min-w-0 animate-fade-in space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Users & Roles</h2>
          <p className="text-sm text-slate-500 mt-1">{users.length} active team members</p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm shadow-blue-600/20 w-full sm:w-auto"
        >
          <Plus size={16} /> Add User
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <RoleSummaryCard
          title="Admin"
          description="Full system access — manage leads, emails, users, and settings."
          count={`${adminCount} user${adminCount === 1 ? '' : 's'}`}
        />
        <RoleSummaryCard
          title="Staff"
          description="Manage assigned leads and run email outreach campaigns."
          count={`${staffCount} user${staffCount === 1 ? '' : 's'}`}
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden w-full">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <span className="text-sm text-slate-500 font-medium">
            {loading ? 'Refreshing team list...' : 'Team Member Access List'}
          </span>
          <button
            type="button"
            onClick={loadUsersAndRoles}
            className="h-9 w-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all shrink-0"
          >
            <RefreshCcw size={15} />
          </button>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-sm text-left min-w-[720px]">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Last Login</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center text-slate-400">
                    Loading user accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center text-slate-400">
                    No user accounts found.
                  </td>
                </tr>
              ) : (
                users.map((user, index) => {
                  const name =
                    user.name ||
                    `${user.first_name || ''} ${user.last_name || ''}`.trim();
                  const role = getRoleName(roles, user);
                  const isSelf = Number(user.id) === currentUserId;
                  const active = String(user.status).toLowerCase() === 'active';

                  return (
                    <tr
                      key={user.id}
                      className="group animate-row border-t border-slate-100 hover:bg-slate-50/80 transition-all duration-200"
                      style={{ animationDelay: `${index * 55}ms` }}
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-cyan-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                            {user.avatar_initials || name.charAt(0).toUpperCase()}
                          </div>
                          <p className="font-semibold text-slate-900">{name}</p>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-500 font-mono text-xs whitespace-nowrap">{user.email}</td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-md border text-xs font-medium ${role.toLowerCase() === 'admin' ? 'bg-violet-50 text-violet-700 border-violet-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                          {role}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-500 text-xs whitespace-nowrap">{formatLastLogin(user.last_login_at)}</td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${active ? 'text-emerald-600' : 'text-slate-400'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                          {active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                          <button
                            type="button"
                            onClick={() => openEdit(user)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => openResetPassword(user)}
                            className="px-2.5 py-1 rounded-md border border-blue-200 bg-blue-50/50 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                          >
                            Reset Pass
                          </button>

                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => deactivateUser(user)}
                            className="px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 transition-colors"
                          >
                            {active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <UserModal
          user={editingUser}
          roles={roles}
          onSave={saveUser}
          onClose={() => {
            setModalOpen(false);
            setEditingUser(null);
          }}
        />
      )}

      {resetModalOpen && (
        <ResetPasswordModal
          user={selectedResetUser}
          showToast={showToast}
          onClose={() => {
            setResetModalOpen(false);
            setSelectedResetUser(null);
          }}
        />
      )}
    </div>
  );
}








function RoleSummaryCard({ title, description, count }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-5 hover-lift min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <span
          className={`self-start px-3 py-1 rounded-md border text-sm font-medium shrink-0 ${
            title === 'Admin'
              ? 'bg-violet-50 text-violet-700 border-violet-200'
              : 'bg-blue-50 text-blue-700 border-blue-200'
          }`}
        >
          {title}
        </span>

        <p className="text-sm text-slate-500 flex-1 min-w-0">{description}</p>

        <p className="text-sm text-slate-400 whitespace-nowrap">{count}</p>
      </div>
    </div>
  );
}


function UserModal({ user, roles, onSave, onClose }) {
  const [form, setForm] = useState({
    first_name: user?.first_name || user?.name?.split(' ')?.[0] || '',
    last_name: user?.last_name || user?.name?.split(' ')?.slice(1).join(' ') || '',
    email: user?.email || '',
    password: '',
    role_id: user?.role_id || roles[0]?.id || '',
    status: user?.status || 'active',
  });

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = () => {
    if (!form.first_name.trim() || !form.last_name.trim() || !form.email.trim()) {
      return;
    }

    onSave({
      ...form,
      role_id: Number(form.role_id),
    });
  };

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden animate-pop">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            {user ? 'Edit User' : 'Add User'}
          </h3>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <SettingsInput
            label="First Name"
            value={form.first_name}
            onChange={(value) => updateForm('first_name', value)}
          />

          <SettingsInput
            label="Last Name"
            value={form.last_name}
            onChange={(value) => updateForm('last_name', value)}
          />

          <SettingsInput
            label="Email"
            value={form.email}
            onChange={(value) => updateForm('email', value)}
          />

          {!user && (
            <SettingsInput
              label="Temporary Password"
              value={form.password}
              type="password"
              onChange={(value) => updateForm('password', value)}
            />
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Role
            </label>

            <Select
              value={form.role_id}
              onChange={(value) => updateForm('role_id', value)}
              options={roles.map((role) => ({
                value: role.id,
                label: role.role_name,
              }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>

            <Select
              value={form.status}
              onChange={(value) => updateForm('status', value)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
          >
            <Save size={16} />
            {user ? 'Save Changes' : 'Create User'}
          </button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}



function ResetPasswordModal({ user, showToast, onClose }) {
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleReset = async () => {
    if (!newPassword.trim()) return;
    setSaving(true);

    try {
      const res = await fetch(`/api/users/${user.id}/reset-password`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ new_password: newPassword }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast?.(`Password reset successfully for ${user?.name || 'user'}.`);
        onClose();
      } else {
        showToast?.(data.error || 'Failed to reset password.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast?.('Server error resetting password.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden animate-pop">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Reset Password</h3>
          <button type="button" onClick={onClose} className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Set a new temporary password for <span className="font-semibold text-slate-900">{user?.name}</span> ({user?.email}).
          </p>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password..."
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Reset Password'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}


const TIMEZONE_OPTIONS = [
  { value: 'UTC-8 (Pacific Time)', label: 'UTC-8 — Pacific Time (PT)' },
  { value: 'UTC-7 (Mountain Time)', label: 'UTC-7 — Mountain Time (MT)' },
  { value: 'UTC-6 (Central Time)', label: 'UTC-6 — Central Time (CT)' },
  { value: 'UTC-5 (Eastern Time)', label: 'UTC-5 — Eastern Time (ET)' },
  { value: 'UTC-3 (Buenos Aires)', label: 'UTC-3 — Buenos Aires' },
  { value: 'UTC+0 (London, GMT)', label: 'UTC+0 — London (GMT)' },
  { value: 'UTC+1 (Central European Time)', label: 'UTC+1 — Central European Time (CET)' },
  { value: 'UTC+2 (Eastern European Time)', label: 'UTC+2 — Eastern European Time (EET)' },
  { value: 'UTC+3 (Moscow)', label: 'UTC+3 — Moscow' },
  { value: 'UTC+5:30 (India Standard Time)', label: 'UTC+5:30 — India Standard Time (IST)' },
  { value: 'UTC+8 (Singapore/China)', label: 'UTC+8 — Singapore / China' },
  { value: 'UTC+9 (Japan/Korea)', label: 'UTC+9 — Japan / Korea' },
  { value: 'UTC+10 (Sydney)', label: 'UTC+10 — Sydney' },
];

function SettingsPage({ user, roleName, showToast }) {
  const [accountSettings, setAccountSettings] = useState({
    companyName: 'Cube Tech Innovations',
    adminEmail: '',
    timezone: 'UTC-5 (Eastern Time)',
  });

  const [emailSettings, setEmailSettings] = useState({
    smtpHost: 'smtp-relay.brevo.com',
    smtpPort: '2525',
    encryption: 'TLS',
    smtpUsername: '',
    smtpPassword: '',
    senderEmail: user?.email || 'act.cminguito@gmail.com',
    fromName: 'Cube Tech Innovations',
  });

  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [accountSaved, setAccountSaved] = useState('');
  const [accountError, setAccountError] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [testStatus, setTestStatus] = useState(null);
  const [testMessage, setTestMessage] = useState('');
  const [legalDocKey, setLegalDocKey] = useState(null);

  useEffect(() => {
    const fetchCompanySettings = async () => {
      try {
        const token = localStorage.getItem('lf_token');
        const res = await fetch('/api/settings/company', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          setAccountSettings({
            companyName: data.companyName || 'Cube Tech Innovations',
            adminEmail: data.adminEmail || user?.email || '',
            timezone: data.timezone || 'UTC-5 (Eastern Time)',
          });
        }
      } catch (err) {
        console.error('Failed to load company settings:', err);
      }
    };

    const fetchSmtpSettings = async () => {
      try {
        const token = localStorage.getItem('lf_token');
        const res = await fetch('/api/emails/settings', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          if (data && data.smtpHost) {
            setEmailSettings((prev) => ({
              ...prev,
              ...data,
            }));
          }
        }
      } catch (err) {
        console.error('Failed to load SMTP settings:', err);
      }
    };

    fetchCompanySettings();
    fetchSmtpSettings();
  }, [user?.email]);

  const updateAccountSetting = (key, value) => {
    setAccountSettings((prev) => ({ ...prev, [key]: value }));
    setAccountSaved('');
    setAccountError('');
  };

  const updateEmailSetting = (key, value) => {
    setEmailSettings((prev) => ({ ...prev, [key]: value }));
    setSaved('');
    setError('');
    setTestStatus(null);
    setTestMessage('');
  };

  const handleSaveAccount = async () => {
    setSavingAccount(true);
    setAccountSaved('');
    setAccountError('');

    try {
      const token = localStorage.getItem('lf_token');
      const res = await fetch('/api/settings/company', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(accountSettings),
      });

      const data = await res.json();

      if (res.ok) {
        if (data.settings) {
          setAccountSettings({
            companyName: data.settings.companyName,
            adminEmail: data.settings.adminEmail,
            timezone: data.settings.timezone,
          });
        }
        setAccountSaved(data.message || 'Account settings saved successfully.');
        showToast?.(data.message || 'Account settings saved successfully.');
      } else {
        setAccountError(data.error || 'Failed to save account settings.');
      }
    } catch (err) {
      console.error(err);
      setAccountError('Server connection error saving account settings.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSaveSmtp = async () => {
    setSavingSmtp(true);
    setSaved('');
    setError('');

    try {
      const token = localStorage.getItem('lf_token');
      const res = await fetch('/api/emails/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(emailSettings),
      });

      const data = await res.json();

      if (res.ok) {
        setSaved(data.message || 'Email configuration saved successfully.');
        showToast?.('Email configuration saved successfully.');
      } else {
        setError(data.error || 'Failed to save email configuration.');
      }
    } catch (err) {
      console.error(err);
      setError('Server connection error saving settings.');
    } finally {
      setSavingSmtp(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingSmtp(true);
    setTestStatus(null);
    setTestMessage('');

    try {
      const token = localStorage.getItem('lf_token');
      const res = await fetch('/api/emails/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...emailSettings,
          testRecipient: accountSettings.adminEmail || user?.email,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setTestStatus('success');
        setTestMessage(data.message || 'SMTP connection verified successfully.');
        showToast?.(data.message || 'SMTP Connection test successful!');
      } else {
        setTestStatus('error');
        setTestMessage(data.error || 'SMTP connection test failed.');
      }
    } catch (err) {
      console.error(err);
      setTestStatus('error');
      setTestMessage('Failed to reach the server to test the connection.');
    } finally {
      setTestingSmtp(false);
    }
  };

  return (
    <div className="space-y-5 min-w-0 w-full">
      {(accountSaved || accountError || saved || error) && (
        <div className="space-y-3">
          {accountSaved && (
            <div className="px-4 py-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg text-sm flex items-center gap-2 animate-fade-in">
              <CheckCircle2 size={16} />
              {accountSaved}
            </div>
          )}

          {accountError && (
            <div className="px-4 py-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-sm flex items-center gap-2 animate-fade-in">
              <AlertCircle size={16} />
              {accountError}
            </div>
          )}

          {saved && (
            <div className="px-4 py-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg text-sm flex items-center gap-2 animate-fade-in">
              <CheckCircle2 size={16} />
              {saved}
            </div>
          )}

          {error && (
            <div className="px-4 py-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-sm flex items-center gap-2 animate-fade-in">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-6 min-w-0">
          <h2 className="text-lg font-semibold text-slate-900">Account Settings</h2>

          <div className="mt-5 space-y-4">
            <SettingsInput
              label="Company Name"
              value={accountSettings.companyName}
              onChange={(value) => updateAccountSetting('companyName', value)}
            />

            <SettingsInput
              label="Admin Email"
              type="email"
              value={accountSettings.adminEmail}
              onChange={(value) => updateAccountSetting('adminEmail', value)}
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Timezone
              </label>
              <Select
                value={accountSettings.timezone}
                onChange={(value) => updateAccountSetting('timezone', value)}
                options={TIMEZONE_OPTIONS}
              />
            </div>

            <SettingsInput
              label="Current Role"
              value={roleName}
              readOnly
              onChange={() => {}}
            />

            <button
              type="button"
              disabled={savingAccount}
              onClick={handleSaveAccount}
              className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-all disabled:opacity-50"
            >
              {savingAccount ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-6 min-w-0">
          <h2 className="text-lg font-semibold text-slate-900">Email Configuration</h2>

          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SettingsInput
                label="SMTP Host"
                value={emailSettings.smtpHost}
                onChange={(value) => updateEmailSetting('smtpHost', value)}
              />

              <SettingsInput
                label="SMTP Port"
                value={emailSettings.smtpPort}
                onChange={(value) => updateEmailSetting('smtpPort', value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Encryption
              </label>
              <Select
                value={emailSettings.encryption}
                onChange={(value) => updateEmailSetting('encryption', value)}
                options={[
                  { value: 'TLS', label: 'TLS' },
                  { value: 'SSL', label: 'SSL' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SettingsInput
                label="SMTP Username"
                value={emailSettings.smtpUsername}
                onChange={(value) => updateEmailSetting('smtpUsername', value)}
              />

              <SettingsInput
                label="SMTP Password"
                type="password"
                value={emailSettings.smtpPassword}
                onChange={(value) => updateEmailSetting('smtpPassword', value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SettingsInput
                label="Sender Name"
                value={emailSettings.fromName}
                onChange={(value) => updateEmailSetting('fromName', value)}
              />

              <SettingsInput
                label="Sender Email"
                type="email"
                value={emailSettings.senderEmail}
                onChange={(value) => updateEmailSetting('senderEmail', value)}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                disabled={savingSmtp || testingSmtp}
                onClick={handleSaveSmtp}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                {savingSmtp ? 'Saving...' : 'Save Changes'}
              </button>

              <button
                type="button"
                disabled={savingSmtp || testingSmtp}
                onClick={handleTestConnection}
                className="px-5 py-2.5 bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-200 transition-all disabled:opacity-50"
              >
                {testingSmtp ? 'Testing Connection...' : 'Test Connection / Send Test Email'}
              </button>

              {testStatus && (
                <span
                  title={testMessage}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 animate-fade-in ${
                    testStatus === 'success'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {testStatus === 'success' ? (
                    <CheckCircle2 size={13} className="shrink-0" />
                  ) : (
                    <AlertCircle size={13} className="shrink-0" />
                  )}
                  {testStatus === 'success' ? 'Success' : 'Failed'}
                </span>
              )}
            </div>

            {testStatus && testMessage && (
              <p
                className={`text-xs animate-fade-in ${
                  testStatus === 'success' ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {testMessage}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-6 min-w-0 xl:col-span-2">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center shrink-0 border border-slate-200">
            <Scale size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-slate-900">Legal & Compliance</h2>
            <p className="text-sm text-slate-500 mt-1 leading-6">
              Review LeadFlow’s Privacy Policy and Acceptable Use guidance for authorized staff.
              Publish a public privacy policy on your company website as well when you process
              prospect data.
            </p>

            <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setLegalDocKey('privacy')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Privacy Policy
              </button>

              <button
                type="button"
                onClick={() => setLegalDocKey('acceptableUse')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Acceptable Use
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-400 leading-5">
              Admin contact for privacy requests: {accountSettings.adminEmail || 'set Admin Email above'}.
              These in-app documents support internal practice and are not formal legal advice.
            </p>
          </div>
        </div>
      </div>

      {legalDocKey && (
        <LegalDocumentModal
          documentKey={legalDocKey}
          onClose={() => setLegalDocKey(null)}
        />
      )}
    </div>
  );
}













function SettingsInput({
  label,
  value,
  onChange,
  readOnly = false,
  type = 'text',
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label}
      </label>

      <div className="relative">
        <input
          type={isPassword && showPassword ? 'text' : type}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all ${
            isPassword ? 'pr-11' : ''
          } ${readOnly ? 'bg-slate-50 text-slate-500' : 'bg-white'}`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

function ProfileModal({ user, displayName, userInitials, roleName, onClose }) {
  const [profile, setProfile] = useState({
    name: displayName,
    email: user?.email || '',
    role: roleName,
    company: 'CubeTech Innovations',
  });

  useEffect(() => {
    setProfile({
      name: displayName,
      email: user?.email || '',
      role: roleName,
      company: 'CubeTech Innovations',
    });
  }, [user, displayName, roleName]);

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />

      <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Manage Profile</h2>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="h-14 w-14 rounded-full bg-cyan-600 text-white flex items-center justify-center font-bold">
              {userInitials}
            </div>

            <div>
              <p className="font-semibold text-slate-900">{profile.name}</p>
              <p className="text-sm text-slate-400">{profile.email}</p>
              <p className="text-sm text-blue-500 font-medium">{profile.role}</p>
            </div>
          </div>

          <div className="space-y-4">
            <SettingsInput
              label="Full Name"
              value={profile.name}
              onChange={(value) =>
                setProfile((prev) => ({
                  ...prev,
                  name: value,
                }))
              }
            />

            <SettingsInput
              label="Email"
              value={profile.email}
              onChange={(value) =>
                setProfile((prev) => ({
                  ...prev,
                  email: value,
                }))
              }
            />

            <SettingsInput
              label="Company"
              value={profile.company}
              onChange={(value) =>
                setProfile((prev) => ({
                  ...prev,
                  company: value,
                }))
              }
            />

            <SettingsInput
              label="Role"
              value={profile.role}
              readOnly
              onChange={() => {}}
            />

            <button
              type="button"
              onClick={onClose}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
            >
              <Save size={16} />
              Save Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}




function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;

  return ReactDOM.createPortal(
    <div className="fixed bottom-5 right-5 z-[99999] flex items-center gap-3 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-xl animate-pop">
      {type === 'success' ? (
        <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
      ) : (
        <AlertCircle size={18} className="text-red-400 shrink-0" />
      )}
      <p className="text-sm font-medium">{message}</p>
      <button type="button" onClick={onClose} className="ml-2 text-slate-400 hover:text-white">
        <X size={16} />
      </button>
    </div>,
    document.body
  );
}





function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-400">
        Loading LeadFlow CRM...
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return <DashboardShell />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}