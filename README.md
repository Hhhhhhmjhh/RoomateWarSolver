# Roommate War Solver AI

Roommate War Solver AI is a web-based application designed to help resolve conflicts between roommates using structured interaction and AI-assisted logic.

This project supports **multiple users interacting in real time over a local network (LAN)** without public deployment.


## 🚀 Features
- Real-time multi-user interaction
- Works on the same Wi-Fi network (LAN)
- No public cloud deployment required for interaction
- Firebase used for persistent data storage
- Simple setup for non-technical users

---

## 🛠️ Tech Stack
- React + Vite (Frontend)
- Node.js + Express (Local Server)
- Socket.IO (Real-time communication)
- Firebase Firestore (Database)

---

## 📦 Installation (Host Device Only)

> These steps are done **only on the host device** (the main laptop).

### Prerequisites
- Install **Node.js** from https://nodejs.org

### Steps
1. Open the project folder
2. Open **Command Prompt / Terminal** in that folder
3. Install dependencies:
   ```bash
   npm install


## 🌐 Local Network Multi-User Mode (No Deployment)

This application supports multiple users interacting on the same Wi-Fi network.

### Steps:
1. One user starts the app using `start-lan-app.bat`
2. Other users connect via browser using:
   http://HOST_IP:5173
3. All users share real-time state using WebSockets
