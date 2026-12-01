const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const dataPath = path.join(__dirname, 'data.json');
const JWT_SECRET = process.env.JWT_SECRET || 'mera_secret_token_123';

const defaultData = {
  users: [],
  projects: [],
  tickets: [],
  comments: []
};

const readData = () => {
  try {
    if (!fs.existsSync(dataPath)) {
      fs.writeFileSync(dataPath, JSON.stringify(defaultData, null, 2));
      return JSON.parse(JSON.stringify(defaultData));
    }
    const raw = fs.readFileSync(dataPath, 'utf-8').trim();
    if (!raw) {
      fs.writeFileSync(dataPath, JSON.stringify(defaultData, null, 2));
      return JSON.parse(JSON.stringify(defaultData));
    }
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      comments: Array.isArray(parsed.comments) ? parsed.comments : []
    };
  } catch {
    fs.writeFileSync(dataPath, JSON.stringify(defaultData, null, 2));
    return JSON.parse(JSON.stringify(defaultData));
  }
};

const writeData = (data) => {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
};

// Auth Middleware
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: Token missing' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

app.get('/', (req, res) => {
  res.send('Bug Tracker Backend is Running! 🚀');
});

app.get('/api/health', (req, res) => {
  const data = readData();
  res.json({
    status: 'OK',
    counts: {
      users: data.users.length,
      projects: data.projects.length,
      tickets: data.tickets.length,
      comments: data.comments.length
    }
  });
});

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email aur password zaroori hai' });
    }
    const data = readData();
    const existingUser = data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ message: 'Ye email already registered hai' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now().toString(),
      name: name.trim(),
      email: email.trim(),
      password: hashedPassword
    };
    data.users.push(newUser);
    writeData(data);

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, name: newUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.status(201).json({
      message: 'Account ban gaya!',
      token,
      user: { id: newUser.id, name: newUser.name, email: newUser.email }
    });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email aur password zaroori hai' });
    }
    const data = readData();
    const user = data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(401).json({ message: 'Invalid email ya password' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email ya password' });
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      message: 'Login successful!',
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get All Users (for Assignee dropdown)
app.get('/api/users', authMiddleware, (req, res) => {
  const data = readData();
  const safeUsers = data.users.map(({ id, name, email }) => ({ id, name, email }));
  res.json(safeUsers);
});

// Get All Projects
app.get('/api/projects', authMiddleware, (req, res) => {
  const data = readData();
  res.json(data.projects);
});

// Create Project
app.post('/api/projects', authMiddleware, (req, res) => {
  const { title, description } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Project title zaroori hai' });
  }
  const data = readData();
  const newProject = {
    id: Date.now().toString(),
    title: title.trim(),
    description: (description || '').trim(),
    createdBy: req.user.name || req.user.email,
    createdAt: new Date().toISOString()
  };
  data.projects.push(newProject);
  writeData(data);
  res.status(201).json(newProject);
});

// Get Tickets by Project
app.get('/api/projects/:projectId/tickets', authMiddleware, (req, res) => {
  const data = readData();
  const tickets = data.tickets.filter((t) => t.projectId === req.params.projectId);
  res.json(tickets);
});

// Create Ticket
app.post('/api/tickets', authMiddleware, (req, res) => {
  const { projectId, title, description, priority, assignee } = req.body;
  if (!projectId || !title || !title.trim()) {
    return res.status(400).json({ message: 'Project aur Ticket title zaroori hai' });
  }
  const data = readData();
  const newTicket = {
    id: Date.now().toString(),
    projectId,
    title: title.trim(),
    description: (description || '').trim(),
    priority: priority || 'Medium',
    status: 'To Do',
    assignee: assignee || req.user.name || req.user.email,
    createdBy: req.user.name || req.user.email,
    createdAt: new Date().toISOString()
  };
  data.tickets.push(newTicket);
  writeData(data);
  res.status(201).json(newTicket);
});

// Update Ticket (Status, Priority, Assignee, Title, Description)
app.patch('/api/tickets/:id', authMiddleware, (req, res) => {
  const data = readData();
  const index = data.tickets.findIndex((t) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: 'Ticket nahi mila' });
  }
  data.tickets[index] = {
    ...data.tickets[index],
    ...req.body
  };
  writeData(data);
  res.json(data.tickets[index]);
});

// Delete Ticket
app.delete('/api/tickets/:id', authMiddleware, (req, res) => {
  const data = readData();
  const filtered = data.tickets.filter((t) => t.id !== req.params.id);
  if (filtered.length === data.tickets.length) {
    return res.status(404).json({ message: 'Ticket nahi mila' });
  }
  data.tickets = filtered;
  data.comments = data.comments.filter((c) => c.ticketId !== req.params.id);
  writeData(data);
  res.json({ message: 'Ticket deleted' });
});

// Get Comments for a Ticket
app.get('/api/tickets/:ticketId/comments', authMiddleware, (req, res) => {
  const data = readData();
  const comments = data.comments.filter((c) => c.ticketId === req.params.ticketId);
  res.json(comments);
});

// Add Comment to a Ticket
app.post('/api/tickets/:ticketId/comments', authMiddleware, (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'Comment text zaroori hai' });
  }
  const data = readData();
  const newComment = {
    id: Date.now().toString(),
    ticketId: req.params.ticketId,
    userId: req.user.id,
    author: req.user.name || req.user.email,
    text: text.trim(),
    createdAt: new Date().toISOString()
  };
  data.comments.push(newComment);
  writeData(data);
  res.status(201).json(newComment);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Backend running at http://localhost:${PORT}`));