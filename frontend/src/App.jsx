import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const COLUMNS = ['To Do', 'In Progress', 'Done'];

const PRIORITY_STYLES = {
  High: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  Medium: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  Low: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
};

export default function App() {
  const [health, setHealth] = useState('Checking...');
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [token, setToken] = useState(() => localStorage.getItem('bt_token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('bt_user');
    return saved ? JSON.parse(saved) : null;
  });

  // App states
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [tickets, setTickets] = useState([]);

  // New Project form
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDesc, setProjectDesc] = useState('');

  // New Ticket form
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketPriority, setTicketPriority] = useState('Medium');
  const [ticketAssignee, setTicketAssignee] = useState('');

  // Search & Filter
  const [searchText, setSearchText] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [draggedTicketId, setDraggedTicketId] = useState(null);

  // Edit Modal state
  const [editingTicket, setEditingTicket] = useState(null);

  // Ticket Details & Comments state
  const [activeTicket, setActiveTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((res) => res.json())
      .then((data) => setHealth(`Online (${data.status})`))
      .catch(() => setHealth('Offline ❌'));
  }, []);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    if (!token) return;

    fetch(`${API_URL}/api/projects`, { headers: authHeaders })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setProjects(data);
          if (data.length > 0 && !selectedProjectId) {
            setSelectedProjectId(data[0].id);
          }
        }
      });

    fetch(`${API_URL}/api/users`, { headers: authHeaders })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setUsers(data);
      });
  }, [token]);

  useEffect(() => {
    if (!token || !selectedProjectId) {
      setTickets([]);
      return;
    }
    fetch(`${API_URL}/api/projects/${selectedProjectId}/tickets`, { headers: authHeaders })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setTickets(data);
      });
  }, [token, selectedProjectId]);

  const loadComments = async (ticketId) => {
    const res = await fetch(`${API_URL}/api/tickets/${ticketId}/comments`, {
      headers: authHeaders,
    });
    const data = await res.json();
    if (Array.isArray(data)) setComments(data);
  };

  const openTicketModal = (ticket) => {
    setActiveTicket(ticket);
    setCommentText('');
    loadComments(ticket.id);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!activeTicket || !commentText.trim()) return;
    const res = await fetch(`${API_URL}/api/tickets/${activeTicket.id}/comments`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ text: commentText }),
    });
    const created = await res.json();
    if (res.ok) {
      setComments((prev) => [...prev, created]);
      setCommentText('');
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin ? { email, password } : { name, email, password };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || 'Authentication failed');
        return;
      }
      localStorage.setItem('bt_token', data.token);
      localStorage.setItem('bt_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setName('');
      setEmail('');
      setPassword('');
    } catch {
      setAuthError('Backend server se connect nahi ho paya.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('bt_token');
    localStorage.removeItem('bt_user');
    setToken('');
    setUser(null);
    setProjects([]);
    setTickets([]);
    setSelectedProjectId('');
    setActiveTicket(null);
    setEditingTicket(null);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectTitle.trim()) return;
    const res = await fetch(`${API_URL}/api/projects`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: projectTitle, description: projectDesc }),
    });
    const newProj = await res.json();
    if (res.ok) {
      setProjects((prev) => [...prev, newProj]);
      setSelectedProjectId(newProj.id);
      setProjectTitle('');
      setProjectDesc('');
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!selectedProjectId || !ticketTitle.trim()) return;
    const res = await fetch(`${API_URL}/api/tickets`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        projectId: selectedProjectId,
        title: ticketTitle,
        description: ticketDesc,
        priority: ticketPriority,
        assignee: ticketAssignee || user.name,
      }),
    });
    const newTicket = await res.json();
    if (res.ok) {
      setTickets((prev) => [...prev, newTicket]);
      setTicketTitle('');
      setTicketDesc('');
      setTicketPriority('Medium');
    }
  };

  const handleStatusChange = async (ticketId, newStatus) => {
    const res = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status: newStatus }),
    });
    const updated = await res.json();
    if (res.ok) {
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
      if (activeTicket?.id === ticketId) setActiveTicket(updated);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingTicket || !editingTicket.title.trim()) return;
    const res = await fetch(`${API_URL}/api/tickets/${editingTicket.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        title: editingTicket.title,
        description: editingTicket.description,
        priority: editingTicket.priority,
        status: editingTicket.status,
        assignee: editingTicket.assignee,
      }),
    });
    const updated = await res.json();
    if (res.ok) {
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (activeTicket?.id === updated.id) setActiveTicket(updated);
      setEditingTicket(null);
    }
  };

  const handleDeleteTicket = async (ticketId) => {
    const res = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      if (activeTicket?.id === ticketId) setActiveTicket(null);
    }
  };

  if (!user || !token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-7 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-indigo-400">🐛 Bug Tracker</h1>
            <span className="px-2.5 py-1 rounded-full text-xs bg-slate-800 text-emerald-400">{health}</span>
          </div>
          <p className="text-slate-400 text-sm mb-6">
            {isLogin ? 'Apne workspace me login karo' : 'Naya account banao'}
          </p>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-sm text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Apna naam likho"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
            <div>
              <label className="block text-sm text-slate-300 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold transition cursor-pointer"
            >
              {isLogin ? 'Login' : 'Create Account'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-400">
            {isLogin ? 'Account nahi hai? ' : 'Pehle se account hai? '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setAuthError('');
              }}
              className="text-indigo-400 hover:underline font-medium cursor-pointer"
            >
              {isLogin ? 'Register karo' : 'Login karo'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeProject = projects.find((p) => p.id === selectedProjectId);

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchText.toLowerCase()) ||
      t.description.toLowerCase().includes(searchText.toLowerCase());
    const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold text-indigo-400">🐛 BugTracker</h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
              {health}
            </span>
          </div>

          <h2 className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-3">
            Projects ({projects.length})
          </h2>

          <div className="space-y-1.5 mb-6 max-h-56 overflow-y-auto">
            {projects.length === 0 && (
              <p className="text-xs text-slate-500">Abhi koi project nahi hai. Neeche se banao!</p>
            )}
            {projects.map((proj) => (
              <button
                key={proj.id}
                onClick={() => setSelectedProjectId(proj.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  selectedProjectId === proj.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                📁 {proj.title}
              </button>
            ))}
          </div>

          <form onSubmit={handleCreateProject} className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
            <p className="text-xs font-semibold text-slate-300">+ New Project</p>
            <input
              type="text"
              required
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="Project name (e.g. Website v2)"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={projectDesc}
              onChange={(e) => setProjectDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold cursor-pointer"
            >
              Create Project
            </button>
          </form>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-xs font-medium cursor-pointer"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-y-auto">
        {!activeProject ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-10 border-2 border-dashed border-slate-800 rounded-2xl">
            <h2 className="text-2xl font-bold text-slate-200 mb-2">Koi Project Selected Nahi Hai</h2>
            <p className="text-slate-400 text-sm max-w-md">
              Left sidebar me <strong>+ New Project</strong> se apna pehla project banao, phir uske andar bugs aur tasks track karo!
            </p>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <div>
                <span className="text-xs text-indigo-400 font-semibold uppercase">Active Project</span>
                <h2 className="text-2xl font-bold mt-0.5">{activeProject.title}</h2>
                {activeProject.description && (
                  <p className="text-sm text-slate-400 mt-1">{activeProject.description}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="🔍 Search bugs..."
                  className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                >
                  <option value="All">All Priorities</option>
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>
            </div>

            <form
              onSubmit={handleCreateTicket}
              className="bg-slate-900 border border-slate-800 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
            >
              <div className="md:col-span-4">
                <label className="block text-xs text-slate-400 mb-1">Bug / Issue Title *</label>
                <input
                  type="text"
                  required
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  placeholder="e.g. Login button mobile par kaam nahi kar raha"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <input
                  type="text"
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Steps ya details..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Priority</label>
                <select
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Assign To</label>
                <select
                  value={ticketAssignee}
                  onChange={(e) => setTicketAssignee(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm"
                >
                  <option value={user.name}>{user.name} (Me)</option>
                  {users
                    .filter((u) => u.name !== user.name)
                    .map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="md:col-span-1">
                <button
                  type="submit"
                  className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </form>

            {/* 3-Column Kanban Board */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {COLUMNS.map((col) => {
                const colTickets = filteredTickets.filter((t) => t.status === col);
                return (
                  <div
                    key={col}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedTicketId) {
                        handleStatusChange(draggedTicketId, col);
                        setDraggedTicketId(null);
                      }
                    }}
                    className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 min-h-[420px] flex flex-col"
                  >
                    <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
                      <h3 className="font-semibold text-slate-200">{col}</h3>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {colTickets.length}
                      </span>
                    </div>

                    <div className="space-y-3 flex-1">
                      {colTickets.length === 0 && (
                        <p className="text-xs text-slate-500 text-center py-8">
                          Yahan tickets drag karo ya upar se naya bug add karo
                        </p>
                      )}

                      {colTickets.map((ticket) => (
                        <div
                          key={ticket.id}
                          draggable
                          onDragStart={() => setDraggedTicketId(ticket.id)}
                          className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 shadow hover:border-indigo-500/50 transition cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`text-xs px-2 py-0.5 rounded-md border font-medium ${
                                PRIORITY_STYLES[ticket.priority] || PRIORITY_STYLES.Medium
                              }`}
                            >
                              {ticket.priority}
                            </span>

                            <div className="flex items-center gap-2 text-xs">
                              <button
                                onClick={() => setEditingTicket({ ...ticket })}
                                className="text-indigo-300 hover:text-indigo-200 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => openTicketModal(ticket)}
                                className="text-amber-300 hover:text-amber-200 cursor-pointer"
                              >
                                💬 Chat
                              </button>
                              <button
                                onClick={() => handleDeleteTicket(ticket.id)}
                                title="Delete ticket"
                                className="text-slate-400 hover:text-rose-400 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          </div>

                          <h4
                            onClick={() => openTicketModal(ticket)}
                            className="font-semibold text-sm text-white mb-1 hover:text-indigo-300 cursor-pointer"
                          >
                            {ticket.title}
                          </h4>
                          {ticket.description && (
                            <p className="text-xs text-slate-400 mb-3">{ticket.description}</p>
                          )}

                          <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-700/70">
                            <span>👤 {ticket.assignee}</span>
                            <select
                              value={ticket.status}
                              onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                              className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                            >
                              {COLUMNS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Edit Ticket Modal */}
      {editingTicket && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-indigo-400">✏️ Edit Ticket</h3>
              <button
                type="button"
                onClick={() => setEditingTicket(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Title</label>
              <input
                type="text"
                required
                value={editingTicket.title}
                onChange={(e) => setEditingTicket({ ...editingTicket, title: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Description</label>
              <textarea
                rows={3}
                value={editingTicket.description || ''}
                onChange={(e) => setEditingTicket({ ...editingTicket, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Priority</label>
                <select
                  value={editingTicket.priority}
                  onChange={(e) => setEditingTicket({ ...editingTicket, priority: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Status</label>
                <select
                  value={editingTicket.status}
                  onChange={(e) => setEditingTicket({ ...editingTicket, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm"
                >
                  {COLUMNS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Assignee</label>
                <input
                  type="text"
                  value={editingTicket.assignee || ''}
                  onChange={(e) => setEditingTicket({ ...editingTicket, assignee: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingTicket(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Ticket Comments Modal */}
      {activeTicket && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span
                  className={`inline-block text-xs px-2 py-0.5 rounded-md border mb-1 ${
                    PRIORITY_STYLES[activeTicket.priority] || PRIORITY_STYLES.Medium
                  }`}
                >
                  {activeTicket.priority} • {activeTicket.status}
                </span>
                <h3 className="text-lg font-bold text-white">{activeTicket.title}</h3>
                {activeTicket.description && (
                  <p className="text-xs text-slate-400 mt-1">{activeTicket.description}</p>
                )}
              </div>
              <button
                onClick={() => setActiveTicket(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              <p className="text-xs font-semibold uppercase text-slate-400">
                Comments ({comments.length})
              </p>
              {comments.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Abhi koi comment nahi hai. Pehla comment likho!
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="bg-slate-800/80 border border-slate-700/70 rounded-xl p-3"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="font-semibold text-indigo-300">{c.author}</span>
                      <span>{new Date(c.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-sm text-slate-200">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold cursor-pointer"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}