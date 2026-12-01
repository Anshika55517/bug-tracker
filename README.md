# 🐛 Bug Tracker / Issue Tracker

A full-stack issue and bug tracking web application inspired by Jira and Linear, built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, and **Express.js**.

---

## ✨ Key Features

- **User Authentication:** Register and login with password hashing (`bcryptjs`) and JSON Web Tokens (`JWT`).
- **Project Workspaces:** Create projects, view project details, and switch across multiple projects from the sidebar.
- **Ticket Management:** Create, edit, and delete bug/issue tickets with title, description, priority (`Low`, `Medium`, `High`), and assignee.
- **Kanban Board:** Move tickets across **To Do**, **In Progress**, and **Done** columns via drag-and-drop or status selector.
- **Search & Filter:** Filter tickets by priority level and search by keyword in title or description.
- **Ticket Comments:** Open any ticket to view details and post comments for team discussion.

---

## 🧰 Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Data Persistence:** Local JSON storage (`backend/data.json`)

---

## 📁 Project Structure

```text
bug-tracker/
├── backend/
│   ├── server.js
│   ├── data.json
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── index.css
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
